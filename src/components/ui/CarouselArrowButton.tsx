import { ChevronLeft, ChevronRight } from "lucide-react";

export default function CarouselArrowButton({
  direction,
  label,
  onClick,
  className = "",
}: {
  direction: "left" | "right";
  label: string;
  onClick: () => void;
  className?: string;
}) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-cream transition-colors duration-300 hover:border-gold/40 ${className}`}
    >
      <Icon size={20} />
    </button>
  );
}
