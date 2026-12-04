const STOP_LABELS =
  /\b(?:invoice\s*(?:date|number|no\.?|#)|inv\.?\s*(?:date|no\.?)|gst(?:in)?(?:\s*(?:number|no\.?))?|purchase\s*order|p\.?\s*o\.?\s*(?:no\.?|number)|total\s*(?:amount)?|grand\s*total)\b/i;

export function extractVendorName(text) {
  const labeled = text.match(
    /(?:vendor(?:\s*name)?|supplier(?:\s*name)?|seller|billed\s*by|issued\s*by)\s*[:\-][ \t]*([^\n\r]{2,120})|(?:vendor(?:\s*name)?|supplier(?:\s*name)?|seller|billed\s*by|issued\s*by)\s*[:\-][ \t]*\n[ \t]*([^\n\r]{2,120})/i,
  );
  if (!labeled) return null;
  const raw = labeled[1] || labeled[2];
  const name = raw
    .split(STOP_LABELS)[0]
    .trim()
    .replace(/[,:\-|]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (name.length < 2) return null;
  if (/^(invoice|date|gst|gstin|total|amount|po|purchase)\b/i.test(name)) return null;
  return name;
}
