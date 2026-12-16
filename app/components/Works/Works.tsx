import React from 'react';
import Link from 'next/link';

const Works = () => {
  return (
    <section className="flex flex-col py-3 px-4 gap-2 bg-base-100">
      <div className="collapse collapse-plus bg-base-100 mx-auto px-4">
        <input type="checkbox" aria-label="Toggle Opto project details" />
        <div className="collapse-title font-semibold">
          2026 - Present
          <br />
          Opto: An Optometrist's Dashboard
        </div>
        <div className="collapse-content text-sm">
          Developed a Clinical Dashboard to digitalise patient records and improve vision
          examinations through digital checklisting.
          <br />
          <Link
            href="https://optodata.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold hover:underline"
          >
            → Opto Webpage
          </Link>
        </div>
      </div>

      <div className="collapse collapse-plus bg-base-100 mx-auto px-4">
        <input type="checkbox" aria-label="Toggle Portfolio Website and Dashboard details" />
        <div className="collapse-title font-semibold">
          2025 - Present
          <br />
          Portfolio Website w/ Dashboard
        </div>
        <div className="collapse-content text-sm">
          Portfolio site developed using Next.js and DaisyUI with a multi-section Dashboard
          featuring live Singapore bus arrivals, Brent crude &amp; Malaysian retail fuel analytics,
          and daily/historical MYR exchange rates.
          <br />
          <Link href="/dashboard" className="font-bold hover:underline">
            → Dashboard
          </Link>
        </div>
      </div>

      <div className="collapse collapse-plus bg-base-100 mx-auto px-4">
        <input type="checkbox" aria-label="Toggle NUS Science Research Programme details" />
        <div className="collapse-title font-semibold">
          2024-2025
          <br />
          NUS Science Research Programme (Enrichment)
        </div>
        <div className="collapse-content text-sm">
          Conducted 1.5-year research on the Generation of Orthogonal Oscillations for Magneto
          Impedance Spectroscopy as a student researcher alongside A/P Prof Nikolai Yakovlev from
          NUS.
          <br />
          <Link
            href="https://www.linkedin.com/in/yie-hann/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold hover:underline"
          >
            → Read Paper
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Works;
