'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { ETFHolding, Period, ChartDataPoint } from '@/lib/types';
import { formatCurrency, formatPercent } from '@/lib/formatters';

const AreaChart = dynamic(
  () => import('recharts').then(m => m.AreaChart),
  { ssr: false }
);
const Area = dynamic(() => import('recharts').then(m => m.Area), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(m => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(m => m.CartesianGrid), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(
  () => import('recharts').then(m => m.ResponsiveContainer),
  { ssr: false }
);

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
            .then((data: { data: HistoryEntry[] }) => ({ ticker: h.ticker, data: data.data ?? [] }))
        )
      );

      // Build a date-indexed map
      const dateMap = new Map<string, number>();

      results.forEach((res, i) => {
        if (res.status === 'rejected') return;
        const { data } = res.value;
        const holding = holdings[i];
        data.forEach((entry: HistoryEntry) => {
          const existing = dateMap.get(entry.date) ?? 0;
          dateMap.set(entry.date, existing + entry.close * holding.shares);
        });
      });

      const sorted = Array.from(dateMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, value]) => ({ date, value }));

      setChartData(sorted);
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

  const minVal = Math.min(...chartData.map(d => d.value)) * 0.98;
  const maxVal = Math.max(...chartData.map(d => d.value)) * 1.02;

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
                <stop offset="0%" stopColor={isPositive ? '#34d399' : '#f43f5e'} stopOpacity={0.3} />
                <stop offset="100%" stopColor={isPositive ? '#34d399' : '#f43f5e'} stopOpacity={0} />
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
              stroke={isPositive ? '#34d399' : '#f43f5e'}
              strokeWidth={2}
              fill="url(#portfolioGradient)"
              dot={false}
              activeDot={{ r: 4, fill: isPositive ? '#34d399' : '#f43f5e', strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
