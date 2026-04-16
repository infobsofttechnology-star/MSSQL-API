import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const connection = await db.mssqlConnection.findUnique({
      where: { id },
      include: {
        apiKeys: {
          select: { id: true, name: true, key: true, isActive: true, createdAt: true },
        },
      },
    });
    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }
    return NextResponse.json(connection);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Build update data — only update password if provided
    const updateData: Record<string, unknown> = {
      name: body.name,
      host: body.host,
      port: body.port,
      database: body.database,
      username: body.username,
      encrypt: body.encrypt,
      isActive: body.isActive,
    };
    if (body.password) {
      updateData.password = body.password;
    }

    const connection = await db.mssqlConnection.update({
      where: { id },
      data: updateData,
    });
    return NextResponse.json(connection);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.mssqlConnection.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
