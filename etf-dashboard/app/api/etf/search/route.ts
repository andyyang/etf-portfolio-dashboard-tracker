import { NextRequest, NextResponse } from 'next/server';
import yahooFinance from 'yahoo-finance2';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q') ?? '';
  if (!q || q.length < 1) return NextResponse.json({ results: [] });

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any = await yahooFinance.search(q, { newsCount: 0 });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const etfs = (result.quotes ?? [])
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((r: any) => r.typeDisp === 'ETF' || r.quoteType === 'ETF')
      .slice(0, 8)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((r: any) => ({
        ticker: r.symbol,
        name: r.shortname ?? r.longname ?? r.symbol,
        exchange: r.exchDisp ?? '',
      }));
    return NextResponse.json({ results: etfs });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
