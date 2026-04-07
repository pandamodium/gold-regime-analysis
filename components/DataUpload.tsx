
import React, { useState } from 'react';
import { parseData } from '../utils/dataParser';
import { PricePoint, Regime } from '../types';

interface DataUploadProps {
  onDataUpdate: (priceData: PricePoint[], regimes: Regime[]) => void;
}

const DataUpload: React.FC<DataUploadProps> = ({ onDataUpdate }) => {
  const [priceCsv, setPriceCsv] = useState<string | null>(null);
  const [regimeCsv, setRegimeCsv] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setter(text);
    };
    reader.readAsText(file);
  };

  const handleApply = () => {
    try {
      const { priceData, regimes } = parseData(priceCsv || undefined, regimeCsv || undefined);
      if (priceData.length === 0) {
        throw new Error('No valid price data found in CSV');
      }
      onDataUpdate(priceData, regimes);
      setError(null);
      alert('Data updated successfully!');
    } catch (err: any) {
      setError(err.message || 'Failed to parse data');
    }
  };

  const handleReset = () => {
    const { priceData, regimes } = parseData();
    onDataUpdate(priceData, regimes);
    setPriceCsv(null);
    setRegimeCsv(null);
    setError(null);
    alert('Reset to default data');
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
          <i className="fas fa-file-upload"></i>
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Management</h2>
          <p className="text-slate-500 text-sm">Upload custom CSV files to analyze your own data</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 mb-8">
        {/* Price Data Upload */}
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-700 block mb-2">Price History CSV</span>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <i className="fas fa-cloud-upload-alt text-slate-400 text-2xl mb-2"></i>
                  <p className="mb-2 text-sm text-slate-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-slate-400">Date, Treasuries, Gold, World_Equity, Yield, CPI (CSV)</p>
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".csv"
                  onChange={(e) => handleFileChange(e, setPriceCsv)}
                />
              </label>
            </div>
          </label>
          {priceCsv && (
            <div className="text-xs text-emerald-600 flex items-center gap-1">
              <i className="fas fa-check-circle"></i> Price file loaded
            </div>
          )}
        </div>

        {/* Regime Data Upload */}
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-700 block mb-2">Regime Definitions CSV</span>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <i className="fas fa-calendar-alt text-slate-400 text-2xl mb-2"></i>
                  <p className="mb-2 text-sm text-slate-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-slate-400">regime, start_date (YYYY/MM), end_date (YYYY/MM or Present)</p>
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".csv"
                  onChange={(e) => handleFileChange(e, setRegimeCsv)}
                />
              </label>
            </div>
          </label>
          {regimeCsv && (
            <div className="text-xs text-emerald-600 flex items-center gap-1">
              <i className="fas fa-check-circle"></i> Regime file loaded
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
          <i className="fas fa-exclamation-triangle"></i>
          {error}
        </div>
      )}

      <div className="flex gap-4">
        <button
          onClick={handleApply}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2"
        >
          <i className="fas fa-play"></i> Apply Custom Data
        </button>
        <button
          onClick={handleReset}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <i className="fas fa-undo"></i> Reset to Default
        </button>
      </div>

      <div className="mt-8 pt-8 border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Expected CSV Formats</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-slate-50 p-4 rounded-lg">
            <p className="text-xs font-mono text-slate-600 mb-2">Prices (prices.csv):</p>
            <pre className="text-[10px] text-slate-500 overflow-x-auto">
              Date,Treasuries,Gold,World_Equity,Yield,CPI{"\n"}
              31/07/1940,178.85,33.85,18.67,2.5,1.2{"\n"}
              31/08/1940,179.50,33.85,19.35,2.6,1.3
            </pre>
          </div>
          <div className="bg-slate-50 p-4 rounded-lg">
            <p className="text-xs font-mono text-slate-600 mb-2">Regimes (regimes.csv):</p>
            <pre className="text-[10px] text-slate-500 overflow-x-auto">
              regime,start_date,end_date{"\n"}
              Balanced Growth,1962/01,1968/11{"\n"}
              Reflation,2016/11,Present
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataUpload;
