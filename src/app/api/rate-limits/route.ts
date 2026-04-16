import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const limits = await db.rateLimit.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(limits);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, endpointPattern, requestsPerMinute } = body;

    if (!name || !endpointPattern) {
      return NextResponse.json({ error: 'Name and endpoint pattern are required' }, { status: 400 });
    }

    const limit = await db.rateLimit.create({
      data: {
        name,
        endpointPattern,
        requestsPerMinute: Math.max(1, Math.min(10000, requestsPerMinute || 60)),
        isActive: true,
      },
    });

    return NextResponse.json(limit, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, endpointPattern, requestsPerMinute, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const limit = await db.rateLimit.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(endpointPattern && { endpointPattern }),
        ...(requestsPerMinute !== undefined && { requestsPerMinute: Math.max(1, Math.min(10000, requestsPerMinute)) }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json(limit);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Rate limit ID is required' }, { status: 400 });
    }

    await db.rateLimit.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
