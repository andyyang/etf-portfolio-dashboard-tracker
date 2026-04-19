import { ETFHolding } from './types';

export const DEFAULT_ETFS: ETFHolding[] = [
  { ticker: 'SPY',  name: 'SPDR S&P 500 ETF Trust',        shares: 10, avgCost: 400 },
  { ticker: 'QQQ',  name: 'Invesco QQQ Trust',               shares: 5,  avgCost: 350 },
  { ticker: 'VTI',  name: 'Vanguard Total Stock Market ETF', shares: 8,  avgCost: 200 },
];
