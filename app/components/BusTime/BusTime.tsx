'use server'
import React from 'react';

// --- TYPE DEFINITIONS for the API response ---
// This eliminates the need for inline types and satisfies 'no-explicit-any'.

interface NextBus {
  time: string;
  duration_ms: number;
}

interface BusService {
  no: string;      // Bus number can be alphanumeric (e.g., "960e")
  operator: string;
  next: NextBus;
  // subsequent buses are optional in the API response
  next2?: NextBus;
  next3?: NextBus;
}

interface ApiResponse {
  services: BusService[];
}

// --- HELPER FUNCTION for formatting time ---
// This keeps your JSX clean and the logic reusable.

const formatArrivalTime = (duration_ms: number): string => {
  if (duration_ms < 60000) {
    return 'Arriving';
  }
  const minutes = Math.round(duration_ms / 60000);
  return `${minutes} min`;
};

// --- THE REACT SERVER COMPONENT ---

export default async function Page() {
  const busStopId = '61101';
  const refreshedTime = new Date().toLocaleTimeString('en-SG', { timeZone: 'Asia/Singapore' });

  try {
    const response = await fetch(`https://arrivelah2.busrouter.sg/?id=${busStopId}`, { cache: 'no-store' });

    // Gracefully handle API errors (e.g., invalid bus stop ID)
    if (!response.ok) {
      throw new Error(`API request failed with status: ${response.status}`);
    }

    const data: ApiResponse = await response.json();

    // Filter out services that have no upcoming bus to prevent errors
    const availableServices = data.services.filter(service => service.next);

    if (availableServices.length === 0) {
      return (
        <div className="text-center p-4">
          <h2 className="text-xl font-bold">Home</h2>
          <p className="mt-2">No bus services found at this time.</p>
          <p className="text-sm text-gray-500 mt-1">Last updated: {refreshedTime}</p>
        </div>
      );
    }

    return (
      <div className="p-4">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">Home</h1>
          <p className="text-sm text-gray-500">Last updated: {refreshedTime}</p>
        </div>

        {/* The DaisyUI 'stats' component handles the responsive layout.
            It's vertical on small screens ('stats-vertical') and
            horizontal on large screens and up ('lg:stats-horizontal'). */}
        <div className="stats stats-vertical lg:stats-horizontal shadow-sm w-full">
          {/* Map OVER the services array to create a NEW 'stat' card for EACH bus */}
          {availableServices.map((bus) => (
            <div key={bus.no} className="stat">
              <div className="stat-title">Bus {bus.no}</div>
              <div className="stat-value">{formatArrivalTime(bus.next.duration_ms)}</div>
              <div className="stat-desc">{bus.operator}</div>
            </div>
          ))}
        </div>
      </div>
    );

  } catch (error) {
    console.error("Failed to fetch bus data:", error);
    return (
      <div className="p-4 text-center text-red-500">
        <h2 className="text-xl font-bold">Error</h2>
        <p>Could not load bus schedule for stop {busStopId}. Please try again later.</p>
      </div>
    );
  }
}