import sql from 'mssql';

export interface MsSqlConnectionConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  encrypt: boolean;
}

export function createMssqlConfig(config: MsSqlConnectionConfig): sql.config {
  return {
    server: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    options: {
      encrypt: config.encrypt,
      trustServerCertificate: !config.encrypt,
      enableArithAbort: true,
    },
    requestTimeout: 30000,
    connectionTimeout: 15000,
  };
}

export async function testConnection(config: MsSqlConnectionConfig): Promise<{ success: boolean; message: string }> {
  try {
    const pool = await sql.connect(createMssqlConfig(config));
    await pool.request().query('SELECT 1');
    await pool.close();
    return { success: true, message: 'Connection successful' };
  } catch (error: unknown) {
    const err = error as Error;
    return { success: false, message: err.message || 'Connection failed' };
  }
}

export async function getDatabaseSchema(config: MsSqlConnectionConfig): Promise<{
  tables: { name: string; schema: string; type: string; columns: ColumnInfo[] }[];
}> {
  const pool = await sql.connect(createMssqlConfig(config));

  try {
    // Get all tables
    const tablesResult = await pool.request().query(`
      SELECT 
        TABLE_SCHEMA, 
        TABLE_NAME, 
        TABLE_TYPE
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_TYPE IN ('BASE TABLE', 'VIEW')
      ORDER BY TABLE_SCHEMA, TABLE_NAME
    `);

    const tables = tablesResult.recordset;

    const tableDetails = await Promise.all(
      tables.map(async (table) => {
        // Get columns for each table
        const columnsResult = await pool.request()
          .input('tableSchema', sql.VarChar(128), table.TABLE_SCHEMA)
          .input('tableName', sql.VarChar(128), table.TABLE_NAME)
          .query(`
            SELECT 
              c.COLUMN_NAME,
              c.DATA_TYPE,
              c.IS_NULLABLE,
              c.COLUMN_DEFAULT,
              c.CHARACTER_MAXIMUM_LENGTH,
              c.NUMERIC_PRECISION,
              c.NUMERIC_SCALE,
              CASE 
                WHEN pk.COLUMN_NAME IS NOT NULL THEN 1 
                ELSE 0 
              END AS IS_PRIMARY_KEY,
              CASE 
                WHEN fk.COLUMN_NAME IS NOT NULL THEN 1 
                ELSE 0 
              END AS IS_FOREIGN_KEY,
              COLUMNPROPERTY(OBJECT_ID(c.TABLE_SCHEMA + '.' + c.TABLE_NAME), c.COLUMN_NAME, 'IsIdentity') AS IS_IDENTITY
            FROM INFORMATION_SCHEMA.COLUMNS c
            LEFT JOIN (
              SELECT ku.TABLE_SCHEMA, ku.TABLE_NAME, ku.COLUMN_NAME
              FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
              INNER JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE ku 
                ON tc.CONSTRAINT_TYPE = 'PRIMARY KEY' 
                AND tc.CONSTRAINT_NAME = ku.CONSTRAINT_NAME
            ) pk ON c.TABLE_SCHEMA = pk.TABLE_SCHEMA 
              AND c.TABLE_NAME = pk.TABLE_NAME 
              AND c.COLUMN_NAME = pk.COLUMN_NAME
            LEFT JOIN (
              SELECT ku.TABLE_SCHEMA, ku.TABLE_NAME, ku.COLUMN_NAME
              FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
              INNER JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE ku 
                ON tc.CONSTRAINT_TYPE = 'FOREIGN KEY' 
                AND tc.CONSTRAINT_NAME = ku.CONSTRAINT_NAME
            ) fk ON c.TABLE_SCHEMA = fk.TABLE_SCHEMA 
              AND c.TABLE_NAME = fk.TABLE_NAME 
              AND c.COLUMN_NAME = fk.COLUMN_NAME
            WHERE c.TABLE_SCHEMA = @tableSchema AND c.TABLE_NAME = @tableName
            ORDER BY c.ORDINAL_POSITION
          `);

        return {
          name: table.TABLE_NAME,
          schema: table.TABLE_SCHEMA,
          type: table.TABLE_TYPE,
          columns: columnsResult.recordset.map((col: Record<string, unknown>) => ({
            name: col.COLUMN_NAME as string,
            dataType: col.DATA_TYPE as string,
            isNullable: col.IS_NULLABLE === 'YES',
            isPrimaryKey: col.IS_PRIMARY_KEY === 1,
            isForeignKey: col.IS_FOREIGN_KEY === 1,
            isIdentity: col.IS_IDENTITY === 1,
            maxLength: col.CHARACTER_MAXIMUM_LENGTH as number | null,
            numericPrecision: col.NUMERIC_PRECISION as number | null,
            numericScale: col.NUMERIC_SCALE as number | null,
            defaultValue: col.COLUMN_DEFAULT as string | null,
          })),
        };
      })
    );

    return { tables: tableDetails };
  } finally {
    await pool.close();
  }
}

export interface ColumnInfo {
  name: string;
  dataType: string;
  isNullable: boolean;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  isIdentity: boolean;
  maxLength: number | null;
  numericPrecision: number | null;
  numericScale: number | null;
  defaultValue: string | null;
}

export async function executeQuery(
  config: MsSqlConnectionConfig,
  query: string
): Promise<{ success: boolean; data?: Record<string, unknown>[]; columns?: string[]; error?: string; rowCount?: number }> {
  const pool = await sql.connect(createMssqlConfig(config));
  try {
    // Only allow SELECT statements for safety
    const trimmedQuery = query.trim().toUpperCase();
    if (!trimmedQuery.startsWith('SELECT') && !trimmedQuery.startsWith('EXEC') && !trimmedQuery.startsWith('WITH')) {
      return { success: false, error: 'Only SELECT, EXEC, and CTE queries are allowed for security' };
    }

    const result = await pool.request().query(query);
    const columns = result.recordset.columns ? Object.keys(result.recordset.columns) : (result.recordset.length > 0 ? Object.keys(result.recordset[0]) : []);
    return {
      success: true,
      data: result.recordset,
      columns,
      rowCount: result.recordset.length,
    };
  } catch (error: unknown) {
    const err = error as Error;
    return { success: false, error: err.message };
  } finally {
    await pool.close();
  }
}

