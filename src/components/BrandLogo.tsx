import { withBasePath } from '../utils/paths';

interface BrandLogoProps {
  size?: 'sm' | 'hero';
}

const LOGO_SRC = withBasePath('assets/aistudio/BUILDPLAN_Neon_Orbit_Logo_0ee78b82.png');

export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  if (size === 'hero') {
    return (
      <div className="bm-welcome-logo-float bp-logo-hero aspect-[16/9] w-full max-w-[340px] rounded-2xl">
        <img
          src={LOGO_SRC}
          alt="BUILDPLAN — Plan Today. Build Tomorrow."
          className="bp-logo-hero-img"
        />
      </div>
    );
  }

  return (
    <span className="bp-logo-frame inline-flex h-9 w-[52px] shrink-0 rounded-xl">
      <img
        src={LOGO_SRC}
        alt=""
        aria-hidden="true"
        className="bp-logo-img"
      />
    </span>
  );
}
