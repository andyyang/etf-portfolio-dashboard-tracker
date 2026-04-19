import { NextRequest, NextResponse } from 'next/server';
import yahooFinance from 'yahoo-finance2';

export async function GET(req: NextRequest) {
  const tickers = req.nextUrl.searchParams.get('tickers')?.split(',').filter(Boolean) ?? [];
  if (!tickers.length) return NextResponse.json({ quotes: [] });

  try {
    const results = await Promise.allSettled(
      tickers.map(t => yahooFinance.quote(t))
    );
    const quotes = results
      .map((r, i) => {
        if (r.status === 'rejected') return null;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q: any = r.value;
        return {
          ticker: tickers[i],
          name: q.shortName ?? q.longName ?? tickers[i],
          price: q.regularMarketPrice ?? 0,
          change: q.regularMarketChange ?? 0,
          changePercent: q.regularMarketChangePercent ?? 0,
          currency: q.currency ?? 'USD',
          marketCap: q.marketCap,
          volume: q.regularMarketVolume,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          expense: (q as any).annualReportExpenseRatio,
        };
      })
      .filter(Boolean);
    return NextResponse.json({ quotes });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
