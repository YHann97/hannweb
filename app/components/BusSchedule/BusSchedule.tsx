'use client'
import React, { useState, useEffect } from 'react';

interface busdata {
  next: object;
  no: number;
  operator: string;
  duration_ms: number;
}

export default function BusSchedule() {
  const [busStopId, setBusStopId] = useState('61101'); // Initial bus stop ID
  const [data, setData] = useState<busdata[] | null>(null); // State to hold bus data
  const [isLoading, setIsLoading] = useState(false); // State to track loading status

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`https://arrivelah2.busrouter.sg/?id=${busStopId}`, {cache: "no-store"});
        if (!response.ok) {
          throw new Error(`Error fetching data: ${response.status}`);
        }
        const update = await response.json();
        setData(update.services.sort((a: busdata, b: busdata) => a.next.duration_ms - b.next.duration_ms));
      } catch (error) {
        console.error(error);
        // Handle error gracefully, e.g., display an error message
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [busStopId]); // Re-run useEffect whenever busStopId changes

  return (
    <div className="flex-wrap flex flex-col gap-2">
      {isLoading ? (
        <p>Loading schedule...</p>
      ) : data ? (
        <table className="table-sm text-black">
          {/* head */}
          <thead>
            <tr>
              <th>Bus</th>
              <th>Operator</th>
              <th>Next Arrival</th>
            </tr>
          </thead>
          <tbody>
            {data.map((busdata: { no: number; operator: string; next: { duration_ms: number } }) => (
              <>
                {/* row 1 */}
                <tr className="bg-base-200">
                  <td>{busdata.no}</td>
                  <td>{busdata.operator}</td>
                  <td>
                    {busdata.next.duration_ms < 60000 ? 'Arriving' : (busdata.next.duration_ms / 60000).toFixed(0) + ' minutes'}
                  </td>
                </tr>
              </>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No data found.</p>
      )}
      <StopID setBusStopId={setBusStopId} />
    </div>
  );
}

const StopID = ({ setBusStopId }: { setBusStopId: (value: string) => void }) => {
  return (
    <div>
      <input
        type="text"
        placeholder="Bus Stop ID"
        className="input input-bordered w-auto max-w-xs py-2"
        onChange={(e) => setBusStopId(e.target.value)}
      />
      </div>
  );
};