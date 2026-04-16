import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const method = searchParams.get('method') || '';
    const table = searchParams.get('table') || '';
    const fromDate = searchParams.get('from') || '';
    const toDate = searchParams.get('to') || '';
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    const where: Record<string, unknown> = {};

    if (method) {
      where.method = method;
    }
    if (table) {
      where.table = { contains: table };
    }
    if (fromDate) {
      where.createdAt = { ...(where.createdAt as Record<string, unknown> || {}), gte: new Date(fromDate) };
    }
    if (toDate) {
      const toDateTime = new Date(toDate);
      toDateTime.setHours(23, 59, 59, 999);
      where.createdAt = { ...(where.createdAt as Record<string, unknown> || {}), lte: toDateTime };
    }

    const [logs, total] = await Promise.all([
      db.requestLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Math.min(limit, 500),
        skip: offset,
      }),
      db.requestLog.count({ where }),
    ]);

    return NextResponse.json({ logs, total });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const log = await db.requestLog.create({
      data: {
        connectionId: body.connectionId || '',
        table: body.table || '',
        method: body.method || 'GET',
        path: body.path || '',
        statusCode: body.statusCode ?? null,
        duration: body.duration ?? 0,
        requestIp: body.requestIp || null,
      },
    });

    return NextResponse.json(log, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const count = await db.requestLog.deleteMany({});
    return NextResponse.json({ deleted: count.count });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
