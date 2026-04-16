import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDatabaseSchema } from '@/lib/mssql';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ connectionId: string }> }
) {
  try {
    const { connectionId } = await params;
    const connection = await db.mssqlConnection.findUnique({ where: { id: connectionId } });
    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    const schema = await getDatabaseSchema({
      host: connection.host,
      port: connection.port,
      database: connection.database,
      username: connection.username,
      password: connection.password,
      encrypt: connection.encrypt,
    });

    return NextResponse.json(schema);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
