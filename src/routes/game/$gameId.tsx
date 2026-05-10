import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Panel } from '@/components/ui/panel';
import { LogStream } from '@/components/ui/log-stream';

export const Route = createFileRoute('/game/$gameId')({
  component: GameSessionPage,
});

function GameSessionPage(): ReactElement {
  const { gameId } = Route.useParams();

  return (
    <div className="space-y-pane">
      <Panel title="session" eyebrow={`id · ${gameId}`}>
        <p className="text-[13px] leading-relaxed">
          This route will host encounter layout, party roster, shared quest stream, and dice hooks. For now it only
          echoes the session id from the URL.
        </p>
      </Panel>
      <div className="grid gap-pane md:grid-cols-2">
        <Panel title="quest stream" eyebrow="realtime · future">
          <p className="text-[12px] text-terminal-muted">
            WebSocket / Durable Object fan-out will land here. The scaffold keeps the panel so layout work can start
            immediately.
          </p>
        </Panel>
        <Panel title="party actions" eyebrow="local · future">
          <p className="text-[12px] text-terminal-muted">
            Intent queue, roll requests, and DM overrides will post to the Worker. D1 will store transcripts and
            snapshots.
          </p>
        </Panel>
      </div>
      <LogStream initialLines={[`joined session ${gameId}`, 'waiting for transport layer…']} />
    </div>
  );
}
