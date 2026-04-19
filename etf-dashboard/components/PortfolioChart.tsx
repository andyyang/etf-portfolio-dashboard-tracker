'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { ETFHolding, Period, ChartDataPoint } from '@/lib/types';
import { formatCurrency, formatPercent } from '@/lib/formatters';

interface PortfolioChartProps {
  holdings: ETFHolding[];
  period: Period;
}

interface HistoryEntry {
  date: string;
  close: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const val: number = payload[0]?.value ?? 0;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 shadow-xl">
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className="text-lg font-bold text-white tabular-nums">{formatCurrency(val)}</div>
    </div>
  );
}

export default function PortfolioChart({ holdings, period }: PortfolioChartProps) {
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!holdings.length) {
      setChartData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled(
        holdings.map(h =>
          fetch(`/api/etf/history?ticker=${h.ticker}&period=${period}`)
            .then(r => r.json())
            .then((data: { data: HistoryEntry[] }) => ({
              ticker: h.ticker,
              shares: h.shares,
              data: (data.data ?? []).sort((a, b) => a.date.localeCompare(b.date)),
            }))
        )
      );

      // Gather successful results
      const successful = results
        .filter(r => r.status === 'fulfilled')
        .map(r => (r as PromiseFulfilledResult<{ ticker: string; shares: number; data: HistoryEntry[] }>).value)
        .filter(h => h.data.length > 0);

      if (!successful.length) {
        setChartData([]);
        setLoading(false);
        return;
      }

      // Build last-known-price map per holding, then forward-fill over union of all dates
      // 1. Collect all unique dates across all holdings
      const allDatesSet = new Set<string>();
      successful.forEach(h => h.data.forEach(d => allDatesSet.add(d.date)));
      const allDates = Array.from(allDatesSet).sort();

      // 2. For each holding, build a date→close map
      const priceMaps = successful.map(h => {
        const map = new Map<string, number>();
        h.data.forEach(d => map.set(d.date, d.close));
        return { shares: h.shares, map };
      });

      // 3. For each date, compute total portfolio value using last-known price per holding
      const combined: ChartDataPoint[] = [];
      const lastKnown: number[] = priceMaps.map(() => 0);

      for (const date of allDates) {
        let total = 0;
        let anyKnown = false;
        priceMaps.forEach((pm, i) => {
          if (pm.map.has(date)) {
            lastKnown[i] = pm.map.get(date)!;
          }
          if (lastKnown[i] > 0) {
            total += lastKnown[i] * pm.shares;
            anyKnown = true;
          }
        });
        if (anyKnown) {
          combined.push({ date, value: total });
        }
      }

      setChartData(combined);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [holdings, period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const startValue = chartData[0]?.value ?? 0;
  const endValue = chartData[chartData.length - 1]?.value ?? 0;
  const perfPct = startValue > 0 ? ((endValue - startValue) / startValue) * 100 : 0;
  const isPositive = perfPct >= 0;

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="h-5 w-40 bg-slate-800 rounded animate-pulse" />
          <div className="h-6 w-20 bg-slate-800 rounded animate-pulse" />
        </div>
        <div className="h-72 bg-slate-800 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-center h-72">
        <div className="text-rose-400 text-sm">Failed to load chart data</div>
      </div>
    );
  }

  if (!chartData.length) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-center h-72">
        <div className="text-slate-500 text-sm">No chart data available</div>
      </div>
    );
  }

  const minVal = Math.min(...chartData.map(d => d.value as number)) * 0.98;
  const maxVal = Math.max(...chartData.map(d => d.value as number)) * 1.02;

  const formatXTick = (val: string) => {
    const d = new Date(val + 'T00:00:00');
    if (period === '1M') return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (period === '6M') return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  };

  const formatYTick = (val: number) => {
    if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
    if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
    return `$${val.toFixed(0)}`;
  };

  const gradientColor = isPositive ? '#34d399' : '#f43f5e';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest">
          Portfolio Performance
        </h2>
        <span
          className={`text-sm font-bold tabular-nums px-3 py-1 rounded-full ${
            isPositive
              ? 'text-emerald-400 bg-emerald-400/10 border border-emerald-400/20'
              : 'text-rose-400 bg-rose-400/10 border border-rose-400/20'
          }`}
        >
          {formatPercent(perfPct)} ({period})
        </span>
      </div>
      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={gradientColor} stopOpacity={0.3} />
                <stop offset="100%" stopColor={gradientColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatXTick}
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'monospace' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[minVal, maxVal]}
              tickFormatter={formatYTick}
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'monospace' }}
              axisLine={false}
              tickLine={false}
              width={70}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="value"
              stroke={gradientColor}
              strokeWidth={2}
              fill="url(#portfolioGradient)"
              dot={false}
              activeDot={{ r: 4, fill: gradientColor, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
