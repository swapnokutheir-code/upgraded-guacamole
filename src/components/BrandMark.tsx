import { useId } from 'react';

interface BrandMarkProps {
  className?: string;
  variant?: 'dark' | 'light' | 'navy';
  compact?: boolean;
}

interface SkMonogramProps {
  className?: string;
  variant?: 'navy' | 'light' | 'champagne';
  glass?: boolean;
}

/**
 * Minimalist geometric SK Luxury Atelier Monogram.
 * Cleanly recognizable at favicon & header scales without decorative clutter.
 */
export function SkMonogramSvg({
  className = 'h-8 w-8',
  variant = 'navy',
  glass = false,
}: SkMonogramProps) {
  const uid = useId().replace(/:/g, '');
  const strokeId = `sk-mono-grad-${uid}`;

  const frameFill =
    variant === 'light'
      ? '#FFFFFF'
      : '#17243A';
  const frameBorder = variant === 'light' ? '#D6C19A' : '#D6C19A';
  const primaryStroke = variant === 'light' ? '#17243A' : '#F7F5F0';
  const secondaryStroke = variant === 'light' ? '#B88940' : '#D6C19A';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={strokeId} x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={primaryStroke} />
          <stop offset="100%" stopColor={secondaryStroke} />
        </linearGradient>
      </defs>

      {!glass && (
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="12"
          fill={frameFill}
          stroke={frameBorder}
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />
      )}

      {/* Minimalist Architectural Inner Border */}
      {!glass && (
        <rect
          x="6"
          y="6"
          width="52"
          height="52"
          rx="9"
          stroke={frameBorder}
          strokeOpacity="0.22"
          strokeWidth="1"
        />
      )}

      {/* Refined Geometric 'S' */}
      <path
        d="M28.5 22.5C28.5 19.6 25.2 18 21.6 18C17.4 18 14.5 20.5 14.5 24.2C14.5 28.2 17.8 30 22.2 31.4C26.7 32.8 29.2 34.6 29.2 38.6C29.2 42.7 25.8 45.6 21 45.6C16.8 45.6 13.8 43.6 13.3 40.4"
        stroke={primaryStroke}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Tailored Architectural 'K' */}
      <path
        d="M35.5 18V45.6M35.5 32.4L49.2 18M40.6 27.1L50.2 45.6"
        stroke={`url(#${strokeId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Backwards-compatible alias for any module importing HangerEmblemSvg */
export function HangerEmblemSvg({ className = 'h-7 w-7', glass = false }: { className?: string; glass?: boolean }) {
  return <SkMonogramSvg className={className} glass={glass} variant="navy" />;
}

export function BrandMark({
  className = 'h-8 w-8',
  variant = 'dark',
  compact = false,
}: BrandMarkProps) {
  const isLightSurface = variant === 'light';
  const primaryTextClass = isLightSurface ? 'text-[#20201E]' : 'text-[#F7F5F0]';
  const subTextClass = isLightSurface ? 'text-[#66615A]' : 'text-[#D6C19A]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <SkMonogramSvg
        className={className}
        variant={isLightSurface ? 'light' : 'navy'}
      />
      <span className="flex flex-col leading-none text-left">
        <span className={`font-display text-sm sm:text-[16px] font-semibold tracking-[0.14em] ${primaryTextClass}`}>
          {compact ? 'SK' : 'SWAPNO KUTHEIR'}
        </span>
        <span className={`mt-0.5 text-[10px] font-medium tracking-[0.06em] ${subTextClass}`}>
          স্বপ্নকুঠির
        </span>
      </span>
    </span>
  );
}
