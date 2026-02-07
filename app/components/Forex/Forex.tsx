'use client'
import React, { useState, useEffect, useMemo } from 'react';

// --- TYPES ---

interface RateRecord {
  date: string;
  rate_type: 'buying' | 'selling';
  [currencyCode: string]: string; // Dynamic columns: usd, sgd, gbp, etc. (lowercase in API)
}

// --- CONSTANTS ---

const CURRENCY_META: Record<string, { name: string, bg: string, text: string }> = {
  USD: { name: 'United States Dollar', bg: 'bg-[#5D803F]', text: 'text-white' }, 
  SGD: { name: 'Singapore Dollar', bg: 'bg-[#B92B27]', text: 'text-white' },    
  EUR: { name: 'Euro', bg: 'bg-[#2B4F81]', text: 'text-white' },               
  CHF: { name: 'Swiss Franc', bg: 'bg-[#D52B1E]', text: 'text-white' },         
  GBP: { name: 'British Pound', bg: 'bg-[#00247D]', text: 'text-white' },       
  JPY: { name: 'Japanese Yen', bg: 'bg-[#BC002D]', text: 'text-white' },        
  CNY: { name: 'Chinese Renminbi', bg: 'bg-[#DE2910]', text: 'text-white' },    
  AUD: { name: 'Australian Dollar', bg: 'bg-[#00008B]', text: 'text-white' },
  KRW: { name: 'South Korean Won', bg: 'bg-[#0F64CD]', text: 'text-white' },
  HKD: { name: 'Hong Kong Dollar', bg: 'bg-[#D2232A]', text: 'text-white' },
  THB: { name: 'Thai Baht', bg: 'bg-[#2D2A4A]', text: 'text-white' },
  IDR: { name: 'Indonesian Rupiah', bg: 'bg-[#FF0000]', text: 'text-white' },
  CAD: { name: 'Canadian Dollar', bg: 'bg-[#FF0000]', text: 'text-white' },
};

const DEFAULT_META = { name: 'Currency', bg: 'bg-stone-400', text: 'text-white' };

