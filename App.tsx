
import React, { useState, useMemo } from 'react';
import { parseData } from './utils/dataParser';
import SummaryDashboard from './components/SummaryDashboard';
import RegimeDetail from './components/RegimeDetail';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'summary' | string>('summary');
  
  const { priceData, regimes } = useMemo(() => parseData(), []);

  const uniqueRegimeNames = useMemo(() => {
    const names = new Set<string>();
    regimes.forEach(r => names.add(r.name));
    return Array.from(names);
  }, [regimes]);

  const activeRegimeName = useMemo(() => {
    if (activeTab === 'summary') return null;
    return activeTab;
  }, [activeTab]);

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
        {activeTab === 'summary' ? (
          <SummaryDashboard priceData={priceData} regimes={regimes} />
        ) : (
          <RegimeDetail 
            regimeName={activeRegimeName!} 
            priceData={priceData} 
            regimes={regimes.filter(r => r.name === activeRegimeName)} 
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
