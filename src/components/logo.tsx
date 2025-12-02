import Image from 'next/image';

type LogoVariant = 'mark' | 'horizontal' | 'stacked';
type LogoTheme = 'light' | 'dark' | 'auto';

interface LogoProps {
  /** Logo variant: mark (icon only), horizontal, or stacked */
  variant?: LogoVariant;
  /** Theme: light, dark, or auto (follows system/class) */
  theme?: LogoTheme;
  /** Additional CSS classes */
  className?: string;
  /** Alt text override */
  alt?: string;
  /** Width in pixels (height auto-calculated) */
  width?: number;
}

const LOGO_PATHS: Record<LogoVariant, { light: string; dark: string }> = {
  mark: {
    light: '/brand/logomark.svg',
    dark: '/brand/logomark-dark.svg',
  },
  horizontal: {
    light: '/brand/logo-horizontal.svg',
    dark: '/brand/logo-horizontal-dark.svg',
  },
  stacked: {
    light: '/brand/logo-stacked.svg',
    dark: '/brand/logo-stacked-dark.svg',
  },
};

// Aspect ratios for each variant (width/height)
const ASPECT_RATIOS: Record<LogoVariant, number> = {
  mark: 1, // 120x120
  horizontal: 280 / 64, // ~4.375
  stacked: 120 / 160, // 0.75
};

// Default widths for each variant
const DEFAULT_WIDTHS: Record<LogoVariant, number> = {
  mark: 40,
  horizontal: 180,
  stacked: 80,
};

/**
 * Logotheca Logo Component
 * 
 * Renders the logo as a static image from /public/brand/
 * 
 * @example
 * // Basic usage
 * <Logo />
 * 
 * @example
 * // Mark only, dark theme
 * <Logo variant="mark" theme="dark" width={32} />
 * 
 * @example
 * // Auto theme (uses CSS for light/dark switching)
 * <Logo variant="horizontal" theme="auto" />
 */
export function Logo({
  variant = 'horizontal',
  theme = 'light',
  className = '',
  alt = 'Logotheca',
  width,
}: LogoProps) {
  const finalWidth = width ?? DEFAULT_WIDTHS[variant];
  const height = Math.round(finalWidth / ASPECT_RATIOS[variant]);

  if (theme === 'auto') {
    // Render both versions, use CSS to show/hide based on dark mode
    return (
      <>
        <Image
          src={LOGO_PATHS[variant].light}
          alt={alt}
          width={finalWidth}
          height={height}
          className={`dark:hidden ${className}`}
          priority
        />
        <Image
          src={LOGO_PATHS[variant].dark}
          alt={alt}
          width={finalWidth}
          height={height}
          className={`hidden dark:block ${className}`}
          priority
        />
      </>
    );
  }

  const src = LOGO_PATHS[variant][theme];

  return (
    <Image
      src={src}
      alt={alt}
      width={finalWidth}
      height={height}
      className={className}
      priority
    />
  );
}

/**
 * Logomark-only component for convenience
 */
export function Logomark({
  theme = 'light',
  className = '',
  size = 40,
}: {
  theme?: LogoTheme;
  className?: string;
  size?: number;
}) {
  return <Logo variant="mark" theme={theme} width={size} className={className} />;
}
