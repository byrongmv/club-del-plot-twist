// lucide-react ya no incluye iconos de marca (Instagram/Facebook) — se
// dibujan a mano en el mismo estilo (stroke, viewBox 24) para no sumar
// una dependencia nueva por dos glifos.
const commonProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function InstagramIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} className={className} {...commonProps}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function FacebookIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} className={className} {...commonProps}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}
