import type { ReactElement, ReactNode } from 'react';

type Variant = 'muted' | 'accent';

type StatusLineProps = {
  children: ReactNode;
  variant?: Variant;
  ariaLive?: 'polite' | 'assertive';
};

export function StatusLine({ children, variant = 'muted', ariaLive = 'polite' }: StatusLineProps): ReactElement {
  const tone = variant === 'accent' ? 'text-terminal-accent' : 'text-terminal-muted';

  return (
    <footer
      aria-live={ariaLive}
      className={`border-terminal-border-strong border-t bg-terminal-bg-elevated px-pane py-2 text-[11px] ${tone}`}
    >
      <div className="mx-auto flex max-w-5xl items-center gap-2">{children}</div>
    </footer>
  );
}
