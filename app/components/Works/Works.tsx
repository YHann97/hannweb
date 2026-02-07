import React from 'react';

const Works = () => {
  return (
<section className="flex flex-col py-3 px-4 gap-2 bg-base-100">
<div className="collapse collapse-plus bg-base-100 border border-base-content mx-auto px-4 shadow-xl">
  <input type="radio" name="my-accordion-3" defaultChecked />
  <div className="collapse-title font-semibold">NUS Science Research Programme (Enrichment)</div>
  <div className="collapse-content text-sm">Conducted 1.5 year long research on the Generation of Orthogonal Osciallations for Magneto Impedance Spectroscopy as student researcher alongside A/P Prof Nikolai Yakovlev from NUS. </div>
</div>
<div className="collapse collapse-plus bg-base-100 border border-base-content mx-auto px-4 shadow-xl">
  <input type="radio" name="my-accordion-3" />
  <div className="collapse-title font-semibold">Kwong Wai Shiu Hospital</div>
  <div className="collapse-content text-sm">Led engagement sessions for bonding between the volunteers and the elderly. Actively volunteered with KWSH during 2024 Polling Day, and weekly programmes from 2024-2025.</div>
</div>
<div className="collapse collapse-plus bg-base-100 border border-base-content mx-auto px-4 shadow-xl">
  <input type="radio" name="my-accordion-3" />
  <div className="collapse-title font-semibold">Metropolitan YMCA Singapore</div>
  <div className="collapse-content text-sm">Volunteered from 2024-2025 with MYHomeshine, prioritsing interactions with the Elderly at their homes and uplifting their living environment. Partcipated over 7 visits under this programme.</div>
</div>
</section>
    );
};

export default Works;