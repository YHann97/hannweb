'use server'
import React from 'react'

interface busdata {
  no: number
  operator: string
  duration_ms: number
}


export default async function Page() {
  let data = await fetch('https://arrivelah2.busrouter.sg/?id=61101',{ cache : 'no-store'})
  let update = await data.json()
  return (
    <div>
  <div className="stats shadow">
  <div className="stat">
  {update.services.map((busdata: { no: string; operator: string; next: { duration_ms: number } }) => (
    <><div className="stat-title">{busdata.no} {"(" + "Home" + ")"}</div><div className="stat-value">{busdata.next.duration_ms < 60000 ? 'Arriving' : (busdata.next.duration_ms / 60000).toFixed(0) + ' mins'}</div><div className="stat-desc">{"Refreshed: " + new Date().toLocaleTimeString()}</div></>
    ))}
  </div>
</div>
</div>
  )
}