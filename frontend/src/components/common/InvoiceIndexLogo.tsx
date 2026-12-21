import React from 'react';

interface InvoiceIndexLogoProps {
  className?: string;
  size?: number;
}

export const InvoiceIndexLogo: React.FC<InvoiceIndexLogoProps> = ({
  className = 'w-8 h-8',
  size = 32,
}) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
    aria-label="InvoiceIndex"
  >
    <img
      src="/main-logo.png"
      width={size}
      height={size}
      alt="InvoiceIndex"
      className="h-full w-full object-contain"
      draggable={false}
    />
  </span>
);
