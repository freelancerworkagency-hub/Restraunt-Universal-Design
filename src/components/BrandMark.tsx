interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Minimalist geometric plate-and-horizon emblem.
 * Designed to stand cleanly on its own without any hardcoded restaurant name.
 */
export function BrandMark({ className = 'w-8 h-8', inverted = false }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r="15.5"
        stroke={inverted ? '#FFFFFF' : 'var(--accent)'}
        strokeWidth="1.75"
      />
      <path
        d="M10.5 21.5H25.5"
        stroke={inverted ? '#FFFFFF' : 'var(--accent)'}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12.5 21.5C12.5 18.1863 14.9624 15.5 18 15.5C21.0376 15.5 23.5 18.1863 23.5 21.5"
        stroke={inverted ? '#FFFFFF' : 'var(--accent)'}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle
        cx="18"
        cy="12.2"
        r="1.4"
        fill={inverted ? '#FFFFFF' : 'var(--accent)'}
      />
    </svg>
  );
}
