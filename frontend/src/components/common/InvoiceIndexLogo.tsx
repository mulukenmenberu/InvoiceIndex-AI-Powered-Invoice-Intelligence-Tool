import React from 'react';

interface InvoiceIndexLogoProps {
  className?: string;
  size?: number;
}

export const InvoiceIndexLogo: React.FC<InvoiceIndexLogoProps> = ({ 
  className = "w-8 h-8", 
  size = 32 
}) => {
  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 36 36" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm hover:scale-105 transition-transform duration-200"
      >
        <defs>
          {/* Flat electric-blue brand badge */}
          <linearGradient id="ii_badge_grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#155EEF" />
            <stop offset="1" stopColor="#155EEF" />
          </linearGradient>

          {/* Front sheet surface with soft glass-like sheen */}
          <linearGradient id="ii_sheet_grad" x1="8" y1="7" x2="26" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="1" stopColor="#F1F5F9" stopOpacity="0.9" />
          </linearGradient>

          {/* Precision lens accent */}
          <linearGradient id="ii_lens_rim" x1="17" y1="16" x2="31" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#155EEF" />
            <stop offset="1" stopColor="#155EEF" />
          </linearGradient>

          {/* Soft ambient shadow for depth */}
          <filter id="ii_glow" x="-2" y="-2" width="40" height="40" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#155EEF" floodOpacity="0.3" />
          </filter>
        </defs>

        {/* Outer squircle base in the InvoiceIndex blue identity */}
        <rect 
          x="1.5" 
          y="1.5" 
          width="33" 
          height="33" 
          rx="9.5" 
          fill="url(#ii_badge_grad)" 
          filter="url(#ii_glow)" 
        />
        
        {/* Subtle interior highlight border */}
        <rect 
          x="2" 
          y="2" 
          width="32" 
          height="32" 
          rx="9" 
          stroke="#FFFFFF" 
          strokeOpacity="0.35" 
          strokeWidth="1" 
        />

        {/* Layer 1: Back document sheet (angled) */}
        <rect 
          x="8.5" 
          y="7" 
          width="15" 
          height="18" 
          rx="3" 
          fill="#FFFFFF" 
          fillOpacity="0.4" 
          transform="rotate(-8 8.5 7)" 
        />

        {/* Layer 2: Main invoice document card */}
        <rect 
          x="9.5" 
          y="7.5" 
          width="16" 
          height="20" 
          rx="3" 
          fill="url(#ii_sheet_grad)" 
          stroke="#E0E7FF"
          strokeWidth="0.75"
        />

        {/* Document header banner & text lines */}
        <rect x="12.5" y="11" width="10" height="2" rx="1" fill="#155EEF" />
        <rect x="12.5" y="14.5" width="7" height="1.5" rx="0.75" fill="#2563EB" fillOpacity="0.7" />
        <rect x="12.5" y="17.5" width="8.5" height="1.5" rx="0.75" fill="#94A3B8" fillOpacity="0.6" />
        <rect x="12.5" y="20.5" width="5" height="1.5" rx="0.75" fill="#155EEF" />

        {/* Layer 3: Precision Search / Index Lens */}
        <g className="filter drop-shadow-sm">
          <circle 
            cx="24" 
            cy="23" 
            r="5.5" 
            fill="#FFFFFF" 
            stroke="url(#ii_lens_rim)" 
            strokeWidth="2.2" 
          />
          <path 
            d="M28 27L31 30" 
            stroke="url(#ii_lens_rim)" 
            strokeWidth="2.2" 
            strokeLinecap="round" 
          />
          {/* Central AI focal spark */}
          <circle cx="24" cy="23" r="1.5" fill="#155EEF" />
        </g>
      </svg>
    </div>
  );
};
