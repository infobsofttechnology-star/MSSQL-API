import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { connections } = body;

    if (!connections || !Array.isArray(connections)) {
      return NextResponse.json({ error: 'Invalid backup data: connections array required' }, { status: 400 });
    }

    let imported = 0;
    let skipped = 0;

    for (const conn of connections) {
      if (!conn.name || !conn.host || !conn.database || !conn.username) {
        skipped++;
        continue;
      }

      // Skip if connection with same name already exists
      const existing = await db.mssqlConnection.findFirst({
        where: { name: conn.name },
      });

      if (existing) {
        skipped++;
        continue;
      }

      await db.mssqlConnection.create({
        data: {
          name: conn.name,
          host: conn.host,
          port: conn.port || 1433,
          database: conn.database,
          username: conn.username,
          password: conn.password === '****' ? '' : (conn.password || ''),
          encrypt: conn.encrypt ?? true,
          isActive: conn.isActive ?? false,
        },
      });
      imported++;
    }

    return NextResponse.json({
      success: true,
      imported,
      skipped,
      total: connections.length,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
