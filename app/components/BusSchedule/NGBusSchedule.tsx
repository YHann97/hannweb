'use client'
import React, { useState, useEffect } from 'react';
import SGBusIcon from '../Icons/SGDoubleDecker';
import Accessible from '../Icons/Accessible';


// --- TYPE DEFINITIONS ---

interface NextBus {
  time: string;
  duration_ms: number;
  lat: number;
  lng: number;
  load: string;
  feature: string;
  type: string; // 'SD' = Single, 'DD' = Double, 'BD' = Bendy
}

interface BusService {
  no: string;
  operator: string;
  next: NextBus;
  next2?: NextBus;
  next3?: NextBus;
}

interface ApiResponse {
  services: BusService[];
}

interface BusStopData {
  [id: string]: [number, number, string]; // [Lat, Lng, Name]
}

export interface BusStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distance?: number;
}

export interface BusScheduleProps {
  selectedStop?: BusStop | null;
  onSelectStop?: (stop: BusStop) => void;
  isActive?: boolean;
}

// --- HELPER FUNCTIONS ---

const formatArrivalTime = (duration_ms: number): string => {
  if (duration_ms < 0) return 'Arr';
  if (duration_ms < 60000) return 'Arr';
  const minutes = Math.round(duration_ms / 60000);
  return `${minutes} min`;
};

// Operator Color Logic
const getOperatorColor = (operator: string) => {
  const op = operator.toUpperCase();
  // SBST: Purple, SMRT: Red, TTS: Green, GAS: Yellow/Gold
  switch (op) {
    case 'SBST': 
      return { bg: 'bg-[#632189]', text: 'text-white' }; // SBS Purple
    case 'SMRT': 
      return { bg: 'bg-[#CA0011]', text: 'text-white' }; // SMRT Red
    case 'TTS': 
      return { bg: 'bg-[#007A33]', text: 'text-white' }; // Tower Transit Green
    case 'GAS': 
      return { bg: 'bg-[#FFD100]', text: 'text-black' }; // Go-Ahead Yellow (Black text for contrast)
    default: 
      return { bg: 'bg-[#40a825]', text: 'text-white' }; // Default Green
  }
};

// --- ICONS ---

const DoubleDeckerIcon = () => (
  <div className="tooltip tooltip-bottom" data-tip="Double Decker">
   <SGBusIcon className="w-10 h-10 text-black" />
  </div>
);

const WheelchairIcon = () => (
    <div className="tooltip tooltip-bottom" data-tip="Wheelchair Accessible">
      <Accessible className="w-10 h-10 text-black" />
    </div>
);

// Haversine formula
const getDistanceFromLatLonInM = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; 
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// --- SUB-COMPONENTS ---

const LoadingSpinner = () => (
  <div className="flex justify-center items-center p-8">
    <span className="loading loading-spinner loading-lg text-[#40a825]"></span>
  </div>
);

// --- MAIN COMPONENT ---

