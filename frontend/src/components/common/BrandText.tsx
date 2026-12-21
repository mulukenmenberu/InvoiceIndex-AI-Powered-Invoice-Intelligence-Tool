import React from 'react';

export type BrandTextSize = 'large' | 'medium' | 'small' | 'xsmall';

interface BrandTextProps {
  size?: BrandTextSize;
  className?: string;
}

const heights: Record<BrandTextSize, number> = {
  large: 64,
  medium: 36,
  small: 38,
  xsmall: 22,
};

export const BrandText: React.FC<BrandTextProps> = ({
  size = 'medium',
  className = '',
}) => (
  <img
    src="/main-text.png"
    alt="InvoiceIndex"
    width={Math.round(heights[size] * 3)}
    height={heights[size]}
    className={`block shrink-0 object-contain ${className}`}
    style={{ height: heights[size], width: 'auto' }}
    draggable={false}
  />
);
