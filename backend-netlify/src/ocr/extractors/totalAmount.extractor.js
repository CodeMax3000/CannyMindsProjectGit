const AMOUNT = '([0-9]{1,3}(?:,[0-9]{2,3})+(?:\\.\\d{1,2})?|[0-9]+(?:\\.\\d{1,2})?)';
const CURRENCY = '(?:INR|Rs\\.?|₹|USD|\\$|EUR|€|GBP|£)?';

export function extractTotalAmount(text) {
  const patterns = [
    new RegExp(
      `(?:grand\\s*total|total\\s*amount|net\\s*payable|amount\\s*payable|invoice\\s*total|total\\s*payable|balance\\s*due)\\s*(?:[:\\-]\\s*|\\s+)${CURRENCY}\\s*${AMOUNT}`,
      'i',
    ),
    new RegExp(
      `(?:^|\\n)\\s*total\\s*[:\\-]\\s*${CURRENCY}\\s*${AMOUNT}`,
      'i',
    ),
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const amount = Number(match[1].replace(/,/g, ''));
    if (Number.isFinite(amount)) return amount;
  }
  return null;
}
