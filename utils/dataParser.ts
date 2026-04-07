
import { PricePoint, Regime } from '../types';
import { RAW_REGIME_CSV, RAW_PRICE_CSV } from '../constants';

export function parseData(customPriceCsv?: string, customRegimeCsv?: string) {
  const priceCsv = customPriceCsv || RAW_PRICE_CSV;
  const regimeCsv = customRegimeCsv || RAW_REGIME_CSV;

  const priceRows = priceCsv.trim().split('\n').slice(1);
  const rawPriceData = priceRows.map(row => {
    const parts = row.split(',');
    const [dateStr, treasuries, gold, equities, yieldVal, cpiVal] = parts;
    const [d, m, y] = dateStr.split('/');
    return {
      date: new Date(Number(y), Number(m) - 1, Number(d)),
      treasuries: parseFloat(treasuries),
      gold: parseFloat(gold),
      equities: parseFloat(equities),
      yield: yieldVal !== undefined ? parseFloat(yieldVal) : undefined,
      cpi: cpiVal !== undefined ? parseFloat(cpiVal) : undefined
    };
  }).filter(p => !isNaN(p.date.getTime()) && !isNaN(p.treasuries))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  if (rawPriceData.length === 0) return { priceData: [], regimes: [] };

  // Calculate log returns for the entire continuous series first
  const priceData: PricePoint[] = rawPriceData.map((point, i) => {
    let treasuryRet = null;
    let goldRet = null;
    let equityRet = null;

    if (i > 0) {
      const prev = rawPriceData[i - 1];
      treasuryRet = Math.log(point.treasuries / prev.treasuries);
      goldRet = Math.log(point.gold / prev.gold);
      equityRet = Math.log(point.equities / prev.equities);
    }

    return {
      ...point,
      treasuryRet,
      goldRet,
      equityRet
    };
  });

  const lastPriceDate = priceData[priceData.length - 1].date;

  const regimeRows = regimeCsv.trim().split('\n').slice(1);
  const regimes: Regime[] = regimeRows.map((row, idx) => {
    const parts = row.split(',');
    if (parts.length < 3) return null;
    const [name, startStr, endStr] = parts;
    const [sY, sM] = startStr.split('/');
    const startDate = new Date(Number(sY), Number(sM) - 1, 1);
    
    let endDate: Date;
    if (endStr.trim().toLowerCase() === 'present') {
      endDate = lastPriceDate;
    } else {
      const [eY, eM] = endStr.split('/');
      endDate = new Date(Number(eY), Number(eM) - 1, 28); 
    }

    return {
      id: `regime-${idx}`,
      name,
      startDate,
      endDate
    };
  }).filter((r): r is Regime => r !== null && !isNaN(r.startDate.getTime()));

  return { priceData, regimes };
}
