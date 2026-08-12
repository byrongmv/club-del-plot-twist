// Cabecera consistente para las páginas de navegación del sidebar: título
// grande en font-display con un ✦ dorado, y una línea descriptiva debajo.
export default function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div>
      <h1 className="font-display text-4xl text-cream">
        {title} <span className="text-gold">✦</span>
      </h1>
      {description && <p className="mt-2 text-sm text-sand">{description}</p>}
    </div>
  );
}
