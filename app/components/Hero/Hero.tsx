'use client';

import React, { useRef, useCallback, useEffect, useState } from 'react';

const Hero = () => {
  const contentRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Detect mobile on mount
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!contentRef.current || isMobile) return;

    // Cancel previous animation frame if it exists
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    // Use requestAnimationFrame for smooth 60fps updates
    rafRef.current = requestAnimationFrame(() => {
      if (!contentRef.current) return;

      const rect = contentRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Calculate rotation (max 10 degrees)
      const rotateX = ((y - centerY) / centerY) * -10;
      const rotateY = ((x - centerX) / centerX) * 10;

      // Use transform3d for GPU acceleration
      contentRef.current.style.transform = `translate3d(0, 0, 0) perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`;
    });
  }, [isMobile]);

  const handleMouseLeave = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    
    if (!contentRef.current || isMobile) return;
    contentRef.current.style.transform = 'translate3d(0, 0, 0) perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
  }, [isMobile]);

  return (
    <div 
      className="hero min-h-screen" 
      style={{ 
        backgroundImage: isMobile 
          ? "url(/img/IntroPicMobile.png)" 
          : "url(/img/IntroPicV2.png)",
        backgroundPosition: 'center center',
        backgroundSize: 'cover',
      }}
    >
      <div className="hero-content text-center px-4">
        <div
          ref={contentRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            transformStyle: 'preserve-3d',
            transition: 'transform 0.15s ease-out',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div className="max-w-md w-full">
            {/* Title with depth - responsive sizing, stacked on mobile */}
            <h1 
              className="mb-3 sm:mb-5 text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-serif text-black"
              style={{
                transform: isMobile ? 'translate3d(0, 0, 0)' : 'translate3d(0, 0, 60px)',
                textShadow: '0 10px 20px rgba(0,0,0,0.1)',
              }}
            >
              <span className="block sm:inline">Hann </span>
              <span className="block sm:inline">Liew</span>
            </h1>
            
            {/* Subtitle with depth - responsive sizing */}
            <p 
              className="mb-4 sm:mb-5 text-sm sm:text-base font-sans font-light text-black px-4 sm:px-0"
              style={{
                transform: isMobile ? 'translate3d(0, 0, 0)' : 'translate3d(0, 0, 40px)',
                textShadow: '0 5px 10px rgba(0,0,0,0.08)',
              }}
            >
              Always Making and Learning | Student
            </p>
            
            {/* Button with depth and custom hover - responsive sizing */}
            <div
              style={{
                transform: isMobile ? 'translate3d(0, 0, 0)' : 'translate3d(0, 0, 80px)',
              }}
            >
              <button 
                className="btn btn-sm sm:btn-md md:btn-md lg:btn-lg rounded-full font-sans btn-outline text-black border-black hover:bg-primary hover:text-primary-content hover:border-primary active:bg-primary active:text-primary-content active:border-primary active:scale-95 transition-all duration-300 hover:shadow-lg"
              >
                <a href="/portfolio">Learn More</a>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;