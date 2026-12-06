import type { RankTier } from '../types';

interface RankCrestProps {
  tier: RankTier;
  size?: number;
  className?: string;
}

export function RankCrest({ tier, size = 32, className = '' }: RankCrestProps) {
  const { index, accentHex, secondaryHex, name } = tier;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${name} crest`}
      className={className}
    >
      <defs>
        <linearGradient id={`crest-grad-${index}`} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={accentHex} />
          <stop offset="100%" stopColor={secondaryHex} />
        </linearGradient>
      </defs>

      {/* Outer geometric shield / octagon frame */}
      {index <= 1 && (
        <path
          d="M24 4L40 11V24C40 33.5 32.8 40.7 24 44C15.2 40.7 8 33.5 8 24V11L24 4Z"
          fill="#111622"
          stroke={`url(#crest-grad-${index})`}
          strokeWidth="2.5"
        />
      )}

      {index >= 2 && index <= 4 && (
        <path
          d="M24 3L42 12L39 29L24 45L9 29L6 12L24 3Z"
          fill="#111622"
          stroke={`url(#crest-grad-${index})`}
          strokeWidth="2.5"
        />
      )}

      {index >= 5 && (
        <path
          d="M24 2L38 8L44 21L38 35L24 46L10 35L4 21L10 8L24 2Z"
          fill="#111622"
          stroke={`url(#crest-grad-${index})`}
          strokeWidth="2.5"
        />
      )}

      {/* Inner tier emblem */}
      {index === 0 && (
        // Bronze Spark: crisp inner spark diamond
        <path
          d="M24 14L27.5 21.5L35 24L27.5 26.5L24 34L20.5 26.5L13 24L20.5 21.5L24 14Z"
          fill={`url(#crest-grad-${index})`}
        />
      )}

      {index === 1 && (
        // Silver Strider: double upward chevrons
        <g stroke={`url(#crest-grad-${index})`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 28L24 20L32 28" />
          <path d="M18 20L24 14L30 20" />
        </g>
      )}

      {index === 2 && (
        // Gold Pathfinder: compass star
        <path
          d="M24 11L27 21L37 24L27 27L24 37L21 27L11 24L21 21L24 11Z"
          fill={`url(#crest-grad-${index})`}
        />
      )}

      {index === 3 && (
        // Emerald Vanguard: shield core + upward lance
        <g>
          <path
            d="M24 11L33 17V27L24 36L15 27V17L24 11Z"
            fill={secondaryHex}
            fillOpacity="0.45"
            stroke={accentHex}
            strokeWidth="2"
          />
          <path d="M24 16V30M19 21L24 16L29 21" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {index === 4 && (
        // Diamond Catalyst: faceted prism
        <g>
          <polygon
            points="24,10 35,22 24,37 13,22"
            fill={secondaryHex}
            fillOpacity="0.45"
            stroke={accentHex}
            strokeWidth="2.2"
          />
          <path d="M13 22H35M24 10V37" stroke={accentHex} strokeWidth="1.5" strokeOpacity="0.7" />
        </g>
      )}

      {index === 5 && (
        // Obsidian Master: crown-triangle + inner star
        <g>
          <path
            d="M14 31L18 17L24 23L30 17L34 31H14Z"
            fill={secondaryHex}
            fillOpacity="0.55"
            stroke={accentHex}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="14" r="2.2" fill={accentHex} />
        </g>
      )}

      {index === 6 && (
        // Celestial Legend: radiant solar-star crest
        <g>
          <circle cx="24" cy="24" r="10" stroke={accentHex} strokeWidth="1.8" strokeOpacity="0.6" />
          <path
            d="M24 9L27 20L38 24L27 28L24 39L21 28L10 24L21 20L24 9Z"
            fill={`url(#crest-grad-${index})`}
          />
        </g>
      )}
    </svg>
  );
}
