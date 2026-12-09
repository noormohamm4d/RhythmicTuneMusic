import { useEffect, useState } from 'react';

interface ArtworkCoverProps {
  src?: string;
  title: string;
  subtitle?: string;
  accentTone?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function ArtworkCover({
  src,
  title,
  accentTone = '#E5953A',
  className = '',
  size = 'md',
}: ArtworkCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const showImage = Boolean(src && src.trim().length > 0 && !imgFailed);
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#181A20] ${className}`}>
        <img
          src={src}
          alt={`${title} cover artwork`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#181A20] flex items-center justify-center ${className}`}
      aria-label={`${title} artwork`}
    >
      <svg
        viewBox="0 0 200 200"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`vinyl-${initials}-${size}`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor={accentTone} stopOpacity="0.42" />
            <stop offset="65%" stopColor="#1D2028" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#111318" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="200" height="200" fill={`url(#vinyl-${initials}-${size})`} />
        <circle cx="100" cy="100" r="76" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
        <circle cx="100" cy="100" r="58" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <circle cx="100" cy="100" r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <circle cx="100" cy="100" r="22" fill={accentTone} fillOpacity="0.24" stroke={accentTone} strokeOpacity="0.6" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="5" fill="#0D0E11" />
      </svg>
      <span
        className={`absolute font-display font-semibold tracking-tight text-[#F4F4F6]/90 select-none ${
          size === 'sm' ? 'text-[10px]' : size === 'xl' ? 'text-3xl' : 'text-sm'
        }`}
      >
        {initials || 'RT'}
      </span>
    </div>
  );
}
