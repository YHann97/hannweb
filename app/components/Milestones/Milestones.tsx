import React from 'react';
import Link from 'next/link';

const Milestones = () => {
  return (
    <section className="flex flex-col py-3 px-4 gap-2 bg-base-100">
      <div className="collapse collapse-plus bg-base-100 mx-auto px-4">
        <input type="checkbox" aria-label="Toggle ASEAN Pre-University Scholarship details" />
        <div className="collapse-title font-semibold">
          2024-2025
          <br />
          ASEAN Pre-University Scholarship AY2024
        </div>
        <div className="collapse-content text-sm">
          Awarded a two-year fully funded boarding programme by MOE (Singapore), enrolled in St
          Andrew's Junior College.
          <br />
          <Link
            href="https://www.moe.gov.sg/financial-matters/awards-scholarships/asean-scholarship/malaysia"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold hover:underline"
          >
            → Details
          </Link>
        </div>
      </div>

      <div className="collapse collapse-plus bg-base-100 mx-auto px-4">
        <input type="checkbox" aria-label="Toggle Jacob Ballas Bronze details" />
        <div className="collapse-title font-semibold">
          2024
          <br />
          Jacob Ballas Bronze (Project Work)
        </div>
        <div className="collapse-content text-sm">
          Secured 'Top Achiever' in cohort for Project Work in AY2024 Singapore-Cambridge GCE A
          Levels.
          <br />
          <Link
            href="https://www.standrewsjc.moe.edu.sg/2025-sajc-jc1-and-jc2-awards/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold hover:underline"
          >
            → Details
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Milestones;
