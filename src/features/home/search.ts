import type { Song } from '@/data/songs';
import { getSearchForms, normalizeForSearch } from '@/lib/songs';

export type LyricSegment = {
  text: string;
  highlight: boolean;
};

export type LyricMatch = {
  line: string;
  segments: LyricSegment[];
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Raw (unfolded) query words, used only to highlight the matching lyric line. */
function getRawTokens(query: string): string[] {
  return query
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .split(/[^a-z0-9äöüß]+/i)
    .filter(Boolean);
}

const CHAR_PATTERNS: Record<string, string> = {
  a: '(?:a|ä)',
  o: '(?:o|ö)',
  u: '(?:u|ü)',
  ä: '(?:ä|ae|a)',
  ö: '(?:ö|oe|o)',
  ü: '(?:ü|ue|u)',
  ß: '(?:ß|ss)',
};

/**
 * Builds an accent-tolerant pattern for one query word: "suesser" matches
 * "Süßer", "frohliche" matches "Fröhliche", "strasse" matches "Straße".
 */
function tokenPattern(rawToken: string): string {
  let pattern = '';
  let index = 0;

  while (index < rawToken.length) {
    const pair = rawToken.slice(index, index + 2);
    if (pair === 'ss') {
      pattern += '(?:ss|ß)';
      index += 2;
      continue;
    }
    if (pair === 'ae') {
      pattern += '(?:ae|ä)';
      index += 2;
      continue;
    }
    if (pair === 'oe') {
      pattern += '(?:oe|ö)';
      index += 2;
      continue;
    }
    if (pair === 'ue') {
      pattern += '(?:ue|ü)';
      index += 2;
      continue;
    }

    const char = rawToken[index];
    pattern += CHAR_PATTERNS[char] ?? escapeRegex(char);
    index += 1;
  }

  return pattern;
}

function splitHighlightedLine(line: string, rawTokens: string[]): LyricSegment[] | null {
  const source = rawTokens.map(tokenPattern).join('|');
  if (!source) return null;

  let matcher: RegExp;
  try {
    matcher = new RegExp(source, 'gi');
  } catch {
    return null;
  }

  const segments: LyricSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = matcher.exec(line);

  while (match !== null) {
    if (match[0].length === 0) {
      matcher.lastIndex += 1;
    } else {
      if (match.index > lastIndex) {
        segments.push({ text: line.slice(lastIndex, match.index), highlight: false });
      }
      segments.push({ text: match[0], highlight: true });
      lastIndex = match.index + match[0].length;
    }
    match = matcher.exec(line);
  }

  if (segments.length === 0) return null;
  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex), highlight: false });
  }
  return segments;
}

/**
 * Finds the lyric line worth showing underneath a search result, preferring a
 * line that contains every query word. Used for the quiet "why this match"
 * excerpt and for accent-aware highlighting inside it.
 */
export function findLyricMatch(song: Song, query: string): LyricMatch | null {
  const foldedTokens = normalizeForSearch(query).split(' ').filter(Boolean);
  if (foldedTokens.length === 0) return null;

  const lines = song.stanzas.flatMap((stanza) => stanza.lines);
  const allTokensLine = lines.find((line) => {
    const folded = getSearchForms(line);
    return foldedTokens.every((token) => folded.includes(token));
  });
  const candidate =
    allTokensLine ??
    lines.find((line) => {
      const folded = getSearchForms(line);
      return foldedTokens.some((token) => folded.includes(token));
    });

  if (!candidate) return null;

  const rawTokens = getRawTokens(query);
  const segments = splitHighlightedLine(candidate, rawTokens) ?? [
    { text: candidate, highlight: false },
  ];

  return { line: candidate, segments };
}