export default function ForexBoard() {
  const [rates, setRates] = useState<Record<string, number>>({});
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [thirdCurrency, setThirdCurrency] = useState('EUR');
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchLatestRates = async () => {
      try {
        setLoading(true);
        // Using 1130 dataset with sort=-date for latest data
        const response = await fetch(
          "https://api.data.gov.my/data-catalogue?id=exchangerates_daily_1130&limit=10&sort=-date"
        );
        
        if (!response.ok) throw new Error('API Sync Failed');
        
        const records: RateRecord[] = await response.json();

        if (!Array.isArray(records) || records.length === 0) {
          throw new Error('No data available');
        }

        // Records come in pairs: buying and selling for the same date.
        const latestDate = records[0].date;
        setLastUpdated(latestDate);

        // Filter records for the latest date
        const latestRecords = records.filter(r => r.date === latestDate);
        
        // Build the rate map by averaging Buying and Selling (to get Middle rate)
        const newRateMap: Record<string, number> = {};
        
        // Identify all available currency columns (keys that are 3-letter lowercase codes)
        const sampleRecord = latestRecords[0];
        const currencyCodes = Object.keys(sampleRecord).filter(key => 
          /^[a-z]{3}$/.test(key) && key !== 'date' && key !== 'rate_type'
        );

        currencyCodes.forEach(code => {
          const buyRow = latestRecords.find(r => r.rate_type === 'buying');
          const sellRow = latestRecords.find(r => r.rate_type === 'selling');
          
          const buyVal = buyRow && buyRow[code] ? parseFloat(buyRow[code]) : null;
          const sellVal = sellRow && sellRow[code] ? parseFloat(sellRow[code]) : null;

          if (buyVal && sellVal) {
            // Store with uppercase key for consistency with CURRENCY_META
            newRateMap[code.toUpperCase()] = (buyVal + sellVal) / 2; // Calculate Middle
          } else if (sellVal) {
            newRateMap[code.toUpperCase()] = sellVal; // Fallback to selling
          } else if (buyVal) {
            newRateMap[code.toUpperCase()] = buyVal; // Fallback to buying
          }
        });

        setRates(newRateMap);
        setError(null);
      } catch (err) {
        console.error("Forex Fetch Error:", err);
        setError("Rate Sync Unavailable");
      } finally {
        setLoading(false);
      }
    };

    fetchLatestRates();
  }, []);

  const availableCurrencies = useMemo(() => {
    return Object.keys(rates).filter(c => c !== 'USD' && c !== 'SGD').sort();
  }, [rates]);

  const renderCurrencyRow = (code: string, isEditable = false) => {
    const meta = CURRENCY_META[code] || { ...DEFAULT_META, name: code };
    const rate = rates[code];
    const formattedRate = rate ? rate.toFixed(2) : '—.——';
    
    return (
      <div className="group relative flex flex-col mb-10 last:mb-0">
        <div className="flex items-center gap-3 mb-2">
          <div className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest uppercase shadow-sm ${meta.bg} ${meta.text}`}>
            {code}
          </div>
          <span className="text-[11px] font-sans font-semibold text-stone-700 uppercase tracking-widest truncate">
            {meta.name}
          </span>
          
          {isEditable && (
             <button 
               onClick={() => setIsSearching(!isSearching)}
               className="ml-auto p-1 text-stone-300 hover:text-stone-900 transition-colors"
             >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6"/>
                </svg>
             </button>
          )}
        </div>

        <div className="flex justify-between items-baseline border-b border-stone-100 pb-2">
          <span className="font-sans font-bold text-stone-200 text-xs tracking-[0.2em]">MYR</span>
          <span className="font-sans font-medium text-5xl text-stone-900 tracking-tighter">
            {formattedRate}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex justify-center w-full p-4 bg-transparent">
      <div className="card w-full md:w-[380px]  bg-white shadow-xl border border-black rounded-[2.5rem] overflow-visible">
        <div className="card-body p-4 sm:p-6 relative">
          
          <div className="mb-6 pl-2">
            <h2 className="text-3xl font-serif font-light text-stone-950 tracking-tight">
              Rates
            </h2>
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-amber-400' : 'bg-green-500'} animate-pulse`} />
              <p className="text-[9px] text-stone-400 uppercase tracking-[0.2em]">
                {loading ? 'Fetching...' : `Live • ${lastUpdated}`}
              </p>
            </div>
          </div>

          {loading ? (
             <div className="space-y-10 animate-pulse py-4">
                {[1,2,3].map(i => (
                  <div key={i} className="flex flex-col gap-3">
                    <div className="h-4 w-24 bg-stone-50 rounded" />
                    <div className="h-12 w-full bg-stone-50 rounded-lg" />
                  </div>
                ))}
             </div>
          ) : error ? (
            <div className="py-16 text-center">
               <span className="text-stone-400 font-serif italic text-lg">{error}</span>
            </div>
          ) : (
            <div className="flex flex-col">
              {renderCurrencyRow('USD')}
              {renderCurrencyRow('SGD')}
              
              <div className="relative">
                {renderCurrencyRow(thirdCurrency, true)}

                {isSearching && (
                  <div className="absolute top-12 left-0 right-0 bg-white border border-stone-100 shadow-2xl rounded-3xl z-50 p-3 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
                      {availableCurrencies.map(code => (
                        <button
                          key={code}
                          onClick={() => {
                            setThirdCurrency(code);
                            setIsSearching(false);
                          }}
                          className={`w-full text-left px-4 py-3 rounded-2xl text-sm transition-all flex items-center justify-between group ${thirdCurrency === code ? 'bg-stone-950 text-white' : 'text-stone-600 hover:bg-stone-50'}`}
                        >
                           <span className="font-bold">{code}</span>
                           <span className="text-[10px] opacity-40 group-hover:opacity-100">{CURRENCY_META[code]?.name || ''}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}