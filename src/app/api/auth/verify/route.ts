import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { key } = await request.json();

    if (!key) {
      return NextResponse.json({ valid: false, error: 'API key is required' }, { status: 400 });
    }

    const apiKey = await db.apiKey.findUnique({
      where: { key },
      include: { connection: { select: { id: true, name: true } } },
    });

    if (!apiKey) {
      return NextResponse.json({ valid: false, error: 'Invalid API key' }, { status: 401 });
    }

    if (!apiKey.isActive) {
      return NextResponse.json({ valid: false, error: 'API key is inactive' }, { status: 403 });
    }

    return NextResponse.json({
      valid: true,
      connectionId: apiKey.connectionId,
      connectionName: apiKey.connection.name,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ valid: false, error: err.message }, { status: 500 });
  }
}
