'use client';
import { useEffect, useRef, useState } from 'react';
import { SchoolMap, type MapLoanTrack, type MapScheduleTrack } from './map';

type ScaledSchoolMapProps = {
  labs: any[];
  image?: string;
  selected?: string;
  counts: Record<string, { items: number; available: number; borrowed: number; unavailable: number }>;
  loanTracks: MapLoanTrack[];
  scheduleTracks: MapScheduleTrack[];
  nativeWidth?: number;
  maxHeight?: number;
};

export function ScaledSchoolMap({
  labs,
  image,
  selected,
  counts,
  loanTracks,
  scheduleTracks,
  nativeWidth = 1480,
  maxHeight = 520,
}: ScaledSchoolMapProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.45);
  const [boxHeight, setBoxHeight] = useState(520);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const updateScale = () => {
      const mobile = window.innerWidth <= 960;
      setIsMobile(mobile);
      if (mobile || !outerRef.current || !innerRef.current) return;
      const availableWidth = outerRef.current.clientWidth;
      if (!availableWidth) return;
      const naturalHeight = innerRef.current.scrollHeight || 1050;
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

  // Di HP tampilkan langsung SchoolMap responsif penuh tanpa pengecilan skala paksa
  if (isMobile) {
    return (
      <SchoolMap
        labs={labs}
        image={image}
        selected={selected}
        edit={false}
        counts={counts}
        loanTracks={loanTracks}
        scheduleTracks={scheduleTracks}
      />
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
        border: '1px solid #27272a',
        background: '#090d16',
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
              background-color: #090d16 !important;
              overflow: hidden !important;
            }
            .scaled-school-map-inner > * > *:first-child > *:nth-child(2) {
              flex: 1 1 auto !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              background-color: #090d16 !important;
              padding: 16px !important;
            }
            .scaled-school-map-inner > * > *:first-child > *:nth-child(2) > * {
              transform: scale(1.28) !important;
              transform-origin: center center !important;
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