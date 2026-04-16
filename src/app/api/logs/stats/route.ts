import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    // Total request count
    const totalRequests = await db.requestLog.count();

    if (totalRequests === 0) {
      return NextResponse.json({
        totalRequests: 0,
        requestsPerMethod: [],
        topTables: [],
        requestsOverTime: [],
        avgResponseTime: 0,
        errorRate: 0,
      });
    }

    // Requests per method
    const methodStats = await db.requestLog.groupBy({
      by: ['method'],
      _count: { id: true },
      _avg: { duration: true },
      orderBy: { _count: { id: 'desc' } },
    });

    const requestsPerMethod = methodStats.map((s) => ({
      method: s.method,
      count: s._count.id,
      avgDuration: Math.round(s._avg.duration || 0),
    }));

    // Top 10 tables
    const tableStats = await db.requestLog.groupBy({
      by: ['table'],
      _count: { id: true },
      where: {
        table: { not: '' },
      },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    const topTables = tableStats.map((s) => ({
      table: s.table,
      count: s._count.id,
    }));

    // Requests over time - last 7 days grouped by day
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentLogs = await db.requestLog.findMany({
      where: {
        createdAt: { gte: sevenDaysAgo },
      },
      select: {
        createdAt: true,
        method: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by day
    const dayMap: Record<string, { date: string; total: number; GET: number; POST: number; PUT: number; DELETE: number }> = {};

    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dayMap[key] = {
        date: key,
        total: 0,
        GET: 0,
        POST: 0,
        PUT: 0,
        DELETE: 0,
      };
    }

    for (const log of recentLogs) {
      const key = log.createdAt.toISOString().split('T')[0];
      if (dayMap[key]) {
        dayMap[key].total++;
        const method = log.method as 'GET' | 'POST' | 'PUT' | 'DELETE';
        if (method in dayMap[key]) {
          dayMap[key][method]++;
        }
      }
    }

    const requestsOverTime = Object.values(dayMap);

    // Average response time
    const avgResult = await db.requestLog.aggregate({
      _avg: { duration: true },
    });

    // Error rate
    const errorCount = await db.requestLog.count({
      where: {
        statusCode: { gte: 400 },
      },
    });

    const errorRate = totalRequests > 0 ? Math.round((errorCount / totalRequests) * 10000) / 100 : 0;

    return NextResponse.json({
      totalRequests,
      requestsPerMethod,
      topTables,
      requestsOverTime,
      avgResponseTime: Math.round(avgResult._avg.duration || 0),
      errorRate,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