export default function BusSchedule({
  selectedStop: controlledStop,
  onSelectStop,
  isActive = true,
}: BusScheduleProps = {}) {
  // Database State
  const [allStops, setAllStops] = useState<BusStop[]>([]);
  const [isDbReady, setIsDbReady] = useState(false);

  // Search/Locate State
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredStops, setFilteredStops] = useState<BusStop[]>([]);
  const [isLocating, setIsLocating] = useState(false);

  // Bus Data State
  const [internalStop, setInternalStop] = useState<BusStop | null>(null);
  const selectedStop = controlledStop !== undefined ? controlledStop : internalStop;
  const updateSelectedStop = (stop: BusStop) => {
    if (onSelectStop) {
      onSelectStop(stop);
    } else {
      setInternalStop(stop);
    }
  };

  const [arrivalData, setArrivalData] = useState<BusService[] | null>(null);
  const [isLoadingArrivals, setIsLoadingArrivals] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // UI State
  const [expandedBusNo, setExpandedBusNo] = useState<string | null>(null);

  // 1. Fetch Bus Stop Database on Mount
  useEffect(() => {
    const fetchStops = async () => {
      try {
        const res = await fetch('https://data.busrouter.sg/v1/stops.min.json');
        if (!res.ok) throw new Error('Failed to load bus stop list');
        
        const data: BusStopData = await res.json();
        
        const stopsArray: BusStop[] = Object.entries(data).map(([id, details]) => ({
          id,
          lat: details[0],
          lng: details[1],
          name: String(details[2]), 
        }));
        
        setAllStops(stopsArray);
        setIsDbReady(true);
        
        // Default stop (only if none already selected)
        if (!controlledStop) {
          const defaultStop = stopsArray.find(s => s.id === '17099');
          if (defaultStop) updateSelectedStop(defaultStop);
        }
        
      } catch (err) {
        console.error(err);
        setError("Could not load bus stop database. Search may not work.");
      }
    };
    fetchStops();
  }, []);

  // 2. Search Logic
  useEffect(() => {
    if (!searchQuery.trim() || !isDbReady) {
      setFilteredStops([]);
      return;
    }
    
    const lowerQuery = searchQuery.toLowerCase();
    const results = allStops
      .filter(s => s.name.toLowerCase().includes(lowerQuery) || s.id.includes(lowerQuery))
      .slice(0, 10);
      
    setFilteredStops(results);
  }, [searchQuery, allStops, isDbReady]);

  // 3. Geolocation Logic
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    if (!isDbReady) {
      setError("Please wait for bus stop data to load.");
      return;
    }

    setIsLocating(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const stopsWithDistance = allStops.map(stop => ({
          ...stop,
          distance: getDistanceFromLatLonInM(latitude, longitude, stop.lat, stop.lng)
        }));

        stopsWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));

        setFilteredStops(stopsWithDistance.slice(0, 5));
        setSearchQuery(''); 
        setIsLocating(false);
      },
      () => {
        setError("Unable to retrieve location.");
        setIsLocating(false);
      },
      { timeout: 10000 }
    );
  };

  // 4. Fetch Arrivals (only poll while Transport section is active)
  useEffect(() => {
    if (!selectedStop || !isActive) return;

    let cancelled = false;

    const fetchArrivals = async () => {
      setIsLoadingArrivals(true);
      setError(null);
      setExpandedBusNo(null);

      try {
        const response = await fetch(`https://arrivelah2.busrouter.sg/?id=${selectedStop.id}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Failed to fetch arrivals");
        
        const data: ApiResponse = await response.json();
        const sortedServices = data.services
          .filter(service => service.next)
          .sort((a, b) => a.next.duration_ms - b.next.duration_ms);
        
        if (!cancelled) {
          setArrivalData(sortedServices);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setArrivalData(null);
          setError("Could not load bus arrivals. Please try again shortly.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingArrivals(false);
        }
      }
    };

    fetchArrivals();
    const intervalId = setInterval(fetchArrivals, 60000); // Auto-update every 1 min
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [selectedStop, isActive]);

  const toggleRow = (busNo: string) => {
    setExpandedBusNo(prev => prev === busNo ? null : busNo);
  };

  return (
    <div className="w-full bg-transparent">
      <div className="card w-full bg-white shadow-xs text-black border border-stone-200 rounded-2xl">
        <div className="card-body p-5 sm:p-6">
          
          {/* Header */}
          <div className="mb-5">
            <h2 className="text-xl font-sans font-semibold text-stone-900 tracking-tight">Arrivals</h2>
            <p className="font-sans text-xs text-stone-500 mt-1">
              {selectedStop ? (
                <span>
                  <span className="font-semibold text-stone-900">{selectedStop.id}</span> • {selectedStop.name}
                </span>
              ) : 'Select a bus stop'}
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3 relative z-30 font-sans mb-6">
            <div className="join w-full">
              <input 
                className="input input-bordered join-item w-full bg-white text-black placeholder:text-gray-400 focus:outline-none focus:border-primary" 
                placeholder={isDbReady ? "Search stop name or ID..." : "Loading database..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={!isDbReady}
              />
              <button 
                className="btn bg-primary hover:bg-[#73A9CE] join-item text-white border-none px-6"
                onClick={handleLocateMe}
                disabled={isLocating || !isDbReady}
              >
                {isLocating ? <span className="loading loading-spinner loading-xs"></span> : (
                   <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-geo-alt-fill" viewBox="0 0 16 16">
                   <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6"/>
                 </svg>
                )}
              </button>
            </div>

            {/* Results Dropdown */}
            {filteredStops.length > 0 && (
               <ul className="menu bg-white w-full p-2 rounded-lg border border-gray-100 shadow-2xl absolute top-14 left-0 z-50 max-h-60 overflow-y-auto">
                <li className="menu-title text-gray-400 text-xs uppercase font-sans tracking-wider">
                  {searchQuery ? 'Search Results' : 'Nearest Stops'}
                </li>
                {filteredStops.map((stop) => (
                  <li key={stop.id}>
                    <button 
                      onClick={() => {
                        updateSelectedStop(stop);
                        setFilteredStops([]); 
                        setSearchQuery('');
                      }}
                      className="flex justify-between text-black hover:bg-gray-50 py-3"
                    >
                      <div className="flex flex-col items-start">
                         <span className="font-sans font-bold text-base">{stop.name}</span>
                         <span className="text-xs text-gray-400 bg-gray-100 px-1 rounded">{stop.id}</span>
                      </div>
                      {stop.distance && <span className="text-xs font-bold text-[#40a825]">{~~stop.distance}m</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          
          <div className="divider my-0"></div>

          {error && (
            <div className="alert alert-error bg-red-50 border-red-200 text-red-800 font-sans text-sm py-3 mb-4 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span>{error}</span>
            </div>
          )}

          {/* Schedule List */}
          <div className="min-h-[300px] font-sans">
            {isLoadingArrivals && !arrivalData ? (
              <LoadingSpinner />
            ) : arrivalData && arrivalData.length > 0 ? (
              <div className="flex flex-col gap-3 mt-4">
                
                {arrivalData.map((bus) => {
                  const operatorStyle = getOperatorColor(bus.operator);
                  
                  return (
                    <div key={bus.no} className="group border border-gray-200 rounded-xl bg-white hover:shadow-md transition-all duration-200 overflow-hidden">
                      
                      {/* --- MAIN CARD ROW --- */}
                      <div 
                        onClick={() => toggleRow(bus.no)}
                        className="flex flex-col sm:flex-row items-center sm:h-24 cursor-pointer p-4 gap-4 relative"
                      >
                        
                        {/* Left: Bus Number & Operator */}
                        <div className="flex items-center w-full sm:w-auto gap-4">
                          <div className={`h-12 w-24 rounded-lg flex items-center justify-center shadow-sm ${operatorStyle.bg}`}>
                            <span className={`text-2xl font-bold tracking-wide ${operatorStyle.text}`}>{bus.no}</span>
                          </div>
                          <span className="text-xl font-bold text-black tracking-tight">{bus.operator}</span>
                        </div>

                        {/* Right: Timings (Grid with vertical bars) */}
                        <div className="flex w-full sm:ml-auto justify-between sm:justify-end items-center gap-2 sm:gap-6 mt-2 sm:mt-0">
                          
                          {/* 1st Timing (Main) */}
                          <div className="flex flex-col relative pl-3 border-l-4 border-[#40a825]">
                             <span className="text-[10px] font-bold text-gray-400 uppercase leading-none mb-1">Next</span>
                             <div className="flex items-center gap-2">
                               {(() => {
                                 const label = formatArrivalTime(bus.next.duration_ms);
                                 return (
                                   <span className="text-2xl font-bold text-black leading-none">
                                     {label === 'Arr' ? 'Arr' : label.replace(' min', '')}
                                     {label !== 'Arr' && <span className="text-sm font-normal text-gray-500 ml-0.5">min</span>}
                                   </span>
                                 );
                               })()}
                               {bus.next.type === 'DD' && <DoubleDeckerIcon />}
                               {bus.next.feature === 'WAB' && <WheelchairIcon />}
                             </div>
                          </div>

                          {/* 2nd Timing */}
                          {bus.next2 && (
                            <div className="flex flex-col pl-3 border-l-4 border-[#40a825] opacity-80">
                               <div className="h-2"></div> {/* Spacer for alignment */}
                               {(() => {
                                 const label = formatArrivalTime(bus.next2.duration_ms);
                                 return (
                                   <span className="text-xl font-bold text-black leading-none">
                                     {label === 'Arr' ? 'Arr' : label.replace(' min', '')}
                                     {label !== 'Arr' && <span className="text-sm font-normal text-gray-500 ml-0.5">min</span>}
                                   </span>
                                 );
                               })()}
                            </div>
                          )}

                          {/* 3rd Timing - FIXED LINTER CONFLICT HERE */}
                          {bus.next3 && (
                            <div className="hidden sm:flex flex-col pl-3 border-l-4 border-[#40a825] opacity-60">
                               <div className="h-2"></div>
                               {(() => {
                                 const label = formatArrivalTime(bus.next3.duration_ms);
                                 return (
                                   <span className="text-xl font-bold text-black leading-none">
                                     {label === 'Arr' ? 'Arr' : label.replace(' min', '')}
                                     {label !== 'Arr' && <span className="text-sm font-normal text-gray-500 ml-0.5">min</span>}
                                   </span>
                                 );
                               })()}
                            </div>
                          )}

                        </div>
                      </div>

                      {/* --- EXPANDED DETAILS (For Load Info) --- */}
                      {expandedBusNo === bus.no && (
                        <div className="bg-gray-50 px-4 py-3 border-t border-gray-100 flex gap-4 text-xs sm:text-sm animate-in fade-in slide-in-from-top-1">
                           <div className="flex items-center gap-2">
                              <span className="text-gray-500 font-semibold">Crowd:</span>
                              <span className={`badge badge-sm border-none text-white ${bus.next.load === 'SEA' ? 'bg-green-600' : bus.next.load === 'SDA' ? 'bg-yellow-500' : 'bg-red-600'}`}>
                                 {bus.next.load === 'SEA' ? 'Available' : bus.next.load === 'SDA' ? 'Standing' : 'Crowded'}
                              </span>
                           </div>
                           <div className="flex items-center gap-2">
                              <span className="text-gray-500 font-semibold">Type:</span>
                              <span className="text-black font-medium">
                                {bus.next.type === 'SD' ? 'Single Deck' : bus.next.type === 'DD' ? 'Double Deck' : 'Bendy'}
                              </span>
                           </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col justify-center items-center h-48 text-gray-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" className="bi bi-slash-circle mb-2 opacity-20" viewBox="0 0 16 16">
                  <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16"/>
                  <path d="M11.354 4.646a.5.5 0 0 0-.708 0l-6 6a.5.5 0 0 0 .708.708l6-6a.5.5 0 0 0 0-.708"/>
                </svg>
                <p>No buses running at this stop.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}