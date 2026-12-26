export interface RichTextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  highlight?: boolean;
}

const TOKEN_REGEX = /(\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*|\*[^*\n]+\*|==[^=\n]+==)/g;

/**
 * Parses lightweight inline markdown:
 * - **bold**
 * - *italic*
 * - ***bold italic***
 * - ==highlight==
 */
export function parseRichText(input: string): RichTextSegment[] {
  if (!input) return [];

  const segments: RichTextSegment[] = [];
  let lastIndex = 0;

  TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_REGEX.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index) });
    }

    const token = match[0];
    if (token.startsWith('***') && token.endsWith('***') && token.length > 6) {
      segments.push({ text: token.slice(3, -3), bold: true, italic: true });
    } else if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      segments.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      segments.push({ text: token.slice(1, -1), italic: true });
    } else if (token.startsWith('==') && token.endsWith('==') && token.length > 4) {
      segments.push({ text: token.slice(2, -2), highlight: true });
    } else {
      segments.push({ text: token });
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }

  return segments;
}

/**
 * Strips inline markdown markers (useful for density checks or plain-text labels).
 */
export function stripRichTextMarkup(input: string): string {
  return parseRichText(input)
    .map((s) => s.text)
    .join('');
}
