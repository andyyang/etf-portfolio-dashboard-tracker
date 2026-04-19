'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Search, Plus, CheckCircle } from 'lucide-react';

interface SearchResult {
  ticker: string;
  name: string;
  exchange: string;
}

interface AddETFModalProps {
  onAdd: (ticker: string, name: string, shares: number, avgCost: number) => void;
  onClose: () => void;
  existingTickers: string[];
}

export default function AddETFModal({ onAdd, onClose, existingTickers }: AddETFModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [shares, setShares] = useState('');
  const [avgCost, setAvgCost] = useState('');
  const [errors, setErrors] = useState<{ shares?: string; avgCost?: string }>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const doSearch = useCallback((q: string) => {
    if (!q.trim()) { setResults([]); return; }
    setSearching(true);
    fetch(`/api/etf/search?q=${encodeURIComponent(q)}`)
      .then(r => r.json())
      .then(d => setResults(d.results ?? []))
      .catch(() => setResults([]))
      .finally(() => setSearching(false));
  }, []);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 300);
  };

  const handleSelect = (r: SearchResult) => {
    setSelected(r);
    setResults([]);
    setQuery('');
  };

  const validate = () => {
    const errs: { shares?: string; avgCost?: string } = {};
    if (!shares || isNaN(Number(shares)) || Number(shares) <= 0) {
      errs.shares = 'Enter a valid number of shares';
    }
    if (!avgCost || isNaN(Number(avgCost)) || Number(avgCost) <= 0) {
      errs.avgCost = 'Enter a valid avg cost';
    }
    return errs;
  };

  const handleAdd = () => {
    if (!selected) return;
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onAdd(selected.ticker, selected.name, Number(shares), Number(avgCost));
    onClose();
  };

  const isDuplicate = selected && existingTickers.includes(selected.ticker);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl shadow-black/50">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-white">Add ETF</h2>
            <p className="text-xs text-slate-500 mt-0.5">Search and add an ETF to your portfolio</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Search or selected */}
          {!selected ? (
            <div className="relative">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={handleQueryChange}
                  placeholder="Search ETF ticker or name…"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
                {searching && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>

              {results.length > 0 && (
                <div className="absolute w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg overflow-hidden shadow-xl z-10">
                  {results.map(r => (
                    <button
                      key={r.ticker}
                      onClick={() => handleSelect(r)}
                      className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-slate-700 transition-colors cursor-pointer border-b border-slate-700/50 last:border-0"
                    >
                      <div>
                        <div className="font-mono font-bold text-white text-sm">{r.ticker}</div>
                        <div className="text-xs text-slate-400 truncate max-w-[220px]">{r.name}</div>
                      </div>
                      <div className="text-xs text-slate-500 shrink-0">{r.exchange}</div>
                    </button>
                  ))}
                </div>
              )}

              {query.length >= 1 && !searching && results.length === 0 && (
                <div className="mt-2 text-xs text-slate-500 text-center py-4">
                  No ETFs found for &quot;{query}&quot;
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg p-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-white">{selected.ticker}</span>
                  {isDuplicate && (
                    <span className="text-xs bg-amber-400/10 text-amber-400 border border-amber-400/20 px-2 py-0.5 rounded-full">
                      Already in portfolio
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 truncate">{selected.name}</div>
              </div>
              <button
                onClick={() => { setSelected(null); setErrors({}); }}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Form fields */}
          {selected && !isDuplicate && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">
                  Number of Shares
                </label>
                <input
                  type="number"
                  value={shares}
                  onChange={e => { setShares(e.target.value); setErrors(p => ({ ...p, shares: undefined })); }}
                  placeholder="e.g. 10"
                  min="0"
                  step="any"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors tabular-nums"
                />
                {errors.shares && <div className="text-xs text-rose-400 mt-1">{errors.shares}</div>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">
                  Avg Cost / Share
                </label>
                <input
                  type="number"
                  value={avgCost}
                  onChange={e => { setAvgCost(e.target.value); setErrors(p => ({ ...p, avgCost: undefined })); }}
                  placeholder="e.g. 450.00"
                  min="0"
                  step="any"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors tabular-nums"
                />
                {errors.avgCost && <div className="text-xs text-rose-400 mt-1">{errors.avgCost}</div>}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-sm rounded-lg py-3 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            {selected && !isDuplicate && (
              <button
                onClick={handleAdd}
                className="flex-1 bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm rounded-lg py-3 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Plus size={16} />
                Add to Portfolio
              </button>
            )}
            {isDuplicate && (
              <div className="flex-1 flex items-center justify-center gap-2 text-amber-400 text-sm font-medium">
                <CheckCircle size={16} />
                Already added
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
