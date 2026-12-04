import { normalizeDate } from '../../utils/fieldValueFormatter.js';
import { extractorsByKey } from './invoiceExtractor.js';

const DATE_VALUE =
  '(\\d{1,2}[/. -]\\d{1,2}[/. -]\\d{2,4}|\\d{4}[/. -]\\d{1,2}[/. -]\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?[/. -]+[A-Za-z]{3,9},?[/. -]+\\d{2,4}|[A-Za-z]{3,9}[/. -]+\\d{1,2}(?:st|nd|rd|th)?,?[/. -]+\\d{2,4})';
const AMOUNT_VALUE =
  '(?:INR|Rs\\.?|₹|USD|\\$|EUR|€|GBP|£)?\\s*([+-]?[0-9]{1,3}(?:,[0-9]{2,3})+(?:\\.\\d+)?|[+-]?[0-9]+(?:\\.\\d+)?)';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildLabelVariants(field) {
  const rawVariants = [
    field.name,
    field.fieldKey ? field.fieldKey.replace(/_/g, ' ') : '',
    field.fieldKey || '',
  ];
  const unique = [];
  for (const variant of rawVariants) {
    const cleaned = String(variant || '').trim();
    if (!cleaned) continue;
    if (!unique.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      unique.push(cleaned);
    }
  }
  return unique
    .sort((a, b) => b.length - a.length)
    .map((variant) => escapeRegex(variant).replace(/\s+/g, '\\s+'));
}

function buildStopPattern(fields, currentField) {
  const otherPatterns = [];
  for (const field of fields) {
    if (field.id === currentField.id && field.fieldKey === currentField.fieldKey) continue;
    for (const variant of buildLabelVariants(field)) {
      otherPatterns.push(`${variant}\\s*[:=\\-]`);
    }
  }
  if (otherPatterns.length === 0) return null;
  return new RegExp(`(?:^|\\s)(?:${otherPatterns.join('|')})`, 'i');
}

function matchLabeledLine(text, labelPatterns) {
  const joined = labelPatterns.join('|');
  const sameLine = text.match(
    new RegExp(`(?:^|\\n)[ \\t]*(?:${joined})\\s*[:=\\-][ \\t]*([^\\n\\r]{1,200})`, 'i'),
  );
  if (sameLine?.[1]?.trim()) return sameLine[1].trim();

  const inline = text.match(
    new RegExp(`\\b(?:${joined})\\s*[:=\\-][ \\t]*([^\\n\\r]{1,200})`, 'i'),
  );
  if (inline?.[1]?.trim()) return inline[1].trim();

  const nextLine = text.match(
    new RegExp(`(?:^|\\n)[ \\t]*(?:${joined})\\s*[:=][ \\t]*\\n[ \\t]*([^\\n\\r]{1,200})`, 'i'),
  );
  if (nextLine?.[1]?.trim()) return nextLine[1].trim();

  return null;
}

function trimAtNextLabel(raw, stopPattern) {
  if (!raw) return '';
  const slice = stopPattern ? raw.split(stopPattern)[0] : raw;
  return slice.trim().replace(/[,:\-|]+$/, '').replace(/\s{2,}/g, ' ').trim();
}

function parseGenericValue(field, text, fields) {
  const labelPatterns = buildLabelVariants(field);
  if (labelPatterns.length === 0) return null;

  const stopPattern = buildStopPattern(fields, field);
  let candidate = trimAtNextLabel(matchLabeledLine(text, labelPatterns), stopPattern);

  if (!candidate && field.fieldType === 'DATE') {
    const joined = labelPatterns.join('|');
    const looseDate = text.match(new RegExp(`\\b(?:${joined})\\s+${DATE_VALUE}`, 'i'));
    if (looseDate?.[1]) candidate = looseDate[1];
  }

  if (!candidate && field.fieldType === 'NUMBER') {
    const joined = labelPatterns.join('|');
    const looseNumber = text.match(new RegExp(`\\b(?:${joined})\\s+${AMOUNT_VALUE}`, 'i'));
    if (looseNumber?.[1]) candidate = looseNumber[1];
  }

  if (!candidate) return null;

  if (field.fieldType === 'DATE') {
    const match = candidate.match(new RegExp(DATE_VALUE, 'i'));
    return normalizeDate(match ? match[1] : candidate);
  }

  if (field.fieldType === 'NUMBER') {
    const match = candidate.match(new RegExp(AMOUNT_VALUE, 'i'));
    if (!match) return null;
    const number = Number(match[1].replace(/,/g, ''));
    return Number.isFinite(number) ? number : null;
  }

  if (field.fieldType === 'DROPDOWN') {
    const normalized = candidate.toLowerCase();
    const options = Array.isArray(field.options) ? field.options : [];
    const matched = options.find((option) => String(option).trim().toLowerCase() === normalized);
    return matched ?? null;
  }

  return candidate;
}

/**
 * Extracts metadata values from OCR text for any document type.
 * Uses specialized invoice extractors when a key matches, and falls back
 * to conservative label-based extraction for custom document types/fields.
 */
export function extractDocumentFields(text, fields) {
  const sourceText = text || '';
  const found = [];

  for (const field of fields || []) {
    const specialized = extractorsByKey[field.fieldKey];
    let value = specialized ? specialized(sourceText) : null;
    if (value === null || value === undefined || value === '') {
      value = parseGenericValue(field, sourceText, fields);
    }
    if (value === null || value === undefined || value === '') continue;
    found.push({ field, value });
  }

  return found;
}
