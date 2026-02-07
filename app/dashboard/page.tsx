import React from 'react'
import NavBar from '../components/Navbar/NavBar'
import Footer from '../components/Footer/Footer'
import NGBusSchedule from '../components/BusSchedule/NGBusSchedule'
import Forex from '../components/Forex/Forex'
import Link from 'next/link'

const dashboard = () => {
  return (
    <main>
    <NavBar/>
    <header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Dashboard</h1>
          </div>
    </header>
    <div className="flex flex-wrap flex-col">
    <div className="bg-base-100 px-2">
          <div className="flex flex-wrap flex-row gap-x-20 gap-y-3">
          <div className="flex-auto order-1">{<NGBusSchedule/>}</div>
          <div className="flex-auto order-2">{<Forex/>}</div></div>
    </div>
    <header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Useful Links</h1>
          </div>
    </header>
    <div className="bg-base-100 flex flex-wrap gap-3 px-6 py-6 flex-row">
     <div className="card border border-base-content text-base-content shadow-xl flex-auto">
     <div className="card-body card-outline">
     <h2 className="card-title">Budget</h2>
     <p>Monthly and Yearly Expenses Records</p>
     <div className="card-actions justify-end">
     <button className="btn btn-outline"><Link href="https://docs.google.com/spreadsheets/d/1XYHYhvgtJhpSyf1kcmq2WoNgYSAxHGKxiTMwlpVvBmI/edit?usp=sharing" target="_blank">Proceed</Link></button>
    </div>
    </div>
    </div>
    <div className="card border border-base-content text-base-content shadow-xl flex-auto">
     <div className="card-body flex-auto">
     <h2 className="card-title">Google Drive</h2>
     <p>Documents and Presentations</p>
     <div className="card-actions justify-end">
     <button className="btn btn-outline"><Link href="https://drive.google.com" target="_blank">Proceed</Link></button>
  </div>
</div>
</div>
<div className="card border border-base-content text-base-content shadow-xl flex-auto">
     <div className="card-body flex-auto">
     <h2 className="card-title">Whatsapp</h2>
     <p>Chat and Social Networking</p>
     <div className="card-actions justify-end">
     <button className="btn btn-outline"><Link href="https://web.whatsapp.com" target="_blank">Proceed</Link></button>
  </div>
</div>
</div>
    </div>
    </div>
    <Footer/>
    </main>
  )
}

export default dashboard