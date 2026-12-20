interface MoneyWiseLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function MoneyWiseLogo({
  size = 30,
  showWordmark = true,
  className = '',
}: MoneyWiseLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="mw-bg-grad" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#162238" />
            <stop offset="100%" stopColor="#070c16" />
          </linearGradient>
          <linearGradient id="mw-gold-grad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fbe391" />
            <stop offset="52%" stopColor="#d4af37" />
            <stop offset="100%" stopColor="#8d6b13" />
          </linearGradient>
          <linearGradient id="mw-emerald-grad" x1="10" y1="28" x2="31" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="55%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#6ee7b7" />
          </linearGradient>
        </defs>

        {/* Chamfered Obsidian Octagon Shield */}
        <path
          d="M12.5 3.5H27.5L36.5 12.5V27.5L27.5 36.5H12.5L3.5 27.5V12.5L12.5 3.5Z"
          fill="url(#mw-bg-grad)"
          stroke="url(#mw-gold-grad)"
          strokeWidth="1.9"
        />

        {/* Subtle Inner Vault Ring */}
        <circle
          cx="20"
          cy="20"
          r="11.5"
          stroke="rgba(228,190,82,0.28)"
          strokeWidth="1"
          strokeDasharray="3 2.5"
        />

        {/* Abstract Faceted M + Upward Growth Arrow */}
        <path
          d="M11.5 26.5V15.5L16.8 21.6L21.5 16L24.8 19.6L29.2 13.8"
          stroke="url(#mw-emerald-grad)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25 13.5H29.6V18"
          stroke="#6ee7b7"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Champagne Gold Corner Prism Dot */}
        <polygon points="20,7.2 22,9.2 20,11.2 18,9.2" fill="#fbe391" />
      </svg>

      {showWordmark && (
        <span className="font-display text-[1.18rem] font-bold tracking-tight text-white">
          Money<span className="bg-gradient-to-r from-[#fbe391] via-[#d4af37] to-[#34d399] bg-clip-text text-transparent">Wise</span>
        </span>
      )}
    </span>
  );
}
