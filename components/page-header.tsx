export function PageHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <header className="pb-4 pt-1">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{eyebrow}</p>
      <h1 className="mt-1 font-serif text-4xl leading-none text-ink">{title}</h1>
      <p className="mt-2 text-sm leading-5 text-muted">{subtitle}</p>
    </header>
  );
}
