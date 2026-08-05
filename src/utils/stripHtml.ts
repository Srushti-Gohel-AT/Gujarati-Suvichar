/** Strip WordPress/HTML markup from quote text for plain display. */
export function stripHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    // Normalize newlines first so <br> + \r\n does not become a blank line.
    .replace(/\r\n/g, '\n')
    // Consume whitespace after break tags — WordPress often emits `<br />\n`.
    .replace(/<br\s*\/?>\s*/gi, '\n')
    .replace(/<\/p>\s*/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    // One visual line break per intentional break (no blank lines between lines).
    .replace(/\n{2,}/g, '\n')
    .trim();
}
