export function formatBytes(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

export function sourceLabel(source) {
  if (source === 'OCR') return 'OCR';
  if (source === 'USER_EDITED') return 'Edited';
  if (source === 'MANUAL') return 'Manual';
  return '';
}
