export type Period = '1M' | '6M' | '1Y' | '3Y' | '5Y';

export interface ETFHolding {
  ticker: string;
  name: string;
  shares: number;
  avgCost: number; // average cost per share
}

export interface ETFQuote {
  ticker: string;
  name: string;
  price: number;
  change: number;      // dollar change
  changePercent: number; // percent change
  currency: string;
  marketCap?: number;
  volume?: number;
  expense?: number;    // expense ratio
}

export interface ChartDataPoint {
  date: string;
  value: number;
  [ticker: string]: number | string;
}

export interface PerformanceData {
  period: Period;
  return: number;       // percent
  startValue: number;
  endValue: number;
}
