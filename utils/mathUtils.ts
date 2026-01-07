
/**
 * Annualizes log returns. 
 * Formula: exp(mean(log_returns) * 12) - 1
 */
export function calculateAnnualizedReturnFromLogs(logReturns: number[]): number {
  if (logReturns.length === 0) return 0;
  const meanLog = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  return Math.exp(meanLog * 12) - 1;
}

/**
 * Calculates annualized volatility from log returns.
 * Formula: stdDev(log_returns) * sqrt(12)
 */
export function calculateVolatilityFromLogs(logReturns: number[]): number {
  if (logReturns.length < 2) return 0;
  const mean = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  const variance = logReturns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (logReturns.length - 1);
  return Math.sqrt(variance * 12);
}

/**
 * Standard Pearson correlation for two series.
 */
export function calculatePearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;
  
  const muX = x.reduce((a, b) => a + b, 0) / n;
  const muY = y.reduce((a, b) => a + b, 0) / n;
  
  let num = 0;
  let denX = 0;
  let denY = 0;
  
  for (let i = 0; i < n; i++) {
    const dx = x[i] - muX;
    const dy = y[i] - muY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  
  const den = Math.sqrt(denX) * Math.sqrt(denY);
  return den === 0 ? 0 : num / den;
}

/**
 * Returns a rolling window correlation.
 */
export function getRollingCorrelation(xReturns: number[], yReturns: number[], window: number): { dateIdx: number, value: number }[] {
  const results = [];
  // Ensure we have enough data
  if (xReturns.length < window) return [];
  
  for (let i = window; i <= xReturns.length; i++) {
    const xSlice = xReturns.slice(i - window, i);
    const ySlice = yReturns.slice(i - window, i);
    results.push({
      dateIdx: i - 1,
      value: calculatePearsonCorrelation(xSlice, ySlice)
    });
  }
  return results;
}
