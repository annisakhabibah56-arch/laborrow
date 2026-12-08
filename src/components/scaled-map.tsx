'use client';
import { useEffect, useRef, useState } from 'react';
import { SchoolMap, type MapLoanTrack, type MapScheduleTrack } from './map';
import type { Lab } from '@/lib/map-data';

type ScaledSchoolMapProps = {
  labs: Lab[];
  image?: string;
  selected?: string;
  counts?: Record<string, { items: number; available: number; borrowed: number; unavailable: number }>;
  loanTracks?: MapLoanTrack[];
  scheduleTracks?: MapScheduleTrack[];
  nativeWidth?: number;
  maxHeight?: number;
};

export function ScaledSchoolMap({
  labs,
  image,
  selected,
  counts = {},
  loanTracks = [],
  scheduleTracks = [],
  nativeWidth = 1480,
  maxHeight = 560,
}: ScaledSchoolMapProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [scale, setScale] = useState(0.5);
  const [boxHeight, setBoxHeight] = useState(520);

  useEffect(() => {
    const updateScale = () => {
      if (!outerRef.current) return;
      const availableWidth = outerRef.current.clientWidth;
      if (!availableWidth) return;

      const mobile = window.innerWidth <= 860;
      setIsMobile(mobile);

      if (mobile || !innerRef.current) return;

      const naturalHeight = innerRef.current.scrollHeight || 960;
      const scaleByWidth = availableWidth / nativeWidth;
      const scaleByHeight = maxHeight / naturalHeight;
      const nextScale = Math.min(scaleByWidth, scaleByHeight);
      setScale(nextScale);
      setBoxHeight(Math.min(maxHeight, Math.ceil(naturalHeight * nextScale)));
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (outerRef.current) ro.observe(outerRef.current);
    if (innerRef.current) ro.observe(innerRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [nativeWidth, maxHeight]);

  if (isMobile) {
    return (
      <div ref={outerRef} style={{ width: '100%' }}>
        <SchoolMap
          labs={labs}
          image={image}
          selected={selected}
          edit={false}
          counts={counts}
          loanTracks={loanTracks}
          scheduleTracks={scheduleTracks}
        />
      </div>
    );
  }

  return (
    <div
      ref={outerRef}
      style={{
        width: '100%',
        height: `${boxHeight}px`,
        overflow: 'hidden',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        background: '#111317',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'stretch',
      }}
    >
      <div
        style={{
          width: `${Math.ceil(nativeWidth * scale)}px`,
          height: `${boxHeight}px`,
          position: 'relative',
          flexShrink: 0,
        }}
      >
        <div
          ref={innerRef}
          className="scaled-school-map-inner"
          style={{
            width: `${nativeWidth}px`,
            minWidth: `${nativeWidth}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        >
          <style>{`
            .scaled-school-map-inner > * {
              align-items: stretch !important;
            }
            .scaled-school-map-inner > * > *:first-child {
              display: flex !important;
              flex-direction: column !important;
              background-color: #111317 !important;
              overflow: hidden !important;
            }
            .scaled-school-map-inner > * > *:first-child > *:nth-child(2) {
              flex: 1 1 auto !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              background-color: #111317 !important;
              padding: 16px !important;
            }
          `}</style>
          <SchoolMap
            labs={labs}
            image={image}
            selected={selected}
            edit={false}
            counts={counts}
            loanTracks={loanTracks}
            scheduleTracks={scheduleTracks}
          />
        </div>
      </div>
    </div>
  );
}

export default ScaledSchoolMap;