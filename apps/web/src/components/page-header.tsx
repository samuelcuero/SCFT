export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: React.ReactNode }) {
  return <header className="mb-8 flex flex-col gap-4 border-b border-slate-300 pb-6 md:flex-row md:items-end md:justify-between"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-700">{eyebrow}</p><h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p></div>{actions}</header>;
}
