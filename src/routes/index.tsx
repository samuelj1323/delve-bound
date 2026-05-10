import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { TerminalScreen } from '@/components/ui/terminal-screen';

export const Route = createFileRoute('/')({
  component: HomeTerminalPage,
});

function HomeTerminalPage(): ReactElement {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TerminalScreen />
    </div>
  );
}
