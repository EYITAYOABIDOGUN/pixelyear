import type { ReactNode } from 'react';
import type { IconName } from '../../types/icons';

const paths: Record<IconName, ReactNode> = {
  star: <path d="M12 3.2l2.6 5.6 6 .8-4.4 4.3 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.6l6-.8z" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.6 14.2c.8 1.3 2 2 3.4 2s2.6-.7 3.4-2" />
      <path d="M9.3 9.6h.01M14.7 9.6h.01" strokeWidth={2.6} />
    </>
  ),
  bolt: <path d="M13.4 2.8 5 13.6h5.6L9.8 21l8.4-10.8h-5.6z" />,
  moon: <path d="M20.2 14.4A8.6 8.6 0 1 1 9.6 3.8a6.9 6.9 0 0 0 10.6 10.6z" />,
  footsteps: (
    <>
      <path d="M8.6 3.5c1.7 0 2.6 1.4 2.6 3.3 0 1.3-.5 2.1-.5 3.1 0 .9.6 1.5.6 2.3 0 1.3-1.2 2.2-2.7 2.2S6 13.5 6 12.2c0-.8.6-1.4.6-2.3 0-1-.5-1.8-.5-3.1 0-1.9.8-3.3 2.5-3.3Z" />
      <path d="M15.4 11.1c1.5 0 2.3 1.3 2.3 3 0 1.2-.4 1.9-.4 2.8 0 .8.5 1.3.5 2 0 1.2-1 2-2.4 2s-2.4-.8-2.4-2c0-.7.5-1.2.5-2 0-.9-.4-1.6-.4-2.8 0-1.7.8-3 2.3-3Z" />
    </>
  ),
  dumbbell: <path d="M4 9.5v5M7 7.5v9M17 7.5v9M20 9.5v5M7 12h10" />,
  cloudSun: (
    <>
      <circle cx="16.5" cy="7" r="2.2" />
      <path d="M16.5 2.6v1.1M20.9 7h1.1M19.6 3.9l.8-.8" />
      <path d="M6.8 18.4h9.4a3.4 3.4 0 0 0 .3-6.8 4.8 4.8 0 0 0-9.2 1.2 2.9 2.9 0 0 0-.5 5.6Z" />
    </>
  ),
  cloud: <path d="M7 18.2h9.6a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.3A3 3 0 0 0 7 18.2Z" />,
  droplet: <path d="M12 3.2c3.1 3.3 6 6.8 6 10a6 6 0 0 1-12 0c0-3.2 2.9-6.7 6-10Z" />,
  heartPulse: (
    <>
      <path d="M12 20.2S4.8 15.6 4.8 10.7A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.2 3.3c0 4.9-7.2 9.5-7.2 9.5Z" />
      <path d="M7.4 12h2.4l1.1-1.9 1.7 3.9 1.2-2h2.8" />
    </>
  ),
  calendarHeart: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="M12 17.6s-2.4-1.5-2.4-3a1.4 1.4 0 0 1 2.4-1 1.4 1.4 0 0 1 2.4 1c0 1.5-2.4 3-2.4 3Z" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M14.6 9.4c-.5-.8-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 1.9 0 2.7 5.2 1.2 5.2 3.9 0 1.1-1.1 1.9-2.6 1.9-1.2 0-2.2-.5-2.7-1.3M12 6.6v10.8" />
    </>
  ),
  leaf: (
    <>
      <path d="M4.2 20c0-8.6 5-14.6 16-15.1.5 10.6-5 15.6-13 15.6" />
      <path d="M4.6 19.6C7 15 10.1 12.4 15.2 10.4" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" />
      <path d="M18.6 16.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" />
    </>
  ),
  book: (
    <>
      <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v20H7.5A2.5 2.5 0 0 1 5 19.5z" />
      <path d="M5 17.5h14M9 6.5h6M9 10h4" />
    </>
  ),
  music: (
    <>
      <path d="M9 18.5V6l10-2v12.5" />
      <circle cx="6.5" cy="18.5" r="2.5" />
      <circle cx="16.5" cy="16.5" r="2.5" />
    </>
  ),
  coffee: (
    <>
      <path d="M4.5 8.5h11v6a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4z" />
      <path d="M15.5 10h1.8a2.7 2.7 0 0 1 0 5.4h-1.8M7 3.5v2M10.5 3.5v2M14 3.5v2M4 21h12" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.8" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  home: <path d="M4 10.8 12 4l8 6.8V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  list: (
    <>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <circle cx="4.6" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.6" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.6" cy="17.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  chart: (
    <>
      <path d="M4 4v16h16" />
      <rect x="7.5" y="12" width="3" height="5" rx="1" />
      <rect x="12.5" y="8" width="3" height="9" rx="1" />
      <rect x="17.5" y="14" width="3" height="3" rx="1" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h8M16 7h4M4 17h4M12 17h8" />
      <circle cx="14" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  chevronLeft: <path d="M14.5 5l-7 7 7 7" />,
  chevronRight: <path d="M9.5 5l7 7-7 7" />,
  check: <path d="M4.5 12.5l5 5 10-11" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="M7.5 13h2M12 13h2M16.5 13h.01M7.5 17h2M12 17h2" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  undo: (
    <>
      <path d="M8.5 5.5 4.5 9.5l4 4" />
      <path d="M4.5 9.5h9.2a5.3 5.3 0 0 1 0 10.6H9" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l.7-3.7L15.9 5.1a2.6 2.6 0 0 1 3.7 3.7L8.4 20H4z" />
      <path d="M13.7 7.3l3 3" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M4.5 17l4.5-4 3.5 3 2.5-2.2 4.5 3.7" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="3" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
      <circle cx="12" cy="15.2" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </>
  ),
  tag: (
    <>
      <path d="M4 4h7l9 9-7 7-9-9z" />
      <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  download: <path d="M12 3.5v11M8 11l4 4 4-4M5 20.5h14" />,
  upload: <path d="M12 16.5v-11M8 9l4-4 4 4M5 20.5h14" />,
  dots: (
    <>
      <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.8 4.5v4.2h-4.2" />
    </>
  ),
  archive: (
    <>
      <rect x="3.5" y="4.5" width="17" height="4.5" rx="1.5" />
      <path d="M5.2 9v9.2A1.8 1.8 0 0 0 7 20h10a1.8 1.8 0 0 0 1.8-1.8V9" />
      <path d="M9.5 13h5" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6" />
    </>
  ),
  fingerprint: (
    <>
      <path d="M5.2 9.2A8 8 0 0 1 12 4a8 8 0 0 1 6.8 5.2" />
      <path d="M7.5 12a4.5 4.5 0 0 1 9 0c0 3.5-1 6.1-2 8" />
      <path d="M10.2 12a1.8 1.8 0 0 1 3.6 0c0 3.2-.7 5.7-1.6 8" />
      <path d="M5 13.2c0 2.7.5 5 1.4 6.8M12 15.8c0 2.1-.2 3.6-.5 4.2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.2l7 2.6v5.4c0 4.3-2.8 7.7-7 9.6-4.2-1.9-7-5.3-7-9.6V5.8z" />
      <path d="M9 12.2l2 2 4-4.2" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5h3l1.4-2h7.2l1.4 2h3A1.5 1.5 0 0 1 21.5 10v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z" />
      <circle cx="12" cy="13.8" r="3.2" />
    </>
  ),
  filter: <path d="M3.5 5.5h17l-6.5 7.2v5.6l-4 2.2v-7.8z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5c-4.7 0-8.5 3.7-8.5 8.2 0 4.1 3.1 6.8 6.6 6.8h1.3a1.7 1.7 0 0 0 0-3.4h-.6a1.5 1.5 0 0 1 0-3h3.7A5.5 5.5 0 0 0 20.5 6.6C19 4.6 16.1 3.5 12 3.5z" />
      <circle cx="8" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.8" cy="9.4" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="6" rx="7.5" ry="3" />
      <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
    </>
  ),
  smartphone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  minus: <path d="M5 12h14" />,
  heart: <path d="M12 20.2S4.8 15.6 4.8 10.7A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.2 3.3c0 4.9-7.2 9.5-7.2 9.5Z" />,
  eye: (
    <>
      <path d="M2.8 12S6.1 5.8 12 5.8 21.2 12 21.2 12 17.9 18.2 12 18.2 2.8 12 2.8 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  warning: (
    <>
      <path d="M12 4 2.8 20h18.4z" />
      <path d="M12 9.5v4.5" />
      <circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  chevronDown: <path d="M5 9l7 7 7-7" />,
};

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function Icon({ name, size = 20, strokeWidth = 1.8, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
