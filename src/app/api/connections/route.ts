import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { testConnection } from '@/lib/mssql';

export async function GET() {
  try {
    const connections = await db.mssqlConnection.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        database: true,
        username: true,
        encrypt: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return NextResponse.json(connections);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, host, port, database, username, password, encrypt, testOnly } = body;

    if (!name || !host || !database || !username || !password) {
      return NextResponse.json(
        { error: 'Name, host, database, username, and password are required' },
        { status: 400 }
      );
    }

    // Test connection first
    const testResult = await testConnection({
      host,
      port: port || 1433,
      database,
      username,
      password,
      encrypt: encrypt !== false,
    });

    if (!testResult.success) {
      return NextResponse.json(
        { error: `Connection test failed: ${testResult.message}` },
        { status: 400 }
      );
    }

    if (testOnly) {
      return NextResponse.json({ success: true, message: testResult.message });
    }

    // Deactivate all other connections
    await db.mssqlConnection.updateMany({ data: { isActive: false } });

    // Create the connection
    const connection = await db.mssqlConnection.create({
      data: {
        name,
        host,
        port: port || 1433,
        database,
        username,
        password,
        encrypt: encrypt !== false,
        isActive: true,
      },
    });

    return NextResponse.json(connection, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
