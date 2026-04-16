import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const logs = await db.requestLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const activity = logs.map((log) => ({
      id: log.id,
      method: log.method,
      table: log.table,
      path: log.path,
      statusCode: log.statusCode,
      duration: log.duration,
      timestamp: log.createdAt,
    }));

    return NextResponse.json(activity);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
