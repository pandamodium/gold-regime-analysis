
import { PricePoint, Regime } from '../types';
import { RAW_REGIME_CSV, RAW_PRICE_CSV } from '../constants';

export function parseData() {
  const priceRows = RAW_PRICE_CSV.split('\n').slice(1);
  const rawPriceData = priceRows.map(row => {
    const [dateStr, treasuries, gold, equities] = row.split(',');
    const [d, m, y] = dateStr.split('/');
    return {
      date: new Date(Number(y), Number(m) - 1, Number(d)),
      treasuries: parseFloat(treasuries),
      gold: parseFloat(gold),
      equities: parseFloat(equities)
    };
  }).sort((a, b) => a.date.getTime() - b.date.getTime());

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

  const regimeRows = RAW_REGIME_CSV.split('\n').slice(1);
  const regimes: Regime[] = regimeRows.map((row, idx) => {
    const [name, startStr, endStr] = row.split(',');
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
  });

  return { priceData, regimes };
}
