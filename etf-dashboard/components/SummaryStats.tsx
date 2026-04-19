'use client';

import { ETFHolding, ETFQuote } from '@/lib/types';
import { formatCurrency, formatPercent } from '@/lib/formatters';
import { TrendingUp, TrendingDown, DollarSign, BarChart2 } from 'lucide-react';

interface SummaryStatsProps {
  holdings: ETFHolding[];
  quotes: ETFQuote[];
  loading: boolean;
}

function StatCard({
  label,
  value,
  sub,
  positive,
  icon,
  loading,
}: {
  label: string;
  value: string;
  sub?: string;
  positive?: boolean;
  icon: React.ReactNode;
  loading: boolean;
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-3 hover:border-slate-700 transition-colors duration-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 uppercase tracking-widest">{label}</span>
        <span className="text-slate-600">{icon}</span>
      </div>
      {loading ? (
        <div className="space-y-2">
          <div className="h-7 bg-slate-800 rounded animate-pulse w-3/4" />
          <div className="h-4 bg-slate-800 rounded animate-pulse w-1/2" />
        </div>
      ) : (
        <>
          <div className="text-2xl font-bold text-white tabular-nums tracking-tight">{value}</div>
          {sub && (
            <div
              className={`text-sm font-semibold tabular-nums ${
                positive === undefined
                  ? 'text-slate-400'
                  : positive
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {sub}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SummaryStats({ holdings, quotes, loading }: SummaryStatsProps) {
  const totalValue = holdings.reduce((sum, h) => {
    const q = quotes.find(q => q.ticker === h.ticker);
    return sum + (q ? q.price * h.shares : h.avgCost * h.shares);
  }, 0);

  const totalCost = holdings.reduce((sum, h) => sum + h.avgCost * h.shares, 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

  const etfReturns = holdings.map(h => {
    const q = quotes.find(q => q.ticker === h.ticker);
    if (!q) return { ticker: h.ticker, pct: 0 };
    const pct = ((q.price - h.avgCost) / h.avgCost) * 100;
    return { ticker: h.ticker, pct };
  });

  const best = etfReturns.length
    ? etfReturns.reduce((a, b) => (a.pct >= b.pct ? a : b))
    : { ticker: '—', pct: 0 };
  const worst = etfReturns.length
    ? etfReturns.reduce((a, b) => (a.pct <= b.pct ? a : b))
    : { ticker: '—', pct: 0 };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Portfolio Value"
        value={formatCurrency(totalValue)}
        icon={<DollarSign size={16} />}
        loading={loading}
      />
      <StatCard
        label="Total Gain / Loss"
        value={formatCurrency(totalGain)}
        sub={formatPercent(totalGainPct)}
        positive={totalGain >= 0}
        icon={totalGain >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
        loading={loading}
      />
      <StatCard
        label="Best Performer"
        value={best.ticker}
        sub={formatPercent(best.pct)}
        positive={best.pct >= 0}
        icon={<TrendingUp size={16} />}
        loading={loading}
      />
      <StatCard
        label="Worst Performer"
        value={worst.ticker}
        sub={formatPercent(worst.pct)}
        positive={worst.pct >= 0}
        icon={<TrendingDown size={16} />}
        loading={loading}
      />
    </div>
  );
}
