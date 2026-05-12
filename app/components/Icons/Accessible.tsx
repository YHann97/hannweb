// components/icons/SGBusIcon.tsx
import React from 'react';

const SGBusIcon = ({ className = "w-12 h-12" }) => {
  return (
 <svg 
  xmlns="http://www.w3.org/2000/svg" 
  width="24" 
  height="24" 
  fill="none" 
  viewBox="0 0 16 16"
>
  {/* Head - Kept at y=3 for height consistency with the bus */}
  <circle cx="6.5" cy="3" r="1.5" fill="black" />

  {/* The Wheel - Centered and stable */}
  <path 
    fill="black" 
    fillRule="evenodd" 
    d="M6 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0-1.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" 
    clipRule="evenodd" 
  />

  {/* The Body Frame - Dropped the seat (v5.0 instead of v4.5) */}
  <path 
    stroke="black" 
    strokeWidth="1.6" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    d="M6.5 4.5v5h4l1.5 2" 
  />

  {/* The Arm - Lowered to match the new sitting height */}
  <path 
    stroke="black" 
    strokeWidth="1.4" 
    strokeLinecap="round" 
    d="M6.5 7.2h3.3" 
  />
</svg>
 
  );
};

export default SGBusIcon;