import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { APP_NAME } from '@/config/branding';
import {
  runEmulatedCommand,
  stableId,
  type TerminalCommandEffect,
  type TerminalEmittedLine,
  type TerminalStreamKind,
} from '@/lib/emulated-terminal';

const THEME_ATTR = 'data-terminal-theme';
const THEME_AMBER = 'amber';

type TranscriptEntry =
  | { id: string; kind: 'prompt'; cwd: string; text: string }
  | { id: string; kind: 'stream'; stream: TerminalStreamKind; text: string };

function getSelectionSnippet(): string {
  try {
    return typeof window !== 'undefined' ? (window.getSelection()?.toString() ?? '') : '';
  } catch {
    return '';
  }
}

/**
 * ⌃C interrupts; ⌘C interrupts only when there is no text selection (⌘C still copies highlighted text).
 */
function isSigIntChord(event: ReactKeyboardEvent): boolean {
  const nativeKeyboard = event.nativeEvent as globalThis.KeyboardEvent & { readonly isComposing?: boolean };
  if (nativeKeyboard.isComposing || event.repeat) {
    return false;
  }
  const keyLower = event.key.toLowerCase();
  if (keyLower !== 'c' || event.shiftKey || event.altKey) {
    return false;
  }
  const ctrl = event.ctrlKey && !event.metaKey;
  const metaInterrupt = event.metaKey && !event.ctrlKey && getSelectionSnippet().length === 0;
  if (ctrl && !event.metaKey && !event.shiftKey) {
    return true;
  }
  return Boolean(metaInterrupt);
}

const BOOT_LINES: readonly TerminalEmittedLine[] = [
  { stream: 'system', text: `${APP_NAME} · emulated TTY (web) · type help` },
  { stream: 'stdout', text: '> boot transcript ready' },
  { stream: 'stdout', text: '> api wiring: vite proxy /api → wrangler (:8787)' },
  {
    stream: 'system',
    text: '> keys: ←→ Home/End · ↑↓ history · Enter run · ⌃C interrupt · ⌘C interrupt if no selection · ⌘L clear',
  },
];

function streamClass(stream: TerminalStreamKind): string {
  switch (stream) {
    case 'stdout':
      return 'text-terminal-fg';
    case 'stderr':
      return 'text-terminal-warn';
    case 'system':
      return 'text-terminal-accent';
    default: {
      const _exhaustive: never = stream;
      return _exhaustive;
    }
  }
}

function appendHistoryUnique(prev: string[], line: string): string[] {
  if (!line.trim()) {
    return prev;
  }
  const last = prev[prev.length - 1];
  if (last === line) {
    return prev;
  }
  return [...prev, line];
}

