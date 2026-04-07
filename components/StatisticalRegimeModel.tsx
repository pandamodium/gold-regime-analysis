
import React, { useState, useMemo, useEffect } from 'react';
import { PricePoint } from '../types';
import { calculatePearsonCorrelation, calculateAnnualizedReturnFromLogs } from '../utils/mathUtils';
import { 
  ScatterChart, 
  Scatter, 
  XAxis, 
  YAxis, 
  ZAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';

interface StatisticalRegimeModelProps {
  priceData: PricePoint[];
}

interface RegimeCluster {
  id: number;
  name: string;
  meanYield: number;
  meanCPI: number;
  equityGoldCorr: number;
  avgEquityRet: number;
  avgGoldRet: number;
  count: number;
  color: string;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const StatisticalRegimeModel: React.FC<StatisticalRegimeModelProps> = ({ priceData }) => {
  const [numRegimes, setNumRegimes] = useState<number>(3);
  const [isAuto, setIsAuto] = useState<boolean>(true);
  const [clusters, setClusters] = useState<RegimeCluster[]>([]);
  const [assignedData, setAssignedData] = useState<any[]>([]);

  // Filter data that has yield and cpi
  const validData = useMemo(() => {
    return priceData.filter(p => p.yield !== undefined && p.cpi !== undefined && p.equityRet !== null && p.goldRet !== null);
  }, [priceData]);

  // K-Means Implementation
  const runKMeans = (data: any[], k: number) => {
    if (data.length === 0) return { clusters: [], assigned: [] };

    // Normalize features (Yield and CPI)
    const yields = data.map(d => d.yield!);
    const cpis = data.map(d => d.cpi!);
    const minY = Math.min(...yields);
    const maxY = Math.max(...yields);
    const minC = Math.min(...cpis);
    const maxC = Math.max(...cpis);

    const normalize = (val: number, min: number, max: number) => (max === min ? 0 : (val - min) / (max - min));

    const normalizedPoints = data.map(d => ({
      y: normalize(d.yield!, minY, maxY),
      c: normalize(d.cpi!, minC, maxC),
      original: d
    }));

    // Initialize centroids randomly
    let centroids = Array.from({ length: k }, () => ({
      y: Math.random(),
      c: Math.random()
    }));

    let assignments = new Array(normalizedPoints.length).fill(-1);
    let iterations = 0;
    let changed = true;

    while (changed && iterations < 50) {
      changed = false;
      iterations++;

      // Assignment step
      normalizedPoints.forEach((p, i) => {
        let minDist = Infinity;
        let bestK = 0;
        centroids.forEach((c, ki) => {
          const dist = Math.sqrt(Math.pow(p.y - c.y, 2) + Math.pow(p.c - c.c, 2));
          if (dist < minDist) {
            minDist = dist;
            bestK = ki;
          }
        });
        if (assignments[i] !== bestK) {
          assignments[i] = bestK;
          changed = true;
        }
      });

      // Update step
      const newCentroids = Array.from({ length: k }, () => ({ y: 0, c: 0, count: 0 }));
      normalizedPoints.forEach((p, i) => {
        const ki = assignments[i];
        newCentroids[ki].y += p.y;
        newCentroids[ki].c += p.c;
        newCentroids[ki].count++;
      });

      centroids = newCentroids.map(c => ({
        y: c.count > 0 ? c.y / c.count : Math.random(),
        c: c.count > 0 ? c.c / c.count : Math.random()
      }));
    }

    // Calculate WCSS for elbow method
    let wcss = 0;
    normalizedPoints.forEach((p, i) => {
      const c = centroids[assignments[i]];
      wcss += Math.pow(p.y - c.y, 2) + Math.pow(p.c - c.c, 2);
    });

    return { assignments, centroids, wcss };
  };

  // Suggest optimal K using elbow method
  const suggestK = () => {
    if (validData.length < 10) return 2;
    const wcssList = [];
    for (let k = 1; k <= 6; k++) {
      const { wcss } = runKMeans(validData, k);
      wcssList.push(wcss);
    }
    
    // Find the "elbow" - where the second derivative is maximized or rate of change drops
    let bestK = 3;
    let maxDrop = -1;
    for (let i = 1; i < wcssList.length - 1; i++) {
      const drop = (wcssList[i-1] - wcssList[i]) / (wcssList[i] - wcssList[i+1]);
      if (drop > maxDrop) {
        maxDrop = drop;
        bestK = i + 1;
      }
    }
    return bestK;
  };

  useEffect(() => {
    if (validData.length === 0) return;

    const k = isAuto ? suggestK() : numRegimes;
    if (isAuto && k !== numRegimes) {
      setNumRegimes(k);
    }

    const { assignments } = runKMeans(validData, k);

    const clusterStats: RegimeCluster[] = [];
    for (let i = 0; i < k; i++) {
      const pointsInCluster = validData.filter((_, idx) => assignments[idx] === i);
      if (pointsInCluster.length === 0) continue;

      const equityRets = pointsInCluster.map(p => p.equityRet!);
      const goldRets = pointsInCluster.map(p => p.goldRet!);
      
      clusterStats.push({
        id: i,
        name: `Regime ${i + 1}`,
        meanYield: pointsInCluster.reduce((a, b) => a + b.yield!, 0) / pointsInCluster.length,
        meanCPI: pointsInCluster.reduce((a, b) => a + b.cpi!, 0) / pointsInCluster.length,
        equityGoldCorr: calculatePearsonCorrelation(equityRets, goldRets),
        avgEquityRet: calculateAnnualizedReturnFromLogs(equityRets),
        avgGoldRet: calculateAnnualizedReturnFromLogs(goldRets),
        count: pointsInCluster.length,
        color: COLORS[i % COLORS.length]
      });
    }

    setClusters(clusterStats);
    setAssignedData(validData.map((d, i) => ({
      ...d,
      cluster: assignments[i],
      color: COLORS[assignments[i] % COLORS.length]
    })));
  }, [validData, numRegimes, isAuto]);

  if (validData.length === 0) {
    return (
      <div className="bg-white p-12 rounded-xl shadow-sm border border-slate-200 text-center">
        <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
          <i className="fas fa-exclamation-triangle text-slate-400 text-2xl"></i>
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Insufficient Data</h2>
        <p className="text-slate-500 max-w-md mx-auto mb-8">
          This model requires <strong>Yield</strong> and <strong>CPI</strong> data to define statistical regimes. 
          Please upload a CSV containing these columns in the Data tab.
        </p>
        <div className="bg-slate-50 p-4 rounded-lg inline-block text-left">
          <p className="text-xs font-mono text-slate-500 mb-1">Required Columns:</p>
          <code className="text-xs text-blue-600">Date, Treasuries, Gold, World_Equity, Yield, CPI</code>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Controls */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Statistical Regime Discovery</h2>
          <p className="text-slate-500 text-sm">Clustering based on Yield and CPI states</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-700">Auto-Suggest:</span>
            <button 
              onClick={() => setIsAuto(!isAuto)}
              className={`w-12 h-6 rounded-full transition-colors relative ${isAuto ? 'bg-blue-600' : 'bg-slate-300'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${isAuto ? 'left-7' : 'left-1'}`}></div>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-700">Number of Regimes:</span>
            <input 
              type="range" 
              min="2" 
              max="6" 
              value={numRegimes} 
              disabled={isAuto}
              onChange={(e) => setNumRegimes(parseInt(e.target.value))}
              className="w-32 accent-blue-600 disabled:opacity-50"
            />
            <span className="bg-slate-100 px-3 py-1 rounded font-bold text-blue-600">{numRegimes}</span>
          </div>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Scatter Plot */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-6 uppercase tracking-wider">Regime Mapping (Yield vs CPI)</h3>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <XAxis 
                  type="number" 
                  dataKey="yield" 
                  name="Yield" 
                  unit="%" 
                  label={{ value: 'US 10yr Yield (%)', position: 'bottom', offset: 0 }}
                />
                <YAxis 
                  type="number" 
                  dataKey="cpi" 
                  name="CPI" 
                  unit="%" 
                  label={{ value: 'US CPI (YoY %)', angle: -90, position: 'left' }}
                />
                <ZAxis type="number" range={[60, 60]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Data Points" data={assignedData}>
                  {assignedData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.6} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Correlation Summary */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-6 uppercase tracking-wider">Equity-Gold Correlation</h3>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clusters} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" domain={[-1, 1]} />
                <YAxis dataKey="name" type="category" width={80} />
                <Tooltip />
                <Bar dataKey="equityGoldCorr" name="Correlation">
                  {clusters.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Stats Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Regime</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Avg Yield</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Avg CPI</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Equity Return</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Gold Return</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Correlation</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Observations</th>
            </tr>
          </thead>
          <tbody>
            {clusters.map((cluster) => (
              <tr key={cluster.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cluster.color }}></div>
                    <span className="font-bold text-slate-900">{cluster.name}</span>
                  </div>
                </td>
                <td className="p-4 text-slate-600 font-mono">{(cluster.meanYield).toFixed(2)}%</td>
                <td className="p-4 text-slate-600 font-mono">{(cluster.meanCPI).toFixed(2)}%</td>
                <td className={`p-4 font-bold font-mono ${cluster.avgEquityRet >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {(cluster.avgEquityRet * 100).toFixed(2)}%
                </td>
                <td className={`p-4 font-bold font-mono ${cluster.avgGoldRet >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {(cluster.avgGoldRet * 100).toFixed(2)}%
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden w-24">
                      <div 
                        className={`h-full rounded-full ${cluster.equityGoldCorr >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ 
                          width: `${Math.abs(cluster.equityGoldCorr) * 100}%`,
                          marginLeft: cluster.equityGoldCorr < 0 ? 'auto' : '0'
                        }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-slate-700 w-10">
                      {cluster.equityGoldCorr.toFixed(2)}
                    </span>
                  </div>
                </td>
                <td className="p-4 text-slate-400 text-sm">{cluster.count} months</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Insights */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
          <h4 className="text-blue-900 font-bold mb-3 flex items-center gap-2">
            <i className="fas fa-lightbulb"></i>
            Model Interpretation
          </h4>
          <p className="text-blue-800 text-sm leading-relaxed">
            This model uses <strong>K-Means Clustering</strong> to partition history into distinct macroeconomic environments based on Yields and Inflation. 
            By analyzing the correlation within these clusters, we can identify which "regimes" favor diversification (low/negative correlation) 
            versus those where assets move in tandem (high positive correlation).
          </p>
        </div>
        <div className="bg-emerald-50 p-6 rounded-xl border border-emerald-100">
          <h4 className="text-emerald-900 font-bold mb-3 flex items-center gap-2">
            <i className="fas fa-chart-pie"></i>
            Portfolio Implications
          </h4>
          <p className="text-emerald-800 text-sm leading-relaxed">
            Regimes with <strong>negative correlation</strong> between Equities and Gold are ideal for "balanced" portfolios, as one asset typically 
            hedges the other. Regimes with <strong>positive correlation</strong> suggest a common macro driver (like liquidity or currency debasement) 
            dominating both asset classes, reducing the benefit of simple diversification.
          </p>
        </div>
      </div>
    </div>
  );
};

export default StatisticalRegimeModel;
