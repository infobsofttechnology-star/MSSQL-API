import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const connections = await db.mssqlConnection.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        database: true,
        username: true,
        password: true,
        encrypt: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Mask passwords for export
    const masked = connections.map((c) => ({
      ...c,
      password: '****',
    }));

    return NextResponse.json({
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      connections: masked,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
