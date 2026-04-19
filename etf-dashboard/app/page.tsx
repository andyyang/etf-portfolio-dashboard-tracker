'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { ETFHolding, ETFQuote, Period } from '@/lib/types';
import { DEFAULT_ETFS } from '@/lib/defaultETFs';
import SummaryStats from '@/components/SummaryStats';
import PeriodSelector from '@/components/PeriodSelector';
import ETFCard from '@/components/ETFCard';
import AddETFModal from '@/components/AddETFModal';
import { Plus, BarChart3, RefreshCw } from 'lucide-react';

const PortfolioChart = dynamic(() => import('@/components/PortfolioChart'), { ssr: false });

const STORAGE_KEY = 'etf-portfolio-v1';

export default function DashboardPage() {
  const [holdings, setHoldings] = useState<ETFHolding[]>([]);
  const [quotes, setQuotes] = useState<ETFQuote[]>([]);
  const [period, setPeriod] = useState<Period>('1Y');
  const [showAddModal, setShowAddModal] = useState(false);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load holdings from localStorage on mount
  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ETFHolding[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHoldings(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    setHoldings(DEFAULT_ETFS);
  }, []);

  // Persist holdings to localStorage
  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(holdings));
  }, [holdings, mounted]);

  // Fetch quotes for all holdings
  const fetchQuotes = useCallback(async (currentHoldings: ETFHolding[]) => {
    if (!currentHoldings.length) {
      setQuotes([]);
      setQuotesLoading(false);
      return;
    }
    const tickers = currentHoldings.map(h => h.ticker).join(',');
    try {
      const res = await fetch(`/api/etf/quote?tickers=${tickers}`);
      const data = await res.json();
      setQuotes(data.quotes ?? []);
    } catch {
      // keep previous quotes
    } finally {
      setQuotesLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!mounted || !holdings.length) return;
    setQuotesLoading(true);
    fetchQuotes(holdings);
  }, [holdings, mounted, fetchQuotes]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchQuotes(holdings);
  };

  const handleAddETF = (ticker: string, shares: number, avgCost: number) => {
    setHoldings(prev => [
      ...prev,
      { ticker: ticker.toUpperCase(), name: ticker.toUpperCase(), shares, avgCost },
    ]);
  };

  const handleRemove = (ticker: string) => {
    setHoldings(prev => prev.filter(h => h.ticker !== ticker));
    setQuotes(prev => prev.filter(q => q.ticker !== ticker));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Subtle gradient header overlay */}
      <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-sky-950/30 to-transparent pointer-events-none" />

      {/* Navbar */}
      <header className="relative border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center">
              <BarChart3 size={16} className="text-white" />
            </div>
            <div>
              <span className="text-base font-bold text-white tracking-tight">ETF Portfolio</span>
              <span className="hidden sm:inline text-xs text-slate-500 ml-3">Real-time tracker</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Refresh quotes"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Add ETF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Summary Stats */}
        <SummaryStats holdings={holdings} quotes={quotes} loading={quotesLoading} />

        {/* Chart + Period Selector */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest">
              Portfolio History
            </h2>
            <PeriodSelector value={period} onChange={setPeriod} />
          </div>
          {holdings.length > 0 ? (
            <PortfolioChart holdings={holdings} period={period} />
          ) : null}
        </div>

        {/* ETF Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest">
              Holdings ({holdings.length})
            </h2>
          </div>

          {holdings.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-2xl bg-slate-800/60 border border-slate-700 flex items-center justify-center mb-6">
                <BarChart3 size={36} className="text-slate-500" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No ETFs yet</h3>
              <p className="text-slate-500 text-sm max-w-sm mb-8">
                Add your first ETF to start tracking your portfolio performance in real time.
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white font-semibold px-6 py-3 rounded-xl transition-colors cursor-pointer"
              >
                <Plus size={18} />
                Add your first ETF
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {holdings.map(holding => (
                <ETFCard
                  key={holding.ticker}
                  holding={holding}
                  quote={quotes.find(q => q.ticker === holding.ticker)}
                  onRemove={() => handleRemove(holding.ticker)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Add ETF Modal */}
      {showAddModal && (
        <AddETFModal
          onAdd={handleAddETF}
          onClose={() => setShowAddModal(false)}
          existingTickers={holdings.map(h => h.ticker)}
        />
      )}
    </div>
  );
}
