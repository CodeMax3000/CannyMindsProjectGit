export function extractPoNumber(text) {
  const match = text.match(
    /(?:purchase\s*order(?:\s*(?:no\.?|number|#))?|p\.?\s*o\.?\s*(?:no\.?|number|#)?)\s*(?:[:\-]\s*|\s+)([A-Z0-9][A-Z0-9/-]{1,40})/i,
  );
  if (!match) return null;
  const candidate = match[1].trim().replace(/[.,;:]+$/, '');
  if (!/\d/.test(candidate)) return null;
  return candidate;
}
