'use client'
import React, { useState, useEffect } from 'react';

// --- TYPE DEFINITIONS ---

// Describes the object for the next arriving bus
interface NextBus {
  time: string;
  duration_ms: number;
  lat: number;
  lng: number;
  load: string;
  feature: string;
  type: string;
}

// Describes a single bus service (e.g., bus number 15)
interface BusService {
  no: string; // API returns the bus number as a string, e.g., "15"
  operator: string;
  next: NextBus; // The next bus is a required object
  // You can also add optional types for subsequent buses if you plan to use them
  next2?: NextBus;
  next3?: NextBus;
}

// Describes the top-level structure of the API response
interface ApiResponse {
  services: BusService[];
}

// --- COMPONENT ---

export default function BusSchedule() {
  const [busStopId, setBusStopId] = useState('61101'); // Initial bus stop ID
  const [data, setData] = useState<BusService[] | null>(null); // Use the well-defined BusService type
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null); // State for handling errors

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null); // Reset error on new fetch
      try {
        const response = await fetch(`https://arrivelah2.busrouter.sg/?id=${busStopId}`, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`Error fetching data: ${response.status}`);
        }
        // Tell TypeScript what shape to expect from the JSON response
        const update: ApiResponse = await response.json();

        // Filter out services that might not have a next bus to prevent errors, then sort
        const sortedServices = update.services
          .filter(service => service.next) // Robustness: ensures service.next exists
          .sort((a, b) => a.next.duration_ms - b.next.duration_ms);

        setData(sortedServices);
      } catch (err) {
        if (err instanceof Error) {
            setError(err.message);
        } else {
            setError("An unknown error occurred.");
        }
        console.error(err);
        setData(null); // Clear old data on error
      } finally {
        setIsLoading(false);
      }
    };

    if (busStopId) { // Only fetch if busStopId is not empty
        fetchData();
    }
  }, [busStopId]);

  return (
    <div className="flex-wrap flex flex-col gap-2">
      <StopID setBusStopId={setBusStopId} />

      {isLoading && <p>Loading schedule...</p>}
      {error && <p className="text-red-500">Error: {error}</p>}
      {!isLoading && !error && data && (
        <table className="table-sm text-black">
          <thead>
            <tr>
              <th>Bus</th>
              <th>Operator</th>
              <th>Next Arrival</th>
            </tr>
          </thead>
          <tbody>
            {/* The type for `busService` is now correctly inferred from `data` */}
            {data.map((busService) => (
              // Added a unique key, which is required by React for lists
              <tr key={busService.no} className="bg-base-200">
                <td>{busService.no}</td>
                <td>{busService.operator}</td>
                <td>
                  {busService.next.duration_ms < 60000 ? 'Arriving' : `${(busService.next.duration_ms / 60000).toFixed(0)} minutes`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!isLoading && !error && (!data || data.length === 0) && (
        <p>No bus services found for this stop.</p>
      )}
    </div>
  );
}

const StopID = ({ setBusStopId }: { setBusStopId: (value: string) => void }) => {
  return (
    <div>
      <input
        type="text"
        placeholder="Bus Stop ID"
        defaultValue="61101"
        className="input input-bordered w-auto max-w-xs py-2"
        onChange={(e) => setBusStopId(e.target.value)}
      />
    </div>
  );
};