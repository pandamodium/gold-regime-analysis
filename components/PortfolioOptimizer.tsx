
import React, { useState, useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ZAxis, BarChart, Bar, Legend } from 'recharts';
import { PricePoint, Regime } from '../types';
import { calculateAnnualizedReturnFromLogs, calculateVolatilityFromLogs } from '../utils/mathUtils';

interface Props {
  priceData: PricePoint[];
  regimes: Regime[];
}

interface PortfolioPoint {
  weights: { gold: number; equities: number; treasuries: number };
  return: number;
  volatility: number;
  sharpe: number;
}

const PortfolioOptimizer: React.FC<Props> = ({ priceData, regimes }) => {
  const uniqueRegimeNames = useMemo(() => Array.from(new Set(regimes.map(r => r.name))), [regimes]);
  const [selectedRegime, setSelectedRegime] = useState(uniqueRegimeNames[0] || "");

  // Generate portfolios for the efficient frontier
  const simulationResults = useMemo(() => {
    if (!selectedRegime) return null;

    // 1. Collect all returns for the selected regime
    const regimePeriods = regimes.filter(r => r.name === selectedRegime);
    let goldLogRets: number[] = [];
    let equityLogRets: number[] = [];
    let treasuryLogRets: number[] = [];

    regimePeriods.forEach(p => {
      const slice = priceData.filter(d => 
        d.date >= p.startDate && d.date <= p.endDate && d.goldRet !== null
      );
      goldLogRets = goldLogRets.concat(slice.map(s => s.goldRet!));
      equityLogRets = equityLogRets.concat(slice.map(s => s.equityRet!));
      treasuryLogRets = treasuryLogRets.concat(slice.map(s => s.treasuryRet!));
    });

    if (goldLogRets.length < 2) return null;

    // 2. Monte Carlo Simulation
    const portfolios: PortfolioPoint[] = [];
    const iterations = 2000;

    for (let i = 0; i < iterations; i++) {
      // Random weights that sum to 1
      let w1 = Math.random();
      let w2 = Math.random();
      let w3 = Math.random();
      const sum = w1 + w2 + w3;
      w1 /= sum;
      w2 /= sum;
      w3 /= sum;

      // Calculate portfolio returns series (arithmetic approximation from logs)
      // Rp = Sum(wi * Ri)
      const pReturns = goldLogRets.map((g, idx) => {
        return (w1 * (Math.exp(g) - 1)) + (w2 * (Math.exp(equityLogRets[idx]) - 1)) + (w3 * (Math.exp(treasuryLogRets[idx]) - 1));
      });

      // Convert back to log for our standard ann/vol utils or just calc directly
      // Since these are arithmetic monthly rebalanced returns:
      const mean = pReturns.reduce((a, b) => a + b, 0) / pReturns.length;
      const annReturn = (Math.pow(1 + mean, 12) - 1);
      
      const variance = pReturns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (pReturns.length - 1);
      const annVolatility = Math.sqrt(variance * 12);
      
      const sharpe = annVolatility === 0 ? 0 : annReturn / annVolatility;

      portfolios.push({
        weights: { gold: w1, equities: w2, treasuries: w3 },
        return: annReturn * 100,
        volatility: annVolatility * 100,
        sharpe
      });
    }

    // 3. Find Max Sharpe and Min Vol
    const maxSharpe = [...portfolios].sort((a, b) => b.sharpe - a.sharpe)[0];
    const minVol = [...portfolios].sort((a, b) => a.volatility - b.volatility)[0];

    return { portfolios, maxSharpe, minVol };
  }, [selectedRegime, priceData, regimes]);

  if (!simulationResults) return <div className="p-12 text-center text-slate-500">Loading optimizer data...</div>;

  const { portfolios, maxSharpe, minVol } = simulationResults;

  // Formatting for Bar Chart
  const weightData = [
    { name: 'Gold', 'Max Sharpe': (maxSharpe.weights.gold * 100).toFixed(1), 'Min Vol': (minVol.weights.gold * 100).toFixed(1) },
    { name: 'Equities', 'Max Sharpe': (maxSharpe.weights.equities * 100).toFixed(1), 'Min Vol': (minVol.weights.equities * 100).toFixed(1) },
    { name: 'Treasuries', 'Max Sharpe': (maxSharpe.weights.treasuries * 100).toFixed(1), 'Min Vol': (minVol.weights.treasuries * 100).toFixed(1) },
  ];

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Portfolio Optimizer</h1>
          <p className="text-slate-500 text-sm">Mean-Variance Optimization based on Historical Regime Dynamics</p>
        </div>
        
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Historical Data Basis</label>
          <select 
            className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            value={selectedRegime}
            onChange={(e) => setSelectedRegime(e.target.value)}
          >
            {uniqueRegimeNames.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Statistics Cards */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-emerald-900 text-white p-6 rounded-2xl shadow-xl border border-emerald-800 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <i className="fas fa-crown text-6xl"></i>
            </div>
            <h3 className="text-emerald-300 text-xs font-bold uppercase tracking-widest mb-4">Optimal Portfolio (Max Sharpe)</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-end border-b border-emerald-800 pb-2">
                <span className="text-emerald-400 text-xs font-medium uppercase">Expected Return</span>
                <span className="text-2xl font-bold">{maxSharpe.return.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between items-end border-b border-emerald-800 pb-2">
                <span className="text-emerald-400 text-xs font-medium uppercase">Annual Volatility</span>
                <span className="text-2xl font-bold">{maxSharpe.volatility.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-emerald-400 text-xs font-medium uppercase">Sharpe Ratio</span>
                <span className="text-3xl font-black text-yellow-400">{maxSharpe.sharpe.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-6">Optimal Allocation Weightings</h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weightData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} fontSize={12} />
                  <Tooltip cursor={{fill: 'transparent'}} />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Bar dataKey="Max Sharpe" fill="#10b981" radius={[0, 4, 4, 0]} name="Max Sharpe" />
                  <Bar dataKey="Min Vol" fill="#64748b" radius={[0, 4, 4, 0]} name="Min Vol" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Frontier Plot */}
        <div className="xl:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-slate-800">Efficient Frontier Simulation</h2>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> Max Sharpe</span>
              <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-slate-900"></div> Min Vol</span>
            </div>
          </div>
          
          <div className="h-[500px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  type="number" 
                  dataKey="volatility" 
                  name="Risk (Volatility)" 
                  unit="%" 
                  domain={['auto', 'auto']}
                  label={{ value: 'Annualized Risk (%)', position: 'bottom', offset: 0, fontSize: 12, fill: '#64748b' }}
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                />
                <YAxis 
                  type="number" 
                  dataKey="return" 
                  name="Return" 
                  unit="%" 
                  domain={['auto', 'auto']}
                  label={{ value: 'Annualized Return (%)', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#64748b' }}
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                />
                <ZAxis range={[20, 20]} />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as PortfolioPoint;
                      return (
                        <div className="bg-slate-900 text-white p-4 rounded-xl shadow-2xl border border-slate-700 text-xs">
                          <p className="font-bold border-b border-slate-700 pb-2 mb-2">Portfolio Metrics</p>
                          <p>Return: {data.return.toFixed(2)}%</p>
                          <p>Risk: {data.volatility.toFixed(2)}%</p>
                          <p className="text-yellow-400 font-bold mt-1">Sharpe: {data.sharpe.toFixed(2)}</p>
                          <hr className="my-2 border-slate-700" />
                          <p>Gold: {(data.weights.gold * 100).toFixed(0)}%</p>
                          <p>Equities: {(data.weights.equities * 100).toFixed(0)}%</p>
                          <p>Treasuries: {(data.weights.treasuries * 100).toFixed(0)}%</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                
                {/* Background Portfolios */}
                <Scatter 
                  name="Simulated Portfolios" 
                  data={portfolios} 
                  fill="#94a3b8" 
                  fillOpacity={0.15} 
                />

                {/* Min Vol Highlight */}
                <Scatter data={[minVol]} fill="#0f172a" shape="diamond">
                  <ZAxis range={[150, 150]} />
                </Scatter>

                {/* Max Sharpe Highlight */}
                <Scatter data={[maxSharpe]} fill="#10b981" shape="star">
                  <ZAxis range={[200, 200]} />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 p-4 bg-slate-50 rounded-lg text-[10px] text-slate-500 italic flex gap-4">
            <p><i className="fas fa-info-circle mr-1"></i> Monte Carlo simulation using 2,000 iterations.</p>
            <p><i className="fas fa-history mr-1"></i> Data range: Aggregated monthly instances of "{selectedRegime}"</p>
          </div>
        </div>
      </div>
      
      {/* Education/Explanation */}
      <div className="bg-slate-900 text-slate-400 p-8 rounded-2xl">
        <h4 className="text-white font-bold mb-4 flex items-center">
          <i className="fas fa-lightbulb text-yellow-500 mr-2"></i>
          Strategic Commentary
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm leading-relaxed">
          <p>
            This optimizer uses the <strong>Markowitz Modern Portfolio Theory</strong> framework to visualize the efficient frontier. 
            By simulating thousands of random asset weight combinations specifically for the <strong>{selectedRegime}</strong> regime, 
            we identify the portfolios that theoretically offered the best risk-reward tradeoff during those historical periods.
          </p>
          <p>
            Observe how the frontier shape changes when switching regimes. Periods of high correlation between Gold and Equities 
            (like specific Overheating phases) often compress the frontier, while low-correlation environments (Reflation) expand 
            the diversification benefits, pushing the frontier further to the top-left (more return for less risk).
          </p>
        </div>
      </div>
    </div>
  );
};

export default PortfolioOptimizer;
