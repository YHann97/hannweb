import React from 'react';

const Milestones = () => {
  return (
<section className="flex flex-col py-3 px-4 gap-2 bg-base-100">
<div className="collapse collapse-plus bg-base-100 border border-base-content mx-auto px-4 shadow-xl">
  <input type="radio" name="my-accordion-3" defaultChecked />
  <div className="collapse-title font-semibold">ASEAN Pre-University Scholarship AY2024</div>
  <div className="collapse-content text-sm">Awarded a two-year fully funded boarding programme by MOE (Singapore), enrolled in St Andrew's Junior College.</div>
</div>
<div className="collapse collapse-plus bg-base-100 border border-base-content mx-auto px-4 shadow-xl">
  <input type="radio" name="my-accordion-3" />
  <div className="collapse-title font-semibold">Jacob Ballas Bronze (Project Work)</div>
  <div className="collapse-content text-sm">Secured 'Top Achiever' in cohort for Project Work in AY2024 Singapore-Cambridge GCE A Levels.</div>
</div>
<div className="collapse collapse-plus bg-base-100 border border-base-content mx-auto px-4 shadow-xl">
  <input type="radio" name="my-accordion-3" />
  <div className="collapse-title font-semibold">IET Faraday's Challenge National Finals (Malaysia) - 1st Runner Up</div>
  <div className="collapse-content text-sm">An engineering and innovation based competition hosted by USM in partnership with IET.</div>
</div>
</section>
    );
};

export default Milestones;