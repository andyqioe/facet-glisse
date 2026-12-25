/** The icons of the examples. Glisse takes any element as an icon. */

export const SUNRISE = <Icon path="M3 19h18M6.500 15a5.500 5.500 0 0 1 11 0M12 3.500v3M4 8.500l2 1.700M20 8.500l-2 1.700" />;
export const SUN = (
  <Icon path="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M5.300 18.700 7 17M17 7l1.700-1.700" />
);
export const MOON = <Icon path="M20 14.500A8.300 8.300 0 1 1 9.500 4a6.700 6.700 0 0 0 10.500 10.500z" />;
export const CRYSTAL = <Icon path="M12 2.500 18 8l-1.500 11L12 21.500 7.500 19 6 8zM6 8l6 3 6-3M12 11v10.500" />;
export const WALL = <Icon path="M4 4.500h16v15H4zM4 15l5-4.500 4.500 4 3-2.500 3.500 3" />;
export const SHARDS = <Icon path="M4 13l6-8 3 5zM9.500 19l5-6 5.500 1.500-2 5zM17 4l3 3-3.500 1.500z" />;
export const TURN_LEFT = <Icon path="M4 9h10a5 5 0 0 1 0 10h-3M8 5 4 9l4 4" />;
export const TURN_RIGHT = <Icon path="M20 9H10a5 5 0 0 0 0 10h3M16 5l4 4-4 4" />;

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
