
import React, { useState, useMemo, useEffect } from 'react';
import { parseData } from './utils/dataParser';
import SummaryDashboard from './components/SummaryDashboard';
import RegimeDetail from './components/RegimeDetail';
import PortfolioOptimizer from './components/PortfolioOptimizer';
import DataUpload from './components/DataUpload';
import StatisticalRegimeModel from './components/StatisticalRegimeModel';
import { PricePoint, Regime } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'summary' | 'portfolio' | 'data' | 'statistical' | string>('summary');
  
  const [data, setData] = useState<{ priceData: PricePoint[], regimes: Regime[] }>(() => parseData());

  const { priceData, regimes } = data;

  const uniqueRegimeNames = useMemo(() => {
    const names = new Set<string>();
    regimes.forEach(r => names.add(r.name));
    return Array.from(names);
  }, [regimes]);

  const handleDataUpdate = (newPriceData: PricePoint[], newRegimes: Regime[]) => {
    setData({ priceData: newPriceData, regimes: newRegimes });
    setActiveTab('summary');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-yellow-500 text-slate-900 p-2 rounded-lg font-bold">
              <i className="fas fa-chart-line"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight">Macro Regime Correlation Analyzer</h1>
          </div>
          <div className="hidden md:block text-slate-400 text-sm italic">
            Institutional Research Portal
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-[60px] z-40 overflow-x-auto">
        <div className="container mx-auto px-4 flex gap-1 pt-2">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'summary' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <i className="fas fa-home mr-2"></i>Summary
          </button>
          
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'portfolio' 
                ? 'border-emerald-600 text-emerald-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <i className="fas fa-briefcase mr-2"></i>Optimizer
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'data' 
                ? 'border-orange-600 text-orange-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <i className="fas fa-database mr-2"></i>Data
          </button>

          <button
            onClick={() => setActiveTab('statistical')}
            className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'statistical' 
                ? 'border-purple-600 text-purple-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <i className="fas fa-microchip mr-2"></i>Statistical Model
          </button>

          <div className="h-6 w-px bg-slate-200 my-auto mx-2 self-center"></div>

          {uniqueRegimeNames.map(name => (
            <button
              key={name}
              onClick={() => setActiveTab(name)}
              className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 whitespace-nowrap ${
                activeTab === name 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8">
        {activeTab === 'summary' && (
          <SummaryDashboard priceData={priceData} regimes={regimes} />
        )}
        
        {activeTab === 'portfolio' && (
          <PortfolioOptimizer priceData={priceData} regimes={regimes} />
        )}

        {activeTab === 'data' && (
          <DataUpload onDataUpdate={handleDataUpdate} />
        )}

        {activeTab === 'statistical' && (
          <StatisticalRegimeModel priceData={priceData} />
        )}

        {activeTab !== 'summary' && activeTab !== 'portfolio' && activeTab !== 'data' && activeTab !== 'statistical' && (
          <RegimeDetail 
            regimeName={activeTab} 
            priceData={priceData} 
            regimes={regimes.filter(r => r.name === activeTab)} 
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-50 border-t border-slate-200 py-6">
        <div className="container mx-auto px-4 text-center text-slate-400 text-xs">
          <p>© 2024 Investment Strategy Group. All data is for research purposes only.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
