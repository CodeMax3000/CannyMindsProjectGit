import { normalizeDate } from '../../utils/fieldValueFormatter.js';

const DATE_VALUE =
  '(\\d{1,2}[/. -]\\d{1,2}[/. -]\\d{2,4}|\\d{4}[/. -]\\d{1,2}[/. -]\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?[/. -]+[A-Za-z]{3,9},?[/. -]+\\d{2,4}|[A-Za-z]{3,9}[/. -]+\\d{1,2}(?:st|nd|rd|th)?,?[/. -]+\\d{2,4})';

export function extractInvoiceDate(text) {
  const labeled = text.match(
    new RegExp(
      `(?:invoice\\s*date|inv\\.?\\s*date|bill\\s*date|date\\s*of\\s*invoice|dated)\\s*(?:[:\\-]\\s*|\\s+)${DATE_VALUE}`,
      'i',
    ),
  );
  if (!labeled) return null;
  return normalizeDate(labeled[1]);
}
