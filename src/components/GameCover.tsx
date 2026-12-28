import { useState } from 'react';
import { Box } from 'lucide-react';
import { COVER_IMAGES, CoverPreset } from '../types/game';

interface GameCoverProps {
  preset: CoverPreset;
  alt: string;
  className?: string;
}

const BLUEPRINT_GRADIENTS: Record<CoverPreset, string> = {
  skyline: 'from-sky-400 via-blue-500 to-indigo-600',
  lava: 'from-amber-400 via-orange-500 to-red-600',
  sprint: 'from-teal-400 via-cyan-500 to-blue-600',
  castle: 'from-slate-400 via-sky-500 to-blue-700',
  sunset: 'from-orange-300 via-rose-400 to-indigo-500',
  blueprint: 'from-[#1D4ED8] via-[#2563EB] to-[#0EA5E9]',
};

export function GameCover({ preset, alt, className = '' }: GameCoverProps) {
  const [failed, setFailed] = useState(false);
  const src = preset !== 'blueprint' ? COVER_IMAGES[preset] : null;

  if (!src || failed) {
    return (
      <div
        className={`relative w-full h-full bg-gradient-to-br ${BLUEPRINT_GRADIENTS[preset]} flex items-center justify-center overflow-hidden ${className}`}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <Box className="w-10 h-10 text-white/90 relative z-10" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
