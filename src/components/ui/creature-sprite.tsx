import type { ReactElement } from 'react';
import { useEffect, useMemo, useRef } from 'react';

type CreatureSpriteProps = {
  label?: string;
};

const CELL = 4;
const GRID = 12;

/** Placeholder pseudo-8-bit figure (retro terminal vibe, not Ink). */
export function CreatureSprite({ label = 'explorer' }: CreatureSpriteProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const palette = useMemo(
    () => ({
      void: '#0f1117',
      skin: '#c8b598',
      shell: '#2f6f8f',
      accent: '#39c6cf',
      shadow: '#1c222b',
      eye: '#0d1117',
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.imageSmoothingEnabled = false;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = palette.void;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawPix = (x: number, y: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    };

    for (let y = 0; y < GRID; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        drawPix(x, y, palette.void);
      }
    }

    const body = [
      [5, 7, palette.shell],
      [6, 7, palette.shell],
      [5, 8, palette.shell],
      [6, 8, palette.shell],
      [5, 9, palette.shell],
      [6, 9, palette.shell],
    ] as const;
    for (const [x, y, color] of body) {
      drawPix(x, y, color);
    }

    const head = [
      [5, 4, palette.skin],
      [6, 4, palette.skin],
      [5, 5, palette.skin],
      [6, 5, palette.skin],
    ] as const;
    for (const [x, y, color] of head) {
      drawPix(x, y, color);
    }

    drawPix(5, 5, palette.eye);
    drawPix(6, 5, palette.eye);

    drawPix(4, 8, palette.shadow);
    drawPix(7, 8, palette.shadow);
    drawPix(4, 9, palette.shadow);
    drawPix(7, 9, palette.shadow);

    drawPix(5, 3, palette.accent);
    drawPix(6, 3, palette.accent);
    drawPix(5, 6, palette.accent);
    drawPix(6, 6, palette.accent);
  }, [palette]);

  const size = GRID * CELL;

  return (
    <figure className="m-0 text-center">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="pixelated border border-terminal-border-strong bg-terminal-bg"
        style={{ imageRendering: 'pixelated' }}
        aria-label={`${label} placeholder sprite`}
      />
      <figcaption className="mt-2 text-[10px] text-terminal-muted uppercase tracking-[0.28em]">{label}</figcaption>
    </figure>
  );
}
