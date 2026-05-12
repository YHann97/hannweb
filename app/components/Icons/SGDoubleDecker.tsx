// components/icons/SGBusIcon.tsx
import React from 'react';

const SGBusIcon = ({ className = "w-12 h-12" }) => {
  return (
   <svg 
  xmlns="http://www.w3.org/2000/svg" 
  width="24" 
  height="24" 
  fill="currentColor" 
  className="bi bi-bus-front-sg-final text-black" 
  viewBox="0 0 16 16"
>
  {/* Main Body Path */}
  <path d="M4.5 1a1 1 0 0 0-1 1v4.5H3a.5.5 0 0 0-.5.5v1.5a.5.5 0 0 0 .5.5h.5V12a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5V8h.5a.5.5 0 0 0 .5-.5V6a.5.5 0 0 0-.5-.5H12.5V2a1 1 0 0 0-1-1h-7zM4.5 2h7v4h-7V2zm0 5h7v3.5h-7V7z" />

  {/* Headlights - Punched out for high contrast */}
  <circle cx="5" cy="11.5" r="0.6" fill="white" />
  <circle cx="11" cy="11.5" r="0.6" fill="white" />

  {/* Bumper / License Plate Bar - Breaks up the bottom black mass */}
  <rect x="6.5" y="11.2" width="3" height="0.8" rx="0.2" fill="white" />

  {/* Refined Wheels */}
  <rect x="4.8" y="14" width="1.4" height="1" rx="0.2" fill="currentColor" />
  <rect x="9.8" y="14" width="1.4" height="1" rx="0.2" fill="currentColor" />
</svg>
  );
};

export default SGBusIcon;