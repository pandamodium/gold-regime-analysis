
export interface PricePoint {
  date: Date;
  treasuries: number;
  gold: number;
  equities: number;
  yield?: number;
  cpi?: number;
  treasuryRet: number | null;
  goldRet: number | null;
  equityRet: number | null;
}

export interface Regime {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
}

export interface ReturnMetric {
  asset: string;
  annualizedReturn: number;
  volatility: number;
  sharpeRatio: number;
}

export interface CorrelationMetric {
  pair: string;
  value: number;
}

export interface RegimeStats {
  regimeName: string;
  returns: ReturnMetric[];
  correlations: CorrelationMetric[];
  startDate: Date;
  endDate: Date;
}
