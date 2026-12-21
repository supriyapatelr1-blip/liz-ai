import React from 'react';

interface LizLogoMarkProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

/**
 * Custom geometric LIZ AI emblem: a faceted luminous prism star
 * suspended inside an open orbital ring with purple-to-blue gradients.
 */
export const LizLogoMark: React.FC<LizLogoMarkProps> = ({
  size = 36,
  animated = false,
  className = '',
}) => {
  const uniqueId = React.useId().replace(/:/g, '');
  const gradMain = `liz-grad-main-${uniqueId}`;
  const gradCore = `liz-grad-core-${uniqueId}`;
  const gradHalo = `liz-grad-halo-${uniqueId}`;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {animated && (
        <span
          className="animate-liz-orb pointer-events-none absolute inset-[-22%] rounded-full blur-xl"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.48) 0%, rgba(59,130,246,0.28) 52%, transparent 74%)',
          }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 overflow-visible"
      >
        <defs>
          <linearGradient id={gradMain} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C4B5FD" />
            <stop offset="46%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id={gradCore} x1="18" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="48%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#60A5FA" />
          </linearGradient>
          <radialGradient id={gradHalo} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#3B82F6" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#06070D" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft inner ambient sphere */}
        <circle cx="32" cy="32" r="28" fill={`url(#${gradHalo})`} />

        {/* Rounded dark obsidian tile */}
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="16"
          fill="#0C1020"
          fillOpacity="0.92"
          stroke={`url(#${gradMain})`}
          strokeWidth="1.6"
        />

        {/* Delicate outer orbital arc */}
        <g className={animated ? 'animate-liz-spin-slow origin-[32px_32px]' : ''}>
          <path
            d="M32 11.5C43.32 11.5 52.5 20.68 52.5 32C52.5 36.26 51.2 40.22 48.97 43.5"
            stroke={`url(#${gradMain})`}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          <path
            d="M32 52.5C20.68 52.5 11.5 43.32 11.5 32C11.5 27.6 12.89 23.52 15.26 20.18"
            stroke="#60A5FA"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
        </g>

        {/* Stylized faceted neural prism / LIZ spark */}
        <path
          d="M32 15L36.8 27.2L49 32L36.8 36.8L32 49L27.2 36.8L15 32L27.2 27.2L32 15Z"
          fill={`url(#${gradCore})`}
        />

        {/* Subtle inner diamond facet for crisp dimensional depth */}
        <path
          d="M32 23.5L35.2 28.8L40.5 32L35.2 35.2L32 40.5L28.8 35.2L23.5 32L28.8 28.8L32 23.5Z"
          fill="#0B0F1F"
          fillOpacity="0.42"
        />
        <circle cx="32" cy="32" r="2.6" fill="#EEF2FF" />
      </svg>
    </div>
  );
};

interface LizWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export const LizLogo: React.FC<LizWordmarkProps> = ({ size = 'md', animated = false }) => {
  const iconSize = size === 'lg' ? 42 : size === 'sm' ? 28 : 34;
  const textClass =
    size === 'lg'
      ? 'text-[1.55rem] tracking-[0.06em]'
      : size === 'sm'
      ? 'text-[0.98rem] tracking-[0.08em]'
      : 'text-[1.15rem] tracking-[0.07em]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <LizLogoMark size={iconSize} animated={animated} />
      <span className={`font-display font-semibold text-[#F4F6FF] ${textClass}`}>
        LIZ <span className="liz-text-gradient font-bold">AI</span>
      </span>
    </div>
  );
};
