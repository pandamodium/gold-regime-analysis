
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ZAxis } from 'recharts';
import { PricePoint, Regime } from '../types';
import { calculateAnnualizedReturnFromLogs, calculateVolatilityFromLogs, calculatePearsonCorrelation, getRollingCorrelation } from '../utils/mathUtils';

interface Props {
  regimeName: string;
  priceData: PricePoint[];
  regimes: Regime[];
}

const RegimeDetail: React.FC<Props> = ({ regimeName, priceData, regimes }) => {
  const [selectedInstanceIdx, setSelectedInstanceIdx] = useState<number>(-1);

  // Filter instances to only those with returns available
  const instancePeriods = useMemo(() => {
    return regimes.map((r, idx) => {
      const slice = priceData.filter(d => d.date >= r.startDate && d.date <= r.endDate);
      if (slice.length < 1) return null;
      
      const first = slice[0];
      const last = slice[slice.length - 1];
      
      // Note: We include data points where returns were pre-calculated
      const sliceWithReturns = slice.filter(d => d.goldRet !== null);
      
      return {
        idx,
        label: `${first.date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })} - ${last.date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })}`,
        fullSlice: slice, // for total return calc
        returnSlice: sliceWithReturns // for stats calc
      };
    }).filter(x => x !== null) as { idx: number; label: string; fullSlice: PricePoint[]; returnSlice: PricePoint[] }[];
  }, [priceData, regimes]);

  // Active data based on selection
  const activeReturnPoints = useMemo(() => {
    if (selectedInstanceIdx === -1) {
      let allPoints: PricePoint[] = [];
      instancePeriods.forEach(p => {
        allPoints = allPoints.concat(p.returnSlice);
      });
      return allPoints;
    } else {
      const found = instancePeriods.find(p => p.idx === selectedInstanceIdx);
      return found ? found.returnSlice : [];
    }
  }, [selectedInstanceIdx, instancePeriods]);

  // Global summary bar chart
  const globalBarData = useMemo(() => {
    return instancePeriods.map(p => {
      // Total return for the period: (P_end / P_start) - 1
      const first = p.fullSlice[0];
      const last = p.fullSlice[p.fullSlice.length - 1];
      return {
        period: p.label,
        gold: ((last.gold / first.gold) - 1) * 100,
        equities: ((last.equities / first.equities) - 1) * 100,
        treasuries: ((last.treasuries / first.treasuries) - 1) * 100,
      };
    });
  }, [instancePeriods]);

  const stats = useMemo(() => {
    if (activeReturnPoints.length < 2) return null;
    
    const goldLogRets = activeReturnPoints.map(d => d.goldRet!);
    const equityLogRets = activeReturnPoints.map(d => d.equityRet!);
    const treasuryLogRets = activeReturnPoints.map(d => d.treasuryRet!);

    // Use arithmetic monthly returns (converted from log) for scatter plots 
    // to make them intuitive: (exp(log_ret) - 1) * 100
    const scatterEquity = activeReturnPoints.map(d => ({
      gold: (Math.exp(d.goldRet!) - 1) * 100,
      asset: (Math.exp(d.equityRet!) - 1) * 100,
    }));
    
    const scatterTreasury = activeReturnPoints.map(d => ({
      gold: (Math.exp(d.goldRet!) - 1) * 100,
      asset: (Math.exp(d.treasuryRet!) - 1) * 100,
    }));

    // Rolling correlation: only makes sense if data is contiguous. 
    // If aggregate, rolling correlation over concatenated data is tricky.
    // For aggregate view, we show rolling correlation of the concatenated series 
    // but warn that it spans multiple eras.
    const rollingCorrEquity = getRollingCorrelation(goldLogRets, equityLogRets, 12).map((c, i) => ({
      value: c.value,
      date: activeReturnPoints[c.dateIdx].date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    }));

    const rollingCorrTreasury = getRollingCorrelation(goldLogRets, treasuryLogRets, 12).map((c, i) => ({
      value: c.value,
      date: activeReturnPoints[c.dateIdx].date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    }));

    return {
      gold: {
        annReturn: calculateAnnualizedReturnFromLogs(goldLogRets),
        vol: calculateVolatilityFromLogs(goldLogRets),
      },
      equities: {
        annReturn: calculateAnnualizedReturnFromLogs(equityLogRets),
        vol: calculateVolatilityFromLogs(equityLogRets),
      },
      treasuries: {
        annReturn: calculateAnnualizedReturnFromLogs(treasuryLogRets),
        vol: calculateVolatilityFromLogs(treasuryLogRets),
      },
      corrGoldEquity: calculatePearsonCorrelation(goldLogRets, equityLogRets),
      corrGoldTreasury: calculatePearsonCorrelation(goldLogRets, treasuryLogRets),
      scatterEquity,
      scatterTreasury,
      rollingCorrEquity,
      rollingCorrTreasury
    };
  }, [activeReturnPoints]);

  if (!stats) return <div className="p-8 text-center text-slate-500">Insufficient data for this regime selection.</div>;

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{regimeName} Analysis</h1>
          <p className="text-slate-500 text-sm">Returns calculated using log-differencing from full continuous series.</p>
        </div>
        <div className="flex gap-2">
           <div className="bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm">
             <div className="text-xs text-slate-400 uppercase font-bold text-center">Observed Months</div>
             <div className="text-lg font-bold text-slate-700 text-center">{activeReturnPoints.length}</div>
           </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
          <i className="fas fa-layer-group text-blue-600 mr-2"></i>
          Total Period Returns (%)
        </h2>
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={globalBarData} margin={{ bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="period" 
                axisLine={false} 
                tickLine={false} 
                fontSize={11} 
                interval={0} 
                angle={-25} 
                textAnchor="end" 
              />
              <YAxis axisLine={false} tickLine={false} stroke="#94a3b8" fontSize={12} unit="%" />
              <Tooltip 
                cursor={{fill: '#f8fafc'}}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                formatter={(val: number) => val.toFixed(2) + '%'}
              />
              <Legend verticalAlign="top" height={36}/>
              <Bar dataKey="gold" fill="#eab308" name="Gold" radius={[4, 4, 0, 0]} />
              <Bar dataKey="equities" fill="#3b82f6" name="Equities" radius={[4, 4, 0, 0]} />
              <Bar dataKey="treasuries" fill="#ef4444" name="Treasuries" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <hr className="border-slate-200" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-100 p-4 rounded-xl border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <i className="fas fa-filter"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Analyze Sub-Period</h3>
            <p className="text-xs text-slate-500 font-medium">Drill down into specific historical instances of this regime</p>
          </div>
        </div>
        <div className="flex-shrink-0">
          <select 
            className="w-full md:w-64 p-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer"
            value={selectedInstanceIdx}
            onChange={(e) => setSelectedInstanceIdx(parseInt(e.target.value))}
          >
            <option value={-1}>Aggregate (All Instances)</option>
            {instancePeriods.map(p => (
              <option key={p.idx} value={p.idx}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Gold', data: stats.gold, color: 'text-yellow-600', icon: 'fa-coins' },
          { label: 'World Equities', data: stats.equities, color: 'text-blue-600', icon: 'fa-globe' },
          { label: 'Treasuries', data: stats.treasuries, color: 'text-rose-600', icon: 'fa-building-columns' }
        ].map(asset => (
          <div key={asset.label} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-600 uppercase text-xs tracking-wider">{asset.label}</h3>
              <i className={`fas ${asset.icon} ${asset.color}`}></i>
            </div>
            <div className="space-y-1">
              <div className="text-3xl font-bold text-slate-900">{(asset.data.annReturn * 100).toFixed(1)}%</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Ann. Total Return</div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400">VOLATILITY</span>
              <span className="text-sm font-semibold text-slate-700">{(asset.data.vol * 100).toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="border-l-4 border-blue-500 pl-4 py-1 flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-800">Gold vs World Equities</h3>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h4 className="text-sm font-bold text-slate-600 mb-4 uppercase tracking-wider text-center">12M Rolling Correlation</h4>
            <div className="h-[250px]">
              {stats.rollingCorrEquity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.rollingCorrEquity}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" hide />
                    <YAxis domain={[-1, 1]} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} name="Correlation" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs italic">Insufficient history in selected period for rolling calculation</div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h4 className="text-sm font-bold text-slate-600 mb-4 uppercase tracking-wider text-center">Monthly Returns (%)</h4>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" dataKey="asset" name="Equity Return" unit="%" fontSize={10} domain={['auto', 'auto']} />
                  <YAxis type="number" dataKey="gold" name="Gold Return" unit="%" fontSize={10} domain={['auto', 'auto']} />
                  <ZAxis range={[50, 50]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Monthlies" data={stats.scatterEquity} fill="#3b82f6" fillOpacity={0.5} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="border-l-4 border-rose-500 pl-4 py-1 flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-800">Gold vs Treasuries</h3>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h4 className="text-sm font-bold text-slate-600 mb-4 uppercase tracking-wider text-center">12M Rolling Correlation</h4>
            <div className="h-[250px]">
              {stats.rollingCorrTreasury.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.rollingCorrTreasury}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" hide />
                    <YAxis domain={[-1, 1]} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#ef4444" strokeWidth={2} dot={false} name="Correlation" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs italic">Insufficient history in selected period for rolling calculation</div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h4 className="text-sm font-bold text-slate-600 mb-4 uppercase tracking-wider text-center">Monthly Returns (%)</h4>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" dataKey="asset" name="Treasury Return" unit="%" fontSize={10} domain={['auto', 'auto']} />
                  <YAxis type="number" dataKey="gold" name="Gold Return" unit="%" fontSize={10} domain={['auto', 'auto']} />
                  <ZAxis range={[50, 50]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Monthlies" data={stats.scatterTreasury} fill="#ef4444" fillOpacity={0.5} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">Dynamic Multi-Asset Stats</h2>
          <span className="text-xs font-bold text-slate-400 uppercase">
            {selectedInstanceIdx === -1 ? 'AGGREGATE MODE' : 'SUB-PERIOD DRILLDOWN'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                <th className="px-6 py-4">Metric</th>
                <th className="px-6 py-4 text-center">Gold</th>
                <th className="px-6 py-4 text-center">Equities</th>
                <th className="px-6 py-4 text-center">Treasuries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-semibold text-slate-700">Ann. Return</td>
                <td className="px-6 py-4 text-center">{(stats.gold.annReturn * 100).toFixed(2)}%</td>
                <td className="px-6 py-4 text-center">{(stats.equities.annReturn * 100).toFixed(2)}%</td>
                <td className="px-6 py-4 text-center">{(stats.treasuries.annReturn * 100).toFixed(2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-semibold text-slate-700">Volatility</td>
                <td className="px-6 py-4 text-center">{(stats.gold.vol * 100).toFixed(2)}%</td>
                <td className="px-6 py-4 text-center">{(stats.equities.vol * 100).toFixed(2)}%</td>
                <td className="px-6 py-4 text-center">{(stats.treasuries.vol * 100).toFixed(2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-semibold text-slate-700">Correlation (to Gold)</td>
                <td className="px-6 py-4 text-center bg-yellow-50 font-bold">1.00</td>
                <td className="px-6 py-4 text-center font-medium">{stats.corrGoldEquity.toFixed(2)}</td>
                <td className="px-6 py-4 text-center font-medium">{stats.corrGoldTreasury.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RegimeDetail;
