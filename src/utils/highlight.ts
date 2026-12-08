import type { ConfirmedItem, UnclearItem } from '../types/brief';

export type SegmentKind = 'plain' | 'confirmed' | 'unclear';

export interface HighlightSegment {
  text: string;
  kind: SegmentKind;
}

interface MatchSpan {
  start: number;
  end: number;
  kind: 'confirmed' | 'unclear';
  priority: number;
}

export function buildHighlightSegments(
  originalText: string,
  confirmed: ConfirmedItem[],
  unclear: UnclearItem[],
): HighlightSegment[] {
  if (!originalText) {
    return [];
  }

  const lowerText = originalText.toLowerCase();
  const spans: MatchSpan[] = [];

  const collectMatches = (phrase: string, kind: 'confirmed' | 'unclear') => {
    const trimmed = phrase.trim();
    if (!trimmed) return;
    const lowerPhrase = trimmed.toLowerCase();
    let searchFrom = 0;

    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(lowerPhrase, searchFrom);
      if (idx === -1) break;
      spans.push({
        start: idx,
        end: idx + trimmed.length,
        kind,
        priority: kind === 'unclear' ? 2 : 1,
      });
      searchFrom = idx + Math.max(1, trimmed.length);
    }
  };

  for (const item of confirmed) {
    collectMatches(item.phrase, 'confirmed');
  }
  for (const item of unclear) {
    collectMatches(item.phrase, 'unclear');
  }

  if (spans.length === 0) {
    return [{ text: originalText, kind: 'plain' }];
  }

  const charKind: SegmentKind[] = new Array(originalText.length).fill('plain');
  const charPriority: number[] = new Array(originalText.length).fill(0);

  spans.sort((a, b) => a.priority - b.priority || b.end - b.start - (a.end - a.start));

  for (const span of spans) {
    for (let i = span.start; i < span.end; i += 1) {
      if (span.priority >= charPriority[i]) {
        charKind[i] = span.kind;
        charPriority[i] = span.priority;
      }
    }
  }

  const segments: HighlightSegment[] = [];
  let segStart = 0;
  let currentKind = charKind[0];

  for (let i = 1; i <= originalText.length; i += 1) {
    if (i === originalText.length || charKind[i] !== currentKind) {
      segments.push({
        text: originalText.slice(segStart, i),
        kind: currentKind,
      });
      if (i < originalText.length) {
        segStart = i;
        currentKind = charKind[i];
      }
    }
  }

  return segments;
}
