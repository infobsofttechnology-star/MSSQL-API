import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const totalRequests = await db.requestLog.count();

    if (totalRequests === 0) {
      return NextResponse.json({
        totalRequests: 0,
        avgResponseTime: 0,
        errorRate: 0,
        p95ResponseTime: 0,
        p99ResponseTime: 0,
        statusDistribution: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
        requestVolumeOverTime: [],
        slowestEndpoints: [],
        methodDistribution: [],
      });
    }

    // All durations for percentile calculations
    const allLogs = await db.requestLog.findMany({
      select: { duration: true, method: true, path: true, table: true, statusCode: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    // Average response time
    const avgResult = await db.requestLog.aggregate({
      _avg: { duration: true },
    });
    const avgResponseTime = Math.round(avgResult._avg.duration || 0);

    // Error rate (4xx + 5xx)
    const errorCount = await db.requestLog.count({
      where: { statusCode: { gte: 400 } },
    });
    const errorRate = Math.round((errorCount / totalRequests) * 10000) / 100;

    // Percentile calculations (P95, P99)
    const durations = allLogs.map((l) => l.duration).sort((a, b) => a - b);
    const p95Index = Math.ceil(durations.length * 0.95) - 1;
    const p99Index = Math.ceil(durations.length * 0.99) - 1;
    const p95ResponseTime = durations[Math.max(0, p95Index)] || 0;
    const p99ResponseTime = durations[Math.max(0, p99Index)] || 0;

    // Status code distribution
    const statusGroups = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
    for (const log of allLogs) {
      const code = log.statusCode || 0;
      if (code >= 200 && code < 300) statusGroups['2xx']++;
      else if (code >= 300 && code < 400) statusGroups['3xx']++;
      else if (code >= 400 && code < 500) statusGroups['4xx']++;
      else if (code >= 500) statusGroups['5xx']++;
      else statusGroups['2xx']++; // Default to 2xx if no status
    }

    // Request volume over time (last 24h grouped by hour)
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const recentLogs = allLogs.filter((l) => l.createdAt >= twentyFourHoursAgo);

    const hourlyData: Record<string, { hour: string; label: string; count: number; errors: number }> = {};
    for (let i = 23; i >= 0; i--) {
      const hourStart = new Date(now.getTime() - i * 60 * 60 * 1000);
      const key = hourStart.toISOString().slice(0, 13); // YYYY-MM-DDTHH
      const label = hourStart.toLocaleString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      hourlyData[key] = { hour: key, label, count: 0, errors: 0 };
    }

    for (const log of recentLogs) {
      const key = log.createdAt.toISOString().slice(0, 13);
      if (hourlyData[key]) {
        hourlyData[key].count++;
        if ((log.statusCode || 0) >= 400) {
          hourlyData[key].errors++;
        }
      }
    }

    const requestVolumeOverTime = Object.values(hourlyData);

    // Slowest endpoints (top 5 by average duration, minimum 2 requests)
    const endpointMap: Record<string, { path: string; method: string; totalDuration: number; count: number }> = {};
    for (const log of allLogs) {
      const pathKey = `${log.method} ${log.table || log.path}`;
      if (!endpointMap[pathKey]) {
        endpointMap[pathKey] = { path: log.table || log.path, method: log.method, totalDuration: 0, count: 0 };
      }
      endpointMap[pathKey].totalDuration += log.duration;
      endpointMap[pathKey].count++;
    }

    const slowestEndpoints = Object.values(endpointMap)
      .filter((ep) => ep.count >= 2)
      .map((ep) => ({
        path: ep.path,
        method: ep.method,
        avgDuration: Math.round(ep.totalDuration / ep.count),
        count: ep.count,
      }))
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, 5);

    // Method distribution
    const methodMap: Record<string, number> = {};
    for (const log of allLogs) {
      methodMap[log.method] = (methodMap[log.method] || 0) + 1;
    }
    const methodDistribution = Object.entries(methodMap)
      .map(([method, count]) => ({ method, count }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({
      totalRequests,
      avgResponseTime,
      errorRate,
      p95ResponseTime,
      p99ResponseTime,
      statusDistribution: statusGroups,
      requestVolumeOverTime,
      slowestEndpoints,
      methodDistribution,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
