import { useCallback, useEffect, useState } from 'react';
import {
  createDocumentType,
  deleteDocumentType,
  listDocumentTypes,
  updateDocumentType,
} from '../api/documentTypes.api.js';

export function useDocumentTypes() {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTypes(await listDocumentTypes());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const createType = async (payload) => {
    const created = await createDocumentType(payload);
    await reload();
    return created;
  };

  const updateType = async (id, payload) => {
    const updated = await updateDocumentType(id, payload);
    await reload();
    return updated;
  };

  const removeType = async (id) => {
    await deleteDocumentType(id);
    await reload();
  };

  return { types, loading, error, reload, createType, updateType, removeType };
}
