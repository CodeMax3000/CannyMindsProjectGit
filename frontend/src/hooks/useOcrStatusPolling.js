import { useEffect } from 'react';

const ACTIVE = new Set(['QUEUED', 'PROCESSING']);

export function useOcrStatusPolling(documentId, status, onTick) {
  useEffect(() => {
    if (!documentId || !ACTIVE.has(status)) return undefined;
    const timer = setInterval(onTick, 2000);
    return () => clearInterval(timer);
  }, [documentId, status, onTick]);
}
