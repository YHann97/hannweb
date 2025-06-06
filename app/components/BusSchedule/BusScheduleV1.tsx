import React from 'react';

interface busdata {
  next: number;
  no: number;
  operator: string;
  duration_ms: number;
}

export default async function BusSchedule() {
  const data = await fetch('https://arrivelah2.busrouter.sg/?id=60081');
  const update = await data.json();

  // Sort the services array by duration_ms before mapping
  update.services.sort((a: busdata, b: busdata) => a.next.duration_ms - b.next.duration_ms);

  return (
    <div className="">
      <table className="table-sm">
        {/* head */}
        <thead>
          <tr>
            <th>Bus</th>
            <th>Operator</th>
            <th>Next Arrival</th>
          </tr>
        </thead>
        <tbody>
          {update.services.map((busdata: { no: string; operator: string; next: { duration_ms: number } }) => (
            <>
              {/* row 1 */}
              <tr className="bg-base-200">
                <td>{busdata.no}</td>
                <td>{busdata.operator}</td>
                <td>
                  {busdata.next.duration_ms < 60000 ? 'Arrived' : (busdata.next.duration_ms / 60000).toFixed(0) + ' minutes'}
                </td>
              </tr>
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
}