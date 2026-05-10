import type { ReactElement } from 'react';
import { createRootRoute, Link, Outlet, useRouterState } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import { APP_NAME } from '@/config/branding';
import { StatusLine } from '@/components/ui/status-line';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout(): ReactElement {
  const isTerminalHome = useRouterState({ select: ({ location }) => location.pathname === '/' });

  const mainChrome = isTerminalHome
    ? 'w-full max-w-none flex-1 px-0 py-0'
    : 'mx-auto max-w-5xl flex-1 px-pane py-8';

  return (
    <div className="relative flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="fixed left-2 top-2 z-[100] -translate-y-[220%] rounded border border-terminal-border-strong bg-terminal-bg-elevated px-2 py-1 text-terminal-fg text-xs outline-none transition hover:bg-terminal-bg focus:translate-y-0 focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      {isTerminalHome ? null : (
        <header className="sticky top-0 z-40 border-terminal-border-strong border-b bg-terminal-bg-elevated">
          <div className="mx-auto flex max-w-5xl items-center gap-6 px-pane py-3">
            <div className="min-w-0 flex-1">
              <Link
                to="/"
                className="truncate font-semibold tracking-tight text-terminal-fg no-underline hover:text-terminal-accent"
              >
                {APP_NAME}
              </Link>
              <p className="mt-1 truncate text-[11px] text-terminal-muted">multiplayer delve · scaffold</p>
            </div>
            <nav aria-label="Primary" className="flex shrink-0 items-center gap-3 text-[12px]">
              <Link
                className="inline-flex rounded border border-transparent px-2 py-1 font-medium text-terminal-fg hover:border-terminal-border"
                activeProps={{
                  className:
                    'inline-flex rounded border border-terminal-border-strong bg-terminal-bg px-2 py-1 font-medium text-terminal-accent hover:border-terminal-border-strong',
                }}
                to="/"
                activeOptions={{ exact: true }}
              >
                lobby
              </Link>
              <Link
                className="inline-flex rounded border border-transparent px-2 py-1 font-medium text-terminal-fg hover:border-terminal-border"
                to="/game/$gameId"
                params={{ gameId: 'demo' }}
                activeProps={{
                  className:
                    'inline-flex rounded border border-terminal-border-strong bg-terminal-bg px-2 py-1 font-medium text-terminal-accent hover:border-terminal-border-strong',
                }}
              >
                demo session
              </Link>
            </nav>
          </div>
        </header>
      )}
      <main id="main-content" tabIndex={-1} className={`flex min-h-0 w-full flex-col ${mainChrome}`}>
        <Outlet />
      </main>
      {isTerminalHome ? null : (
        <StatusLine variant="muted" ariaLive="polite">
          scaffold · vite + tanstack router + tailwind · api mock via wrangler cf:dev
        </StatusLine>
      )}
      {import.meta.env.DEV ? <TanStackRouterDevtools position="bottom-right" /> : null}
    </div>
  );
}
