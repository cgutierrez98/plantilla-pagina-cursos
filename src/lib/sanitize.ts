const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapa celdas CSV neutralizando Formula Injection (=, +, -, @) en Excel/Sheets
 * y protegiendo delimitadores (; , " saltos de línea).
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  let str = String(value ?? '');
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (
    str.includes(';') ||
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
