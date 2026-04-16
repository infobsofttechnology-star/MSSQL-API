import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { testConnection } from '@/lib/mssql';

export async function GET() {
  try {
    const connections = await db.mssqlConnection.findMany({
      select: { id: true, name: true, host: true, port: true, database: true, username: true, password: true, encrypt: true },
    });

    const healthResults = await Promise.all(
      connections.map(async (conn) => {
        const start = Date.now();
        try {
          const result = await Promise.race([
            testConnection({
              host: conn.host,
              port: conn.port,
              database: conn.database,
              username: conn.username,
              password: conn.password,
              encrypt: conn.encrypt,
            }),
            new Promise<{ success: boolean; message: string }>((resolve) =>
              setTimeout(() => resolve({ success: false, message: 'Connection timeout (2s)' }), 2000)
            ),
          ]);
          const latency = Date.now() - start;
          return {
            id: conn.id,
            name: conn.name,
            status: result.success ? 'healthy' : 'unhealthy',
            latency: result.success ? latency : null,
            error: result.success ? undefined : result.message,
          };
        } catch (error: unknown) {
          const err = error as Error;
          return {
            id: conn.id,
            name: conn.name,
            status: 'unhealthy' as const,
            latency: null,
            error: err.message || 'Unknown error',
          };
        }
      })
    );

    return NextResponse.json(healthResults);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
