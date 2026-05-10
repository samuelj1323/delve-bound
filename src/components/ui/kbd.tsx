import type { HTMLAttributes, ReactElement } from 'react';

type KbdProps = HTMLAttributes<HTMLElement> & {
  children: React.ReactNode;
};

export function Kbd({ className = '', ...rest }: KbdProps): ReactElement {
  const composed = ['kbd', 'rounded border border-terminal-border-strong', 'bg-terminal-bg px-1.5 py-0.5', 'font-mono text-[10px] uppercase tracking-[0.2em]', 'text-terminal-fg', className]
    .filter(Boolean)
    .join(' ')
    .trim();
  return <kbd {...rest} className={composed} />;
}
