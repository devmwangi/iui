export interface IuiLogoProps {
  /** Height in pixels; width scales proportionally (40:32). */
  size?: number;
  className?: string;
}

/**
 * Unboxed geometric IUI monogram mark.
 * Uses `currentColor` for stems/arc and `#0075de` for the signal node.
 */
export function IuiLogo({ size = 22, className }: IuiLogoProps) {
  const width = Math.round((size * 40) / 32);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 32"
      width={width}
      height={size}
      fill="none"
      role="img"
      aria-label="IUI"
      className={className}
    >
      <circle cx="5" cy="5.5" r="2.8" fill="#0075de" />
      <rect x="2.3" y="11" width="5.4" height="17" rx="2.7" fill="currentColor" />
      <path
        d="M14.5 13v7.5a5.5 5.5 0 0 0 11 0V13"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <circle cx="35" cy="5.5" r="2.8" fill="currentColor" />
      <rect x="32.3" y="11" width="5.4" height="17" rx="2.7" fill="currentColor" />
    </svg>
  );
}
