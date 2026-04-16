import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDatabaseSchema } from '@/lib/mssql';

export async function GET(request: NextRequest) {
  try {
    const connectionId = request.nextUrl.searchParams.get('connectionId');
    if (!connectionId) {
      return NextResponse.json({ error: 'connectionId is required' }, { status: 400 });
    }

    const connection = await db.mssqlConnection.findUnique({ where: { id: connectionId } });
    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    let tables: { name: string; schema: string; type: string; columns: { name: string; dataType: string; isNullable: boolean; isPrimaryKey: boolean; isForeignKey: boolean; maxLength: number | null; numericPrecision: number | null; numericScale: number | null } }[] = [];

    try {
      const schemaData = await getDatabaseSchema({
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password: connection.password,
        encrypt: connection.encrypt,
      });
      tables = schemaData.tables.map(t => ({
        name: t.name,
        schema: t.schema,
        type: t.type,
        columns: t.columns.map(c => ({
          name: c.name,
          dataType: c.dataType,
          isNullable: c.isNullable,
          isPrimaryKey: c.isPrimaryKey,
          isForeignKey: c.isForeignKey,
          maxLength: c.maxLength,
          numericPrecision: c.numericPrecision,
          numericScale: c.numericScale,
        })),
      }));
    } catch {
      // Schema not available, generate spec without column details
    }

    const sqlTypeToOpenApi = (dataType: string, maxLength: number | null, numericPrecision: number | null, numericScale: number | null): Record<string, unknown> => {
      const typeMap: Record<string, string> = {
        'int': 'integer',
        'bigint': 'integer',
        'smallint': 'integer',
        'tinyint': 'integer',
        'bit': 'boolean',
        'float': 'number',
        'real': 'number',
        'decimal': 'number',
        'numeric': 'number',
        'money': 'number',
        'smallmoney': 'number',
        'varchar': 'string',
        'nvarchar': 'string',
        'char': 'string',
        'nchar': 'string',
        'text': 'string',
        'ntext': 'string',
        'datetime': 'string',
        'datetime2': 'string',
        'smalldatetime': 'string',
        'date': 'string',
        'time': 'string',
        'datetimeoffset': 'string',
        'uniqueidentifier': 'string',
        'varbinary': 'string',
        'image': 'string',
        'xml': 'string',
        'json': 'object',
      };

      const openApiType = typeMap[dataType.toLowerCase()] || 'string';
      const result: Record<string, unknown> = { type: openApiType };

      if (openApiType === 'string' && maxLength && maxLength > 0 && maxLength < 2147483647) {
        result.maxLength = maxLength;
      }
      if (openApiType === 'integer' && (dataType.toLowerCase() === 'int' || dataType.toLowerCase() === 'bigint')) {
        result.format = 'int64';
      }
      if (['datetime', 'datetime2', 'smalldatetime', 'date', 'time', 'datetimeoffset'].includes(dataType.toLowerCase())) {
        result.format = 'date-time';
      }
      if (dataType.toLowerCase() === 'uniqueidentifier') {
        result.format = 'uuid';
      }
      if (['decimal', 'numeric'].includes(dataType.toLowerCase()) && numericPrecision) {
        result.multipleOf = numericScale && numericScale > 0 ? Math.pow(10, -numericScale) : undefined;
      }

      return result;
    };

    const paths: Record<string, Record<string, unknown>> = {};
    const components: Record<string, unknown> = { schemas: {} };

    for (const table of tables) {
      const path = `/api/crud/${connectionId}/${table.name}`;
      const pkColumn = table.columns.find(c => c.isPrimaryKey)?.name || 'id';
      const schemaName = table.schema !== 'dbo' ? ` (${table.schema})` : '';

      // Build schema for table
      const properties: Record<string, unknown> = {};
      const required: string[] = [];
      for (const col of table.columns) {
        properties[col.name] = sqlTypeToOpenApi(col.dataType, col.maxLength, col.numericPrecision, col.numericScale);
        if (!col.isNullable && !table.columns.find(c => c.isIdentity && c.name === col.name)) {
          required.push(col.name);
        }
      }

      (components.schemas as Record<string, unknown>)[`${table.name}${schemaName}`] = {
        type: 'object',
        properties,
        required,
      };

      // GET list
      paths[path] = {
        get: {
          summary: `List records from ${table.name}`,
          description: `Retrieve a paginated list of records from the ${table.name} table.`,
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Page number' },
            { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 100, maximum: 1000 }, description: 'Records per page' },
            { name: 'orderBy', in: 'query', schema: { type: 'string' }, description: 'Column to order by' },
            { name: 'orderDir', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC'], default: 'ASC' }, description: 'Sort direction' },
            { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search term' },
            ...(table.schema !== 'dbo' ? [{ name: 'schema', in: 'query', schema: { type: 'string', default: 'dbo' }, description: 'Table schema' }] : []),
          ],
          responses: {
            '200': {
              description: 'Successful response',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { type: 'array', items: { $ref: `#/components/schemas/${table.name}${schemaName}` } },
                      count: { type: 'integer' },
                    },
                  },
                },
              },
            },
            '400': { description: 'Bad request' },
            '500': { description: 'Internal server error' },
          },
          tags: [table.name],
        },
      };

      // GET single
      paths[`${path}?id={{${pkColumn}}}`] = {
        get: {
          summary: `Get a single ${table.name} record`,
          description: `Retrieve a single record from ${table.name} by ${pkColumn}.`,
          parameters: [
            { name: 'id', in: 'query', required: true, schema: { type: 'string' }, description: `The ${pkColumn} of the record` },
            ...(table.schema !== 'dbo' ? [{ name: 'schema', in: 'query', schema: { type: 'string', default: 'dbo' }, description: 'Table schema' }] : []),
          ],
          responses: {
            '200': {
              description: 'Successful response',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: `#/components/schemas/${table.name}${schemaName}` },
                    },
                  },
                },
              },
            },
            '404': { description: 'Record not found' },
            '500': { description: 'Internal server error' },
          },
          tags: [table.name],
        },
      };

      // POST
      paths[path] = {
        ...paths[path],
        post: {
          summary: `Create a new ${table.name} record`,
          description: `Insert a new record into the ${table.name} table.`,
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: `#/components/schemas/${table.name}${schemaName}` },
              },
            },
          },
          responses: {
            '201': {
              description: 'Record created successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: `#/components/schemas/${table.name}${schemaName}` },
                    },
                  },
                },
              },
            },
            '400': { description: 'Bad request' },
            '500': { description: 'Internal server error' },
          },
          tags: [table.name],
        },
      };

      // PUT
      paths[path] = {
        ...paths[path],
        put: {
          summary: `Update a ${table.name} record`,
          description: `Update an existing record in ${table.name} by ${pkColumn}.`,
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: `#/components/schemas/${table.name}${schemaName}` },
                  ],
                },
                example: { [pkColumn]: 1 },
              },
            },
          },
          responses: {
            '200': {
              description: 'Record updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: `#/components/schemas/${table.name}${schemaName}` },
                    },
                  },
                },
              },
            },
            '400': { description: 'Bad request' },
            '404': { description: 'Record not found' },
            '500': { description: 'Internal server error' },
          },
          tags: [table.name],
        },
      };

      // DELETE
      paths[`${path}?id={{${pkColumn}}}`] = {
        ...paths[`${path}?id={{${pkColumn}}}`],
        delete: {
          summary: `Delete a ${table.name} record`,
          description: `Delete a record from ${table.name} by ${pkColumn}.`,
          parameters: [
            { name: 'id', in: 'query', required: true, schema: { type: 'string' }, description: `The ${pkColumn} of the record to delete` },
            ...(table.schema !== 'dbo' ? [{ name: 'schema', in: 'query', schema: { type: 'string', default: 'dbo' }, description: 'Table schema' }] : []),
          ],
          responses: {
            '200': {
              description: 'Record deleted successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: `#/components/schemas/${table.name}${schemaName}` },
                    },
                  },
                },
              },
            },
            '400': { description: 'Bad request' },
            '404': { description: 'Record not found' },
            '500': { description: 'Internal server error' },
          },
          tags: [table.name],
        },
      };
    }

    const spec = {
      openapi: '3.0.3',
      info: {
        title: `MSSQL API — ${connection.name}`,
        description: `Auto-generated CRUD API for ${connection.database} (${connection.host}:${connection.port}). Generated by MSSQL API Platform.`,
        version: '1.0.0',
      },
      servers: [
        { url: '/', description: 'Current server' },
      ],
      tags: tables.map(t => ({ name: t.name, description: `Operations on ${t.name}${t.schema !== 'dbo' ? ` (${t.schema} schema)` : ''}` })),
      paths,
      components,
    };

    return NextResponse.json(spec, {
      headers: {
        'Content-Disposition': `attachment; filename="openapi-${connection.name.toLowerCase().replace(/\s+/g, '-')}.json"`,
      },
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
