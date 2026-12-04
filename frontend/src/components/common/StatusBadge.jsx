const LABELS = {
  QUEUED: 'Queued',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
};

export function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  return <span className={`badge badge-${key}`}>{LABELS[status] || status}</span>;
}