export async function executeCrud(
  config: MsSqlConnectionConfig,
  tableSchema: string,
  tableName: string,
  operation: 'GET' | 'POST' | 'PUT' | 'DELETE',
  options: {
    id?: string | number;
    idColumn?: string;
    data?: Record<string, unknown>;
    filters?: Record<string, string>;
    page?: number;
    pageSize?: number;
    orderBy?: string;
    orderDir?: 'ASC' | 'DESC';
    search?: string;
    fields?: string;
  } = {}
): Promise<{ success: boolean; data?: Record<string, unknown>[] | Record<string, unknown>; error?: string; count?: number }> {
  const pool = await sql.connect(createMssqlConfig(config));
  
  try {
    const fullTableName = `[${tableSchema}].[${tableName}]`;
    
    switch (operation) {
      case 'GET': {
        const page = options.page || 1;
        const pageSize = Math.min(options.pageSize || 100, 1000);
        const offset = (page - 1) * pageSize;
        const orderBy = options.orderBy || (options.idColumn || 'id');
        const orderDir = options.orderDir || 'ASC';
        
        let whereClause = '1=1';
        const params: { name: string; type: sql.ISqlType; value: unknown }[] = [];
        let paramIndex = 0;
        
        if (options.id !== undefined) {
          paramIndex++;
          const paramName = `p${paramIndex}`;
          params.push({ name: paramName, type: sql.VarChar(255), value: String(options.id) });
          whereClause += ` AND [${options.idColumn || 'id'}] = @${paramName}`;
        }
        
        if (options.filters) {
          for (const [key, value] of Object.entries(options.filters)) {
            if (value) {
              paramIndex++;
              const paramName = `p${paramIndex}`;
              params.push({ name: paramName, type: sql.VarChar(255), value: `%${value}%` });
              whereClause += ` AND CAST([${key}] AS NVARCHAR) LIKE @${paramName}`;
            }
          }
        }
        
        // Note: search across all columns is handled via filter params instead
        // Full-text search would need table-specific column enumeration
        
        let selectFields = options.fields || '*';
        
        // Get total count
        const countRequest = pool.request();
        params.forEach(p => countRequest.input(p.name, p.type, p.value));
        const countResult = await countRequest.query(`SELECT COUNT(*) as total FROM ${fullTableName} WHERE ${whereClause}`);
        const total = countResult.recordset[0].total;
        
        // Get data
        const dataRequest = pool.request();
        params.forEach(p => dataRequest.input(p.name, p.type, p.value));
        const dataResult = await dataRequest.query(
          `SELECT ${selectFields} FROM ${fullTableName} WHERE ${whereClause} ORDER BY [${orderBy}] ${orderDir} OFFSET ${offset} ROWS FETCH NEXT ${pageSize} ROWS ONLY`
        );
        
        return { success: true, data: dataResult.recordset, count: total };
      }
      
      case 'POST': {
        if (!options.data) {
          return { success: false, error: 'No data provided for insert' };
        }
        
        const columns = Object.keys(options.data);
        const values = Object.values(options.data);
        const request = pool.request();
        
        const columnNames = columns.map(c => `[${c}]`).join(', ');
        const paramNames = columns.map((_, i) => {
          const paramName = `p${i + 1}`;
          request.input(paramName, sql.NVarChar, values[i]);
          return `@${paramName}`;
        }).join(', ');
        
        const sqlQuery = `INSERT INTO ${fullTableName} (${columnNames}) OUTPUT INSERTED.* VALUES (${paramNames})`;
        const result = await request.query(sqlQuery);
        
        return { success: true, data: result.recordset[0] || {} };
      }
      
      case 'PUT': {
        if (!options.data || options.id === undefined) {
          return { success: false, error: 'No data or ID provided for update' };
        }
        
        const columns = Object.keys(options.data);
        const request = pool.request();
        
        request.input('idParam', sql.NVarChar, String(options.id));
        
        const setClause = columns.map((c, i) => {
          const paramName = `p${i + 1}`;
          request.input(paramName, sql.NVarChar, String(options.data![c]));
          return `[${c}] = @${paramName}`;
        }).join(', ');
        
        const sqlQuery = `UPDATE ${fullTableName} SET ${setClause} OUTPUT INSERTED.* WHERE [${options.idColumn || 'id'}] = @idParam`;
        const result = await request.query(sqlQuery);
        
        if (result.recordset.length === 0) {
          return { success: false, error: 'Record not found' };
        }
        
        return { success: true, data: result.recordset[0] };
      }
      
      case 'DELETE': {
        if (options.id === undefined) {
          return { success: false, error: 'No ID provided for delete' };
        }
        
        const request = pool.request();
        request.input('idParam', sql.NVarChar, String(options.id));
        
        const sqlQuery = `DELETE FROM ${fullTableName} OUTPUT DELETED.* WHERE [${options.idColumn || 'id'}] = @idParam`;
        const result = await request.query(sqlQuery);
        
        if (result.recordset.length === 0) {
          return { success: false, error: 'Record not found' };
        }
        
        return { success: true, data: result.recordset[0] };
      }
    }
  } catch (error: unknown) {
    const err = error as Error;
    return { success: false, error: err.message };
  } finally {
    await pool.close();
  }
}
