export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="PixelYear" className="shrink-0">
      <rect width="64" height="64" rx="16" fill="#15161D" />
      <rect x="13" y="13" width="16" height="16" rx="5" fill="#8B84FF" />
      <rect x="33" y="13" width="16" height="16" rx="5" fill="#C9C6FF" />
      <rect x="13" y="33" width="16" height="16" rx="5" fill="#F2B8A2" />
      <rect x="33" y="33" width="16" height="16" rx="5" fill="#7ED9C3" />
      <rect x="35" y="35" width="10" height="10" rx="3" fill="#15161D" opacity="0.25" />
    </svg>
  );
}