export function TerminalScreen(): ReactElement {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const runAbortRef = useRef<AbortController | null>(null);
  const historyScratchRef = useRef('');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [historyLog, setHistoryLog] = useState<string[]>([]);
  const [browseIndex, setBrowseIndex] = useState(-1);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>(() => [
    ...BOOT_LINES.map((line) => ({ id: stableId(), kind: 'stream' as const, ...line })),
  ]);

  const promptCwd = `~/${APP_NAME.toLowerCase().replace(/\s+/g, '-')}`;

  const reversedHistory = useMemo(() => [...historyLog].reverse(), [historyLog]);

  const scrollToBottom = useCallback(() => {
    transcriptEndRef.current?.scrollIntoView({ block: 'end' });
  }, []);

  useLayoutEffect(() => {
    scrollToBottom();
  }, [scrollToBottom, transcript]);

  useLayoutEffect(() => {
    if (browseIndex < 0) {
      return;
    }
    const el = inputRef.current;
    if (!el) {
      return;
    }
    requestAnimationFrame(() => {
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });
  }, [browseIndex, input]);

  useEffect(() => {
    try {
      const initial = sessionStorage.getItem('delve-terminal-theme');
      if (initial === THEME_AMBER) {
        document.documentElement.setAttribute(THEME_ATTR, THEME_AMBER);
      } else {
        document.documentElement.removeAttribute(THEME_ATTR);
      }
    } catch {
      document.documentElement.removeAttribute(THEME_ATTR);
    }
    inputRef.current?.focus();
  }, []);

  const applyEffects = useCallback(
    (effects: TerminalCommandEffect[]) => {
      for (const effect of effects) {
        switch (effect.type) {
          case 'none':
            break;
          case 'clear':
            setTranscript([]);
            setInput('');
            setBrowseIndex(-1);
            break;
          case 'navigate':
            void navigate({
              to: effect.to,
              params: effect.params,
            });
            break;
          case 'theme':
            if (effect.variant === 'amber') {
              document.documentElement.setAttribute(THEME_ATTR, THEME_AMBER);
              sessionStorage.setItem('delve-terminal-theme', THEME_AMBER);
            } else {
              document.documentElement.removeAttribute(THEME_ATTR);
              sessionStorage.setItem('delve-terminal-theme', 'default');
            }
            break;
          case 'theme_toggle': {
            const current = document.documentElement.getAttribute(THEME_ATTR);
            if (current === THEME_AMBER) {
              document.documentElement.removeAttribute(THEME_ATTR);
              sessionStorage.setItem('delve-terminal-theme', 'default');
            } else {
              document.documentElement.setAttribute(THEME_ATTR, THEME_AMBER);
              sessionStorage.setItem('delve-terminal-theme', THEME_AMBER);
            }
            break;
          }
          default: {
            const exhaustive: never = effect;
            return exhaustive;
          }
        }
      }
    },
    [navigate],
  );

  const handleClearShortcuts = useCallback(() => {
    setTranscript([]);
    setBrowseIndex(-1);
  }, []);

  const appendInterruptedLine = useCallback(() => {
    setTranscript((prev) => [...prev, { id: stableId(), kind: 'stream', stream: 'system', text: '^C' }]);
  }, []);

  const handleIdleInterrupt = useCallback(() => {
    appendInterruptedLine();
    setBrowseIndex(-1);
    historyScratchRef.current = '';
    setInput('');
    void inputRef.current?.focus();
  }, [appendInterruptedLine]);

  const submitCurrentLine = useCallback(async () => {
    const trimmed = input.trimEnd();
    if (busy || trimmed.length === 0) {
      return;
    }

    historyScratchRef.current = '';
    const commandLineId = stableId();
    const promptEntry: TranscriptEntry = { id: commandLineId, kind: 'prompt', cwd: promptCwd, text: trimmed };
    setTranscript((prev) => [...prev, promptEntry]);
    setBusy(true);

    runAbortRef.current?.abort();
    const controller = new AbortController();
    runAbortRef.current = controller;

    try {
      const collectedEffects = await runEmulatedCommand(trimmed, (line) => {
        setTranscript((prev) => [...prev, { id: stableId(), kind: 'stream', ...line }]);
      }, controller.signal);
      applyEffects(collectedEffects);
      setHistoryLog((prev) => appendHistoryUnique(prev, trimmed));
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        appendInterruptedLine();
      } else {
        throw error;
      }
    } finally {
      if (runAbortRef.current === controller) {
        runAbortRef.current = null;
      }
      setBusy(false);
      setBrowseIndex(-1);
      setInput('');
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [appendInterruptedLine, applyEffects, busy, input, promptCwd]);

  const onSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      void submitCurrentLine();
    },
    [submitCurrentLine],
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('delve-terminal-history');
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.every((v) => typeof v === 'string')) {
          setHistoryLog(parsed);
        }
      }
    } catch {
      // ignore corrupt session storage
    }
  }, []);

  useEffect(() => {
    sessionStorage.setItem('delve-terminal-history', JSON.stringify(historyLog.slice(-120)));
  }, [historyLog]);

  const navigateHistoryVertically = useCallback(
    (direction: 'prev' | 'next') => {
      if (reversedHistory.length === 0) {
        return;
      }
      if (direction === 'prev') {
        if (browseIndex === -1) {
          historyScratchRef.current = input;
          const nextDraft = reversedHistory[0];
          setBrowseIndex(0);
          setInput(nextDraft ?? '');
          return;
        }
        const nextBrowse = browseIndex + 1;
        if (nextBrowse < reversedHistory.length) {
          setBrowseIndex(nextBrowse);
          setInput(reversedHistory[nextBrowse] ?? '');
        }
        return;
      }
      if (browseIndex === -1) {
        return;
      }
      if (browseIndex === 0) {
        setBrowseIndex(-1);
        setInput(historyScratchRef.current);
        return;
      }
      const prevBrowse = browseIndex - 1;
      setBrowseIndex(prevBrowse);
      setInput(reversedHistory[prevBrowse] ?? '');
    },
    [browseIndex, input, reversedHistory],
  );

  const onInputKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (isSigIntChord(event)) {
        if (busy) {
          event.preventDefault();
          runAbortRef.current?.abort();
          return;
        }
        event.preventDefault();
        handleIdleInterrupt();
        return;
      }

      if (busy && (event.key === 'Enter' || event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        if (busy) {
          runAbortRef.current?.abort();
        }
        handleClearShortcuts();
        return;
      }

      const canHistoryUp = browseIndex !== -1 || reversedHistory.length > 0;

      if (event.key === 'ArrowUp' && !event.altKey && canHistoryUp) {
        event.preventDefault();
        navigateHistoryVertically('prev');
      }
      if (event.key === 'ArrowDown') {
        if (browseIndex !== -1) {
          event.preventDefault();
          navigateHistoryVertically('next');
        }
      }
      // ArrowLeft / ArrowRight / Home / End behave natively inside the focused input field.
    },
    [browseIndex, busy, handleClearShortcuts, handleIdleInterrupt, navigateHistoryVertically, reversedHistory.length],
  );

  return (
    <div
      className="terminal-surface-border flex min-h-0 flex-1 flex-col border-terminal-border-strong bg-terminal-bg"
      aria-label={`${APP_NAME} terminal`}
    >
      <div
        className="terminal-header flex items-center justify-between border-terminal-border-strong border-b bg-terminal-bg-elevated px-3 py-2"
        role="banner"
      >
        <span className="font-mono text-[11px] text-terminal-accent tracking-[0.18em]">CLAUDE·CODE STYLE</span>
        <span className="truncate font-mono text-[11px] text-terminal-muted">{APP_NAME}</span>
      </div>

      <div
        className="terminal-scanlines relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 font-mono text-[12px] leading-[1.65]"
        onClick={() => inputRef.current?.focus()}
      >
        <div role="log" aria-live="polite" aria-relevant="additions" className="space-y-[2px]">
          {transcript.map((entry) => {
            if (entry.kind === 'prompt') {
              return (
                <p key={entry.id} className="terminal-prompt-break m-0 flex flex-wrap gap-x-2 whitespace-pre-wrap break-words text-terminal-muted">
                  <span className="text-terminal-accent">⏵</span>
                  <span className="font-semibold text-terminal-accent-dim">{entry.cwd}</span>
                  <span className="text-terminal-fg">$</span>
                  <span className="font-medium text-terminal-fg">{entry.text}</span>
                </p>
              );
            }
            if (entry.text === '') {
              return <div key={entry.id} className="h-2" aria-hidden />;
            }
            const tone = streamClass(entry.stream);
            return (
              <p key={entry.id} className={`terminal-line m-0 flex gap-2 whitespace-pre-wrap break-words ${tone}`}>
                <span className="opacity-65 select-none" aria-hidden="true">
                  {entry.stream === 'stderr' ? '!' : entry.stream === 'system' ? '·' : ' '}
                </span>
                <span>{entry.text}</span>
              </p>
            );
          })}
        </div>

        <form className="mt-3" onSubmit={onSubmit}>
          <label className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 text-terminal-muted" htmlFor="terminal-input-line">
            <span className="shrink-0 text-terminal-accent" aria-hidden>
              ⏵
            </span>
            <span className="shrink-0 font-semibold text-terminal-accent-dim">{promptCwd}</span>
            <span className="shrink-0 text-terminal-fg select-none">$</span>
            <input
              id="terminal-input-line"
              ref={inputRef}
              aria-label="Terminal command line"
              name="terminal_cmd"
              className="min-w-[12ch] flex-1 border-none bg-transparent p-0 text-[12px] text-terminal-fg caret-terminal-accent outline-none selection:bg-terminal-accent/30"
              value={input}
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              aria-busy={busy}
              readOnly={busy}
              placeholder={busy ? 'running…' : ''}
              onFocus={() => {
                scrollToBottom();
              }}
              onChange={(event) => {
                setBrowseIndex(-1);
                setInput(event.target.value);
              }}
              onKeyDown={onInputKeyDown}
            />
          </label>
        </form>
        <div ref={transcriptEndRef} className="h-px shrink-0" aria-hidden />
      </div>
    </div>
  );
}
