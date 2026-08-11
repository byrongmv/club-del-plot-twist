// Línea fina en `line` que se desvanece hacia los extremos, con un ✦
// dorado centrado encima. El fondo del ✦ tiene que coincidir con el de la
// sección donde vive el divisor (bg-ink por defecto, o el que se pase) —
// si no, se ve un recuadro alrededor de la estrella.
export default function SectionDivider({
  badgeClassName = "bg-ink",
}: {
  badgeClassName?: string;
}) {
  return (
    <div
      className="relative my-14 h-px bg-gradient-to-r from-transparent via-line to-transparent"
      aria-hidden
    >
      <span
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 text-base text-gold ${badgeClassName}`}
      >
        ✦
      </span>
    </div>
  );
}
