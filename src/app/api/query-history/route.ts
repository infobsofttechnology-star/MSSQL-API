import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const connectionId = searchParams.get('connectionId') || '';
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};
    if (connectionId) {
      where.connectionId = connectionId;
    }

    const [history, total] = await Promise.all([
      db.queryHistory.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Math.min(limit, 200),
        include: {
          connection: {
            select: { id: true, name: true },
          },
        },
      }),
      db.queryHistory.count({ where }),
    ]);

    return NextResponse.json({ history, total });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const entry = await db.queryHistory.create({
      data: {
        connectionId: body.connectionId || null,
        query: body.query || '',
        resultCount: body.resultCount ?? null,
        duration: body.duration ?? null,
        status: body.status || 'success',
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const count = await db.queryHistory.deleteMany({});
    return NextResponse.json({ deleted: count.count });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
