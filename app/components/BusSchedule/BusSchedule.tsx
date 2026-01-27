'use client'
import React, { useState, useEffect, FormEvent } from 'react';

// --- TYPE DEFINITIONS (Unchanged, they are already great!) ---
interface NextBus {
  time: string;
  duration_ms: number;
  lat: number;
  lng: number;
  load: string;
  feature: string;
  type: string;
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

// --- HELPER FUNCTION for formatting time ---
// This keeps the JSX clean and the logic reusable.
const formatArrivalTime = (duration_ms: number): string => {
  if (duration_ms < 60000) {
    return 'Arriving';
  }
  const minutes = Math.round(duration_ms / 60000);
  return `${minutes} min`;
};

// --- UI SUB-COMPONENTS for clarity and reuse ---

const LoadingSpinner = () => (
  <div className="flex justify-center items-center p-8">
    <span className="loading loading-spinner loading-lg text-primary"></span>
  </div>
);

const ErrorDisplay = ({ message }: { message: string }) => (
  <div role="alert" className="alert alert-error">
    <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2 2m2-2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    <span>Error: {message}</span>
  </div>
);

const SearchForm = ({ onSearch, initialBusStopId, isLoading }: { onSearch: (id: string) => void; initialBusStopId: string; isLoading: boolean; }) => {
  const [inputValue, setInputValue] = useState(initialBusStopId);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault(); // Prevent page reload on form submission
    if (inputValue.trim()) {
      onSearch(inputValue.trim()); // Trigger the search
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 items-end">
      <div className="form-control w-full">
        <label className="label">
          <span className="label-text font-semibold">Bus Stop ID</span>
        </label>
        <input
          type="text"
          placeholder="e.g., 61101"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          className="input input-bordered w-full"
          disabled={isLoading}
        />
      </div>
      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={isLoading}>
        {isLoading && <span className="loading loading-spinner"></span>}
        Search
      </button>
    </form>
  );
};


// --- MAIN COMPONENT ---

export default function BusSchedule() {
  const [busStopId, setBusStopId] = useState('61101');
  const [data, setData] = useState<BusService[] | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start loading initially
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Don't fetch if busStopId is empty
    if (!busStopId) {
      setData(null);
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`https://arrivelah2.busrouter.sg/?id=${busStopId}`, { cache: "no-store" });
        if (!response.ok) {
          // Provide a more specific error for invalid bus stop IDs
          if (response.status === 404 || response.status === 400) {
              throw new Error(`Invalid or non-existent bus stop ID: ${busStopId}`);
          }
          throw new Error(`API request failed with status ${response.status}`);
        }
        const update: ApiResponse = await response.json();
        const sortedServices = update.services
          .filter(service => service.next)
          .sort((a, b) => a.next.duration_ms - b.next.duration_ms);

        setData(sortedServices);
      } catch (err) {
        if (err instanceof Error) {
            setError(err.message);
        } else {
            setError("An unknown error occurred.");
        }
        console.error(err);
        setData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [busStopId]); // Effect runs only when busStopId changes

  return (
    // Center the card on the page with a pleasant background
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card card-border border-base-content border w-full max-w-2xl bg-base-100 ">
        <div className="card-body">
          <h2 className="card-title text-2xl">Bus Arrival Schedule</h2>
          <p className="text-base-content/70 mb-4">
            Enter a bus stop ID to see live arrival times.
          </p>

          <SearchForm onSearch={setBusStopId} initialBusStopId="61101" isLoading={isLoading} />
          
          <div className="divider">Results for Bus Stop {busStopId}</div>

          {/* Results container with a minimum height to prevent layout jumps */}
          <div className="mt-4 min-h-[300px]">
            {isLoading ? <LoadingSpinner /> :
             error ? <ErrorDisplay message={error} /> :
             data && data.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>Bus</th>
                      <th>Operator</th>
                      <th className='text-right'>Next Arrival</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((busService) => (
                      <tr key={busService.no}>
                        <td className="font-bold text-lg">{busService.no}</td>
                        <td>{busService.operator}</td>
                        <td className='text-right font-medium'>
                          {formatArrivalTime(busService.next.duration_ms)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className='flex justify-center items-center h-full'>
                <p className="text-center text-base-content/60">No bus services found for this stop.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}