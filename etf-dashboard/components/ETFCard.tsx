'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ETFHolding, ETFQuote } from '@/lib/types';
import { formatCurrency, formatPercent, formatLargeNumber } from '@/lib/formatters';
import { Trash2, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

const AreaChart = dynamic(() => import('recharts').then(m => m.AreaChart), { ssr: false });
const Area = dynamic(() => import('recharts').then(m => m.Area), { ssr: false });
const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });

interface ETFCardProps {
  holding: ETFHolding;
  quote: ETFQuote | undefined;
  onRemove: () => void;
}

interface SparkPoint {
  date: string;
  close: number;
}

export default function ETFCard({ holding, quote, onRemove }: ETFCardProps) {
  const [sparkData, setSparkData] = useState<SparkPoint[]>([]);

  useEffect(() => {
    fetch(`/api/etf/history?ticker=${holding.ticker}&period=1M`)
      .then(r => r.json())
      .then(d => setSparkData(d.data ?? []))
      .catch(() => {});
  }, [holding.ticker]);

  const price = quote?.price ?? 0;
  const change = quote?.change ?? 0;
  const changePct = quote?.changePercent ?? 0;
  const posValue = price * holding.shares;
  const costBasis = holding.avgCost * holding.shares;
  const gainLoss = posValue - costBasis;
  const gainLossPct = costBasis > 0 ? (gainLoss / costBasis) * 100 : 0;
  const isUp = change >= 0;
  const isGain = gainLoss >= 0;

  return (
    <div className="group relative bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all duration-200 hover:shadow-xl hover:shadow-black/30">
      {/* Remove button */}
      <button
        onClick={onRemove}
        className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-400/10 cursor-pointer"
        aria-label="Remove ETF"
      >
        <Trash2 size={14} />
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-4 pr-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl font-bold font-mono text-white tracking-tight">{holding.ticker}</span>
            {quote ? (
              isUp ? (
                <TrendingUp size={14} className="text-emerald-400" />
              ) : (
                <TrendingDown size={14} className="text-rose-400" />
              )
            ) : null}
          </div>
          <div className="text-xs text-slate-500 truncate max-w-[180px]">{quote?.name ?? holding.name}</div>
        </div>
        {/* Sparkline */}
        {sparkData.length > 2 && (
          <div style={{ width: 80, height: 36 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`spark-${holding.ticker}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isUp ? '#34d399' : '#f43f5e'} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={isUp ? '#34d399' : '#f43f5e'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="close"
                  stroke={isUp ? '#34d399' : '#f43f5e'}
                  strokeWidth={1.5}
                  fill={`url(#spark-${holding.ticker})`}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Price block */}
      {!quote ? (
        <div className="flex items-center gap-2 text-slate-500 text-sm mb-4">
          <AlertCircle size={14} />
          <span>Data unavailable</span>
        </div>
      ) : (
        <div className="flex items-baseline gap-3 mb-4">
          <span className="text-2xl font-bold text-white tabular-nums">
            {formatCurrency(price, quote.currency)}
          </span>
          <span className={`text-sm font-semibold tabular-nums ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
            {change >= 0 ? '+' : ''}{formatCurrency(change)} ({formatPercent(changePct)})
          </span>
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-slate-800 mb-4" />

      {/* Position info */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">Position Value</div>
          <div className="text-sm font-semibold text-white tabular-nums">
            {formatCurrency(posValue)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 mb-1">Shares</div>
          <div className="text-sm font-semibold text-white tabular-nums">{holding.shares}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 mb-1">Avg Cost</div>
          <div className="text-sm font-semibold text-white tabular-nums">
            {formatCurrency(holding.avgCost)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 mb-1">Gain / Loss</div>
          <div className={`text-sm font-semibold tabular-nums ${isGain ? 'text-emerald-400' : 'text-rose-400'}`}>
            {gainLoss >= 0 ? '+' : ''}{formatCurrency(gainLoss)}
            <span className="text-xs ml-1">({formatPercent(gainLossPct)})</span>
          </div>
        </div>
      </div>

      {/* Market data row */}
      {quote && (
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800">
          {quote.marketCap ? (
            <div>
              <div className="text-xs text-slate-500 mb-1">Market Cap</div>
              <div className="text-xs font-mono text-slate-300">{formatLargeNumber(quote.marketCap)}</div>
            </div>
          ) : null}
          {quote.volume ? (
            <div>
              <div className="text-xs text-slate-500 mb-1">Volume</div>
              <div className="text-xs font-mono text-slate-300">
                {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(quote.volume)}
              </div>
            </div>
          ) : null}
          {quote.expense != null && (
            <div>
              <div className="text-xs text-slate-500 mb-1">Expense Ratio</div>
              <div className="text-xs font-mono text-slate-300">{(quote.expense * 100).toFixed(2)}%</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
