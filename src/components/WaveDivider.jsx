import React from 'react';

/**
 * WaveDivider Component
 * Seamless organic SVG wave connecting the Dark Hero section to the Cream About section
 * Fills with #F8F4E7 (Cream) with 0 gaps or seams.
 */
export const WaveDivider = ({ className = "" }) => {
  return (
    <div className={`relative w-full overflow-hidden leading-none select-none pointer-events-none -mb-[2px] ${className}`}>
      <svg
        className="relative block w-full h-[70px] sm:h-[110px] md:h-[150px] lg:h-[180px]"
        viewBox="0 0 1440 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <path
          d="M0,64 C180,120 360,30 540,85 C720,140 900,165 1080,115 C1220,75 1350,110 1440,130 L1440,220 L0,220 Z"
          fill="#F8F4E7"
        />
        {/* Subtle decorative secondary wave contour for organic depth */}
        <path
          d="M0,90 C220,135 440,65 660,110 C880,155 1100,130 1320,80 C1380,68 1420,75 1440,85 L1440,220 L0,220 Z"
          fill="#F8F4E7"
          opacity="0.9"
        />
      </svg>
    </div>
  );
};

/**
 * CreamToDarkWaveDivider Component
 * Smooth transition from Cream section (About) into Dark section (Projects)
 */
export const CreamToDarkWaveDivider = ({ className = "" }) => {
  return (
    <div className={`relative w-full overflow-hidden leading-none select-none pointer-events-none -mt-[2px] -mb-[2px] ${className}`}>
      <svg
        className="relative block w-full h-[60px] sm:h-[90px] md:h-[130px] lg:h-[160px]"
        viewBox="0 0 1440 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <path
          d="M0,0 L1440,0 L1440,80 C1280,145 1100,160 920,110 C740,60 520,150 320,120 C180,95 80,45 0,70 Z"
          fill="#F8F4E7"
        />
        <path
          d="M0,70 C80,45 180,95 320,120 C520,150 740,60 920,110 C1100,160 1280,145 1440,80 L1440,200 L0,200 Z"
          fill="#1A100D"
        />
      </svg>
    </div>
  );
};

export default WaveDivider;
