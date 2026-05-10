import type { ReactElement } from 'react';
import { useMemo } from 'react';
import { Panel } from '@/components/ui/panel';

type LogStreamProps = {
  initialLines?: string[];
};

export function LogStream({ initialLines = [] }: LogStreamProps): ReactElement {
  const lines = useMemo(
    () =>
      initialLines.length
        ? initialLines
        : [
            '> booted Delve Bound shell',
            '> api: awaiting wrangler cf:dev (:8787)',
            '> websocket + LLM ingest not wired yet',
          ],
    [initialLines],
  );

  return (
    <Panel title="event log" eyebrow="local">
      <div
        role="log"
        aria-relevant="additions"
        className="max-h-48 overflow-y-auto rounded border border-terminal-border bg-terminal-bg px-3 py-3 font-mono text-[11px] leading-relaxed text-terminal-muted"
      >
        {lines.map((line) => (
          <p key={line} className="m-0 mb-2 last:mb-0">
            <span className="text-terminal-accent">::</span> {line}
          </p>
        ))}
      </div>
    </Panel>
  );
}
