import { STATE_CODES } from '../lib/format';
import { IndianState } from '../lib/types';

interface StateTileMapProps {
  counts: Record<IndianState, number>;
  selectedStates: IndianState[];
  onToggleState: (state: IndianState) => void;
  theme: 'dark' | 'light';
}

const TILE_POSITIONS: Array<{ state: IndianState; left: string; top: string }> = [
  { state: 'Delhi', left: '39%', top: '2%' },
  { state: 'Uttar Pradesh', left: '62%', top: '11%' },
  { state: 'Rajasthan', left: '15%', top: '16%' },
  { state: 'West Bengal', left: '75%', top: '30%' },
  { state: 'Gujarat', left: '4%', top: '35%' },
  { state: 'Maharashtra', left: '27%', top: '42%' },
  { state: 'Telangana', left: '51%', top: '48%' },
  { state: 'Karnataka', left: '27%', top: '61%' },
  { state: 'Tamil Nadu', left: '51%', top: '68%' },
  { state: 'Kerala', left: '24%', top: '81%' },
];

function getTileColors(
  ratio: number,
  count: number,
  selected: boolean,
  theme: 'dark' | 'light',
): { bg: string; fg: string; border: string; countFg: string } {
  if (selected) {
    return {
      bg: '#c84b14',
      fg: '#ffffff',
      countFg: '#ffece2',
      border: theme === 'dark' ? '#f9b995' : '#6e2304',
    };
  }

  if (count === 0) {
    return theme === 'dark'
      ? {
          bg: 'rgba(255,255,255,0.03)',
          fg: '#7a8599',
          countFg: '#647084',
          border: 'rgba(238,229,210,0.08)',
        }
      : {
          bg: 'rgba(23,27,34,0.04)',
          fg: '#6b707d',
          countFg: '#7e838f',
          border: 'rgba(23,27,34,0.12)',
        };
  }

  if (ratio < 0.34) {
    return theme === 'dark'
      ? {
          bg: 'rgba(224,99,36,0.2)',
          fg: '#f3e8d8',
          countFg: '#f4c6ad',
          border: 'rgba(224,99,36,0.38)',
        }
      : {
          bg: '#f6d5c1',
          fg: '#1f1916',
          countFg: '#612d16',
          border: '#e2a380',
        };
  }

  if (ratio < 0.67) {
    return theme === 'dark'
      ? {
          bg: 'rgba(224,99,36,0.44)',
          fg: '#fffaf5',
          countFg: '#ffe4d4',
          border: 'rgba(242,132,68,0.6)',
        }
      : {
          bg: '#ecaa84',
          fg: '#1b1411',
          countFg: '#4c1f0c',
          border: '#d17849',
        };
  }

  return theme === 'dark'
    ? {
        bg: '#b84312',
        fg: '#ffffff',
        countFg: '#ffe8dc',
        border: '#f28444',
      }
    : {
        bg: '#b8420e',
        fg: '#ffffff',
        countFg: '#ffe9de',
        border: '#822c07',
      };
}

export function StateTileMap({
  counts,
  selectedStates,
  onToggleState,
  theme,
}: StateTileMapProps) {
  const maxCount = Math.max(
    1,
    ...TILE_POSITIONS.map((t) => counts[t.state] ?? 0),
  );

  return (
    <div className="select-none">
      <div
        className="relative mx-auto aspect-[1/1.08] w-full max-w-[260px]"
        role="group"
        aria-label="Clickable tile map of 10 Indian states shaded by match count"
      >
        {/* Subtle geographic guide frame */}
        <svg
          viewBox="0 0 100 108"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          aria-hidden="true"
        >
          <path
            d="M49 9 L72 18 L84 37 L61 55 L61 75 L34 89 L37 68 L37 49 L14 42 L25 23 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
            strokeDasharray="2 2.5"
          />
        </svg>

        {TILE_POSITIONS.map(({ state, left, top }) => {
          const code = STATE_CODES[state];
          const count = counts[state] ?? 0;
          const selected = selectedStates.includes(state);
          const ratio = count / maxCount;
          const colors = getTileColors(ratio, count, selected, theme);

          return (
            <button
              key={state}
              type="button"
              onClick={() => onToggleState(state)}
              aria-pressed={selected}
              aria-label={`${state} (${code}): ${count} matching ${count === 1 ? 'company' : 'companies'}`}
              title={`${state}: ${count} ${count === 1 ? 'match' : 'matches'}`}
              style={{
                left,
                top,
                backgroundColor: colors.bg,
                color: colors.fg,
                borderColor: colors.border,
              }}
              className="absolute flex h-[15%] w-[21%] flex-col items-center justify-center rounded-md border text-center transition-transform duration-150 hover:z-10 hover:scale-[1.07] focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="font-mono-code text-[11px] font-semibold leading-none tracking-wide">
                {code}
              </span>
              <span
                className="font-mono-code mt-0.5 text-[9.5px] leading-none opacity-95"
                style={{ color: colors.countFg }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-[var(--ink-on-desk-faint)]">
        <span>Fewer matches</span>
        <div className="flex items-center gap-1" aria-hidden="true">
          {[0, 0.25, 0.55, 0.9].map((lvl, i) => {
            const c = getTileColors(lvl, lvl === 0 ? 0 : 1, false, theme);
            return (
              <span
                key={i}
                className="h-2.5 w-3.5 rounded-[2px] border"
                style={{ backgroundColor: c.bg, borderColor: c.border }}
              />
            );
          })}
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
