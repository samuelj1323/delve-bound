import type { ReactElement, ReactNode } from 'react';

type PanelProps = {
  title: string;
  eyebrow?: string;
  children: ReactNode;
};

export function Panel({ title, eyebrow, children }: PanelProps): ReactElement {
  return (
    <section aria-label={title} className="relative overflow-hidden rounded border border-terminal-border bg-terminal-bg-elevated">
      <header className="flex items-start justify-between gap-3 border-terminal-border-strong border-b bg-terminal-bg px-4 py-3">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="mb-1 truncate font-medium text-[11px] text-terminal-accent uppercase tracking-[0.2em]">
              [{eyebrow}]
            </p>
          ) : null}
          <h2 className="truncate font-semibold text-[14px] text-terminal-fg">{title}</h2>
        </div>
      </header>
      <div className="relative px-4 py-5 before:pointer-events-none before:absolute before:inset-2 before:z-[-1] before:border before:border-terminal-border before:border-dashed before:rounded-sm before:border-opacity-70 before:opacity-75">
        {children}
      </div>
    </section>
  );
}
