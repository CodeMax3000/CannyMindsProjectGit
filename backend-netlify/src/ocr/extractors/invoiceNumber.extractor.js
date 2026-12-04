const GST_PATTERN = /\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]\b/;

function cleanCandidate(raw) {
  const value = String(raw || '').trim().replace(/[.,;:]+$/, '');
  if (!value || !/\d/.test(value)) return null;
  if (GST_PATTERN.test(value.toUpperCase())) return null;
  return value;
}

export function extractInvoiceNumber(text) {
  const labeled = text.match(
    /(?:invoice|inv\.?|bill)\s*(?:no\.?|number|#)\s*(?:[:\-]\s*|\s+)([A-Z0-9][A-Z0-9/-]{1,40})/i,
  );
  if (labeled) {
    const candidate = cleanCandidate(labeled[1]);
    if (candidate) return candidate;
  }

  const compact = text.match(/\bINV[-/][A-Z0-9][A-Z0-9/-]{1,30}\b/i);
  if (compact) {
    const candidate = cleanCandidate(compact[0].replace(/\s+/g, '').toUpperCase());
    if (candidate) return candidate;
  }
  return null;
}
