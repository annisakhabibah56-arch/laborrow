'use client';

import type { ComponentProps } from 'react';
import { SchoolMap } from './map';

export type ScaledMapProps = ComponentProps<typeof SchoolMap> & {
  className?: string;
};

export function ScaledMap({ className = '', ...props }: ScaledMapProps) {
  return (
    <div
      className={className}
      style={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      <SchoolMap {...props} />
    </div>
  );
}

export default ScaledMap;