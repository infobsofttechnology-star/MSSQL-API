import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { randomUUID } from 'crypto';

function generateApiKey(): string {
  return `mssql_${randomUUID().replace(/-/g, '')}`;
}

export async function GET() {
  try {
    const keys = await db.apiKey.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        connection: {
          select: { id: true, name: true },
        },
      },
    });
    return NextResponse.json(keys);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, connectionId } = body;

    if (!name || !connectionId) {
      return NextResponse.json(
        { error: 'Name and connectionId are required' },
        { status: 400 }
      );
    }

    const connection = await db.mssqlConnection.findUnique({
      where: { id: connectionId },
    });
    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    const key = generateApiKey();
    const apiKey = await db.apiKey.create({
      data: {
        name,
        key,
        connectionId,
        isActive: true,
      },
    });

    return NextResponse.json(apiKey, { status: 201 });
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
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }
    await db.apiKey.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
