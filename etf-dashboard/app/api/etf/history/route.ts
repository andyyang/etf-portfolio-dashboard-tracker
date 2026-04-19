import { NextRequest, NextResponse } from 'next/server';
import yahooFinance from 'yahoo-finance2';

const periodToDays: Record<string, number> = {
  '1M': 30,
  '6M': 182,
  '1Y': 365,
  '3Y': 1095,
  '5Y': 1825,
};

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get('ticker') ?? '';
  const period = req.nextUrl.searchParams.get('period') ?? '1Y';
  if (!ticker) return NextResponse.json({ error: 'ticker required' }, { status: 400 });

  const days = periodToDays[period] ?? 365;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any[] = await yahooFinance.historical(ticker, {
      period1: startDate,
      period2: new Date(),
      interval: days <= 30 ? '1d' : days <= 182 ? '1wk' : '1mo',
    }) as any;
    const data = result.map((r: any) => ({
      date: r.date instanceof Date ? r.date.toISOString().split('T')[0] : String(r.date),
      close: r.adjClose ?? r.close,
    }));
    return NextResponse.json({ data });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
