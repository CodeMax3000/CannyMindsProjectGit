const GST_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/;

function normalizeCandidate(raw) {
  const compact = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (compact.length !== 15) return null;
  const chars = compact.split('');
  const digitPositions = new Set([0, 1, 7, 8, 9, 10]);
  const letterPositions = new Set([2, 3, 4, 5, 6, 11]);
  const digitMap = { O: '0', I: '1', L: '1', S: '5', B: '8' };
  const letterMap = { 0: 'O', 1: 'I', 5: 'S', 8: 'B' };

  for (let index = 0; index < chars.length; index += 1) {
    if (digitPositions.has(index) && digitMap[chars[index]]) chars[index] = digitMap[chars[index]];
    if (letterPositions.has(index) && letterMap[chars[index]]) chars[index] = letterMap[chars[index]];
  }
  if (chars[13] === '7' || chars[13] === '2') chars[13] = 'Z';

  const value = chars.join('');
  return GST_PATTERN.test(value) ? value : null;
}

export function extractGstNumber(text) {
  const labeled = text.match(/gst(?:in)?(?:\s*(?:no\.?|number))?\s*[:\-][ \t]*([A-Z0-9][A-Z0-9 \t/-]{10,24})/i);
  if (labeled) {
    const normalized = normalizeCandidate(labeled[1]);
    if (normalized) return normalized;
  }

  const loose = text.toUpperCase().match(/\b[A-Z0-9]{15}\b/g) || [];
  for (const candidate of loose) {
    const normalized = normalizeCandidate(candidate);
    if (normalized) return normalized;
  }
  return null;
}
