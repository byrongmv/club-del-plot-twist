const RTF = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

const UNIT_SECONDS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

// Pensado para Server Components: `now` se evalúa una sola vez en el
// servidor y el resultado (un string ya formateado) es lo que llega al
// cliente — nunca se vuelve a calcular ahí, así que no hay forma de que
// difiera entre el HTML del servidor y la hidratación (§ mismo problema
// que Date.now() en un componente cliente, evitado de raíz).
export function formatRelativeTime(dateIso: string, now: number = Date.now()): string {
  const diffSeconds = Math.floor((now - new Date(dateIso).getTime()) / 1000);

  for (const [unit, secondsInUnit] of UNIT_SECONDS) {
    const value = Math.floor(diffSeconds / secondsInUnit);
    if (value >= 1) {
      const text = RTF.format(-value, unit);
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
  }
  return "Hace un momento";
}
