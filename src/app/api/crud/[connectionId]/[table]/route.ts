import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { executeCrud } from '@/lib/mssql';

function logRequest(
  connectionId: string,
  table: string,
  method: string,
  path: string,
  statusCode: number | null,
  duration: number,
  requestIp: string | null
) {
  // Fire-and-forget logging
  fetch(`${process.env.NEXT_PUBLIC_APP_URL || ''}/api/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ connectionId, table, method, path, statusCode, duration, requestIp }),
  }).catch(() => {
    // Silently ignore logging failures
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ connectionId: string; table: string }> }
) {
  const start = Date.now();
  try {
    const { connectionId, table } = await params;
    const connection = await db.mssqlConnection.findUnique({ where: { id: connectionId } });
    if (!connection) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'GET', request.nextUrl.pathname, 404, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const tableSchema = searchParams.get('schema') || 'dbo';
    const id = searchParams.get('id');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '100');
    const orderBy = searchParams.get('orderBy') || '';
    const orderDir = (searchParams.get('orderDir') || 'ASC') as 'ASC' | 'DESC';
    const search = searchParams.get('search') || '';
    const fields = searchParams.get('fields') || '';

    const filters: Record<string, string> = {};
    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith('filter_') && value) {
        filters[key.replace('filter_', '')] = value;
      }
    }

    const result = await executeCrud(
      {
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password: connection.password,
        encrypt: connection.encrypt,
      },
      tableSchema,
      table,
      'GET',
      {
        id: id || undefined,
        filters: Object.keys(filters).length > 0 ? filters : undefined,
        page,
        pageSize,
        orderBy: orderBy || undefined,
        orderDir,
        search: search || undefined,
        fields: fields || undefined,
      }
    );

    const duration = Date.now() - start;
    const status = result.success ? 200 : 400;
    logRequest(connectionId, table, 'GET', request.nextUrl.pathname, status, duration, request.headers.get('x-forwarded-for'));

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    const duration = Date.now() - start;
    logRequest('', '', 'GET', request.nextUrl.pathname, 500, duration, request.headers.get('x-forwarded-for'));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ connectionId: string; table: string }> }
) {
  const start = Date.now();
  try {
    const { connectionId, table } = await params;
    const connection = await db.mssqlConnection.findUnique({ where: { id: connectionId } });
    if (!connection) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'POST', request.nextUrl.pathname, 404, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const tableSchema = searchParams.get('schema') || 'dbo';
    const body = await request.json();
    const data = body.data || body;

    if (typeof data !== 'object' || Array.isArray(data)) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'POST', request.nextUrl.pathname, 400, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Request body must be a JSON object' }, { status: 400 });
    }

    const result = await executeCrud(
      {
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password: connection.password,
        encrypt: connection.encrypt,
      },
      tableSchema,
      table,
      'POST',
      { data }
    );

    const duration = Date.now() - start;
    const status = result.success ? 201 : 400;
    logRequest(connectionId, table, 'POST', request.nextUrl.pathname, status, duration, request.headers.get('x-forwarded-for'));

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;
    const duration = Date.now() - start;
    logRequest('', '', 'POST', request.nextUrl.pathname, 500, duration, request.headers.get('x-forwarded-for'));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ connectionId: string; table: string }> }
) {
  const start = Date.now();
  try {
    const { connectionId, table } = await params;
    const connection = await db.mssqlConnection.findUnique({ where: { id: connectionId } });
    if (!connection) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'PUT', request.nextUrl.pathname, 404, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const tableSchema = searchParams.get('schema') || 'dbo';
    const body = await request.json();
    const data = body.data || body;
    const id = body.id;

    if (!id) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'PUT', request.nextUrl.pathname, 400, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Record ID is required for update' }, { status: 400 });
    }

    const result = await executeCrud(
      {
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password: connection.password,
        encrypt: connection.encrypt,
      },
      tableSchema,
      table,
      'PUT',
      { id, data, idColumn: body.idColumn }
    );

    const duration = Date.now() - start;
    const status = result.success ? 200 : 400;
    logRequest(connectionId, table, 'PUT', request.nextUrl.pathname, status, duration, request.headers.get('x-forwarded-for'));

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    const duration = Date.now() - start;
    logRequest('', '', 'PUT', request.nextUrl.pathname, 500, duration, request.headers.get('x-forwarded-for'));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  paramsObj: { params: Promise<{ connectionId: string; table: string }> }
) {
  return PUT(request, paramsObj);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ connectionId: string; table: string }> }
) {
  const start = Date.now();
  try {
    const { connectionId, table } = await params;
    const connection = await db.mssqlConnection.findUnique({ where: { id: connectionId } });
    if (!connection) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'DELETE', request.nextUrl.pathname, 404, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const tableSchema = searchParams.get('schema') || 'dbo';
    const id = searchParams.get('id');

    if (!id) {
      const duration = Date.now() - start;
      logRequest(connectionId, table, 'DELETE', request.nextUrl.pathname, 400, duration, request.headers.get('x-forwarded-for'));
      return NextResponse.json({ error: 'Record ID is required for delete' }, { status: 400 });
    }

    const result = await executeCrud(
      {
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password: connection.password,
        encrypt: connection.encrypt,
      },
      tableSchema,
      table,
      'DELETE',
      { id, idColumn: searchParams.get('idColumn') || undefined }
    );

    const duration = Date.now() - start;
    const status = result.success ? 200 : 400;
    logRequest(connectionId, table, 'DELETE', request.nextUrl.pathname, status, duration, request.headers.get('x-forwarded-for'));

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    const duration = Date.now() - start;
    logRequest('', '', 'DELETE', request.nextUrl.pathname, 500, duration, request.headers.get('x-forwarded-for'));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
