
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import { PricePoint, Regime } from '../types';
import { calculateAnnualizedReturnFromLogs, calculatePearsonCorrelation } from '../utils/mathUtils';

interface Props {
  priceData: PricePoint[];
  regimes: Regime[];
}

const SummaryDashboard: React.FC<Props> = ({ priceData, regimes }) => {
  const summaryStats = useMemo(() => {
    const uniqueNames = Array.from(new Set(regimes.map(r => r.name)));
    
    return uniqueNames.map(name => {
      const regimePeriods = regimes.filter(r => r.name === name);
      let allGoldReturns: number[] = [];
      let allEquityReturns: number[] = [];
      let allTreasuryReturns: number[] = [];
      
      regimePeriods.forEach(p => {
        const slice = priceData.filter(d => 
          d.date >= p.startDate && 
          d.date <= p.endDate && 
          d.goldRet !== null && 
          d.equityRet !== null && 
          d.treasuryRet !== null
        );
        
        allGoldReturns = allGoldReturns.concat(slice.map(s => s.goldRet!));
        allEquityReturns = allEquityReturns.concat(slice.map(s => s.equityRet!));
        allTreasuryReturns = allTreasuryReturns.concat(slice.map(s => s.treasuryRet!));
      });

      return {
        regime: name,
        goldReturn: calculateAnnualizedReturnFromLogs(allGoldReturns) * 100,
        equityReturn: calculateAnnualizedReturnFromLogs(allEquityReturns) * 100,
        treasuryReturn: calculateAnnualizedReturnFromLogs(allTreasuryReturns) * 100,
        goldEquityCorr: calculatePearsonCorrelation(allGoldReturns, allEquityReturns),
        goldTreasuryCorr: calculatePearsonCorrelation(allGoldReturns, allTreasuryReturns),
        equityTreasuryCorr: calculatePearsonCorrelation(allEquityReturns, allTreasuryReturns)
      };
    });
  }, [priceData, regimes]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
            <i className="fas fa-chart-bar text-blue-600 mr-2"></i>
            Annualized Returns by Regime (%)
          </h2>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryStats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="regime" axisLine={false} tickLine={false} fontSize={12} />
                <YAxis axisLine={false} tickLine={false} fontSize={12} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} 
                  formatter={(value: number) => value.toFixed(2) + '%'}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar name="Gold" dataKey="goldReturn" fill="#eab308" radius={[4, 4, 0, 0]} />
                <Bar name="World Equities" dataKey="equityReturn" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar name="Treasuries" dataKey="treasuryReturn" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
            <i className="fas fa-link text-blue-600 mr-2"></i>
            Asset Correlation Dynamics
          </h2>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={summaryStats}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="regime" fontSize={11} />
                <PolarRadiusAxis angle={30} domain={[-1, 1]} stroke="#94a3b8" />
                <Radar
                  name="Gold / Equity"
                  dataKey="goldEquityCorr"
                  stroke="#eab308"
                  fill="#eab308"
                  fillOpacity={0.2}
                />
                <Radar
                  name="Gold / Treasury"
                  dataKey="goldTreasuryCorr"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.2}
                />
                <Radar
                  name="Equity / Treasury"
                  dataKey="equityTreasuryCorr"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                />
                <Tooltip />
                <Legend iconType="circle" />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-800">Cross-Asset Statistics Across Regimes</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-bold tracking-wider">
                <th className="px-6 py-4">Macro Regime</th>
                <th className="px-6 py-4 text-right">Gold Ann.</th>
                <th className="px-6 py-4 text-right">Equity Ann.</th>
                <th className="px-6 py-4 text-right">Corr (G-E)</th>
                <th className="px-6 py-4 text-right">Corr (G-T)</th>
                <th className="px-6 py-4 text-right">Corr (E-T)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {summaryStats.map((stat) => (
                <tr key={stat.regime} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-semibold text-slate-700">{stat.regime}</td>
                  <td className={`px-6 py-4 text-right font-medium ${stat.goldReturn >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {stat.goldReturn.toFixed(2)}%
                  </td>
                  <td className={`px-6 py-4 text-right font-medium ${stat.equityReturn >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {stat.equityReturn.toFixed(2)}%
                  </td>
                  <td className="px-6 py-4 text-right text-slate-600 font-medium">{stat.goldEquityCorr.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right text-slate-600 font-medium">{stat.goldTreasuryCorr.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right text-slate-600 font-medium">{stat.equityTreasuryCorr.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SummaryDashboard;
