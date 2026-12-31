import { Fragment } from 'react';
import { TextRange } from '../lib/types';

interface HighlightTextProps {
  text: string;
  ranges?: TextRange[];
  diffIndices?: number[];
  className?: string;
}

/**
 * Renders verbatim text with optional matched-range highlighter marks
 * or character-level diff highlights (for suggested company numbers).
 */
export function HighlightText({
  text,
  ranges = [],
  diffIndices = [],
  className,
}: HighlightTextProps) {
  if (diffIndices.length > 0) {
    const diffSet = new Set(diffIndices);
    return (
      <span className={className}>
        {Array.from(text).map((ch, idx) =>
          diffSet.has(idx) ? (
            <span
              key={idx}
              className="cin-diff-char"
              title="Differs from what you typed"
            >
              {ch}
            </span>
          ) : (
            <Fragment key={idx}>{ch}</Fragment>
          ),
        )}
      </span>
    );
  }

  if (ranges.length === 0) {
    return <span className={className}>{text}</span>;
  }

  const sorted = [...ranges]
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const parts: Array<{ content: string; highlighted: boolean }> = [];
  let cursor = 0;

  for (const r of sorted) {
    const start = Math.max(cursor, Math.min(text.length, r.start));
    const end = Math.max(start, Math.min(text.length, r.end));
    if (start > cursor) {
      parts.push({ content: text.slice(cursor, start), highlighted: false });
    }
    if (end > start) {
      parts.push({ content: text.slice(start, end), highlighted: true });
    }
    cursor = end;
  }

  if (cursor < text.length) {
    parts.push({ content: text.slice(cursor), highlighted: false });
  }

  return (
    <span className={className}>
      {parts.map((part, idx) =>
        part.highlighted ? (
          <mark key={idx} className="match-mark">
            {part.content}
          </mark>
        ) : (
          <Fragment key={idx}>{part.content}</Fragment>
        ),
      )}
    </span>
  );
}
