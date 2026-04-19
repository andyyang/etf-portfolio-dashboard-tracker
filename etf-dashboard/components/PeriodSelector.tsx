'use client';

import { Period } from '@/lib/types';

const PERIODS: Period[] = ['1M', '6M', '1Y', '3Y', '5Y'];

interface PeriodSelectorProps {
  value: Period;
  onChange: (p: Period) => void;
}

export default function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  return (
    <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
      {PERIODS.map(p => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`
            px-3 py-1.5 rounded-md text-xs font-semibold font-mono tracking-wider
            transition-all duration-200 cursor-pointer
            ${value === p
              ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }
          `}
        >
          {p}
        </button>
      ))}
    </div>
  );
}
