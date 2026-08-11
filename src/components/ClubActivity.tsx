import { MOCK_ACTIVITY } from "@/lib/mockActivity";

export default function ClubActivity() {
  return (
    <div className="flex h-full flex-col rounded-card border border-line bg-surface p-6">
      <h2 className="font-display text-xl text-cream">Actividad del club</h2>

      <ul className="mt-4 flex flex-1 flex-col gap-4">
        {MOCK_ACTIVITY.map((item) => (
          <li key={item.workTitle} className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface font-display text-sm text-cream">
              {item.name.charAt(0)}
            </div>
            <div className="text-xs leading-snug">
              <p className="text-sand">{item.line1}</p>
              <p className="text-cream">{item.workTitle}</p>
              <p className="text-sand/60">{item.time}</p>
            </div>
          </li>
        ))}
      </ul>

      <button className="mt-4 w-full rounded-soft border border-line px-4 py-2 text-sm text-cream transition-colors duration-300 hover:border-gold/40">
        Ver toda la actividad →
      </button>
    </div>
  );
}
