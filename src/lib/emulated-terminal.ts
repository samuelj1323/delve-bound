import { APP_SLUG, APP_TAGLINE } from '@/config/branding';

/** Stream discriminator for ANSI-adjacent terminal styling in the DOM. */
export type TerminalStreamKind = 'stdout' | 'stderr' | 'system';

export type TerminalEmittedLine = {
  stream: TerminalStreamKind;
  text: string;
};

export type TerminalCommandEffect =
  | { type: 'none' }
  | { type: 'clear' }
  | { type: 'navigate'; to: '/game/$gameId'; params: { gameId: string } }
  | { type: 'theme'; variant: 'default' | 'amber' }
  | { type: 'theme_toggle' };

export type ParseResult = {
  argv: string[];
  raw: string;
};

async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  await new Promise<void>((resolve, reject) => {
    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(id);
      signal?.removeEventListener('abort', onAbort);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function parseArgv(input: string): string[] {
  const matches = input.match(/(?:[^\s"]+|"[^"]*")+/g);
  if (!matches) {
    return [];
  }
  return matches.map((token) => {
    if (token.startsWith('"') && token.endsWith('"') && token.length >= 2) {
      return token.slice(1, -1);
    }
    return token;
  });
}

export function parseCommandLine(rawInput: string): ParseResult {
  const raw = rawInput.trim();
  if (!raw) {
    return { argv: [], raw };
  }
  return { argv: parseArgv(raw), raw };
}

function collectEffects(effects: TerminalCommandEffect[], next: TerminalCommandEffect): void {
  if (next.type === 'none') {
    return;
  }
  effects.push(next);
}

/**
 * Side-effecting async runner: pushes lines through `emit` for streaming cadence.
 * Returns effects for the host (navigation, clear, theme).
 * Pass `AbortSignal` to stop mid-flight (streaming commands); aborted runs return partial output and omit pending effects.
 */
export async function runEmulatedCommand(
  rawInput: string,
  emit: (line: TerminalEmittedLine) => void,
  signal?: AbortSignal,
): Promise<TerminalCommandEffect[]> {
  const { argv, raw } = parseCommandLine(rawInput);
  const effects: TerminalCommandEffect[] = [];

  if (argv.length === 0) {
    return effects;
  }

  const command = argv[0]?.toLowerCase() ?? '';

  return await dispatchEmulatedCommand(command, argv, raw, emit, effects, signal);
}

async function dispatchEmulatedCommand(
  command: string,
  argv: string[],
  raw: string,
  emit: (line: TerminalEmittedLine) => void,
  effects: TerminalCommandEffect[],
  signal?: AbortSignal,
): Promise<TerminalCommandEffect[]> {
  switch (command) {
    case 'help': {
      emit({ stream: 'system', text: 'Delve Bound · emulated shell (no PTY attached)' });
      emit({ stream: 'stdout', text: '' });
      emit({ stream: 'stdout', text: 'Commands:' });
      emit({ stream: 'stdout', text: '  help              Show this list' });
      emit({ stream: 'stdout', text: '  clear             Clear the transcript' });
      emit({ stream: 'stdout', text: '  ls                List workspace entries' });
      emit({ stream: 'stdout', text: '  pwd               Print working directory' });
      emit({ stream: 'stdout', text: '  cat <file>        Read a virtual file' });
      emit({ stream: 'stdout', text: '  echo <text…>      Echo arguments' });
      emit({ stream: 'stdout', text: '  open [session]    Navigate to a game session route' });
      emit({ stream: 'stdout', text: '  status            Stream a fake health check' });
      emit({ stream: 'stdout', text: '  theme [default|amber]  Palette (bare theme toggles)' });
      emit({ stream: 'stdout', text: '  whoami            Show operator stub' });
      return effects;
    }
    case 'clear': {
      collectEffects(effects, { type: 'clear' });
      return effects;
    }
    case 'ls': {
      emit({ stream: 'stdout', text: 'quests/' });
      emit({ stream: 'stdout', text: 'sessions/' });
      emit({ stream: 'stdout', text: 'party/' });
      emit({ stream: 'stdout', text: 'readme.txt' });
      emit({ stream: 'stdout', text: `${APP_SLUG}-cf-worker.ts` });
      return effects;
    }
    case 'pwd': {
      emit({ stream: 'stdout', text: `/${APP_SLUG}/sandbox` });
      return effects;
    }
    case 'cat': {
      const target = argv[1]?.toLowerCase();
      if (!target) {
        emit({ stream: 'stderr', text: 'cat: missing operand' });
        return effects;
      }
      const file = target.replace(/^\.?\/?/, '');
      if (file === 'readme.txt') {
        emit({ stream: 'stdout', text: APP_TAGLINE });
        emit({ stream: 'stdout', text: 'Stack: TanStack Router · Vite · Workers (planned)' });
        return effects;
      }
      emit({ stream: 'stderr', text: `cat: ${target}: No such file` });
      return effects;
    }
    case 'echo': {
      const rest = argv.slice(1).join(' ');
      emit({ stream: 'stdout', text: rest });
      return effects;
    }
    case 'open': {
      const gameId = argv[1] ?? 'demo';
      emit({ stream: 'system', text: `[navigate] launching session '${gameId}'…` });
      await sleep(120, signal);
      emit({ stream: 'stdout', text: 'Navigator committed the session route transition.' });
      collectEffects(effects, { type: 'navigate', to: '/game/$gameId', params: { gameId } });
      return effects;
    }
    case 'status': {
      emit({ stream: 'system', text: '> probing edge runtime…' });
      await sleep(180, signal);
      emit({ stream: 'stdout', text: `[ok] vite dev server proxy → /api → 127.0.0.1:8787` });
      await sleep(160, signal);
      emit({ stream: 'stdout', text: `[ok] websocket fan-out … not wired (expected)` });
      await sleep(140, signal);
      emit({ stream: 'stdout', text: `[ok] d1 migrations · run \`${APP_SLUG}:migrate:local\` when needed` });
      await sleep(100, signal);
      emit({ stream: 'system', text: '> session healthy (stub)' });
      return effects;
    }
    case 'theme': {
      const arg = argv[1]?.toLowerCase();
      if (arg === 'amber') {
        collectEffects(effects, { type: 'theme', variant: 'amber' });
        emit({ stream: 'stdout', text: 'theme → amber accents' });
        return effects;
      }
      if (arg === 'default') {
        collectEffects(effects, { type: 'theme', variant: 'default' });
        emit({ stream: 'stdout', text: 'theme → default accents' });
        return effects;
      }
      if (!arg) {
        collectEffects(effects, { type: 'theme_toggle' });
        emit({ stream: 'stdout', text: 'toggle theme (default ↔ amber)' });
        return effects;
      }
      emit({ stream: 'stderr', text: `theme: unknown variant '${argv[1] ?? ''}'` });
      return effects;
    }
    case 'whoami': {
      emit({ stream: 'stdout', text: 'visitor@delve-bound (emulated tty · web)' });
      emit({ stream: 'system', text: '[hint] multiplayer identity lands with auth later' });
      return effects;
    }
    default: {
      emit({ stream: 'stderr', text: `command not found: ${command}` });
      emit({ stream: 'system', text: `type \`help\` for bundled commands • raw · ${JSON.stringify(raw)}` });
      return effects;
    }
  }
}

export function stableId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tty-${Math.random().toString(36).slice(2, 11)}`;
}
