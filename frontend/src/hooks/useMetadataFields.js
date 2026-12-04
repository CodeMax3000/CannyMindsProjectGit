import { useCallback, useEffect, useState } from 'react';
import {
  createMetadataField,
  deleteMetadataField,
  listMetadataFields,
  updateMetadataField,
} from '../api/metadataFields.api.js';

export function useMetadataFields(documentTypeId) {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!documentTypeId) {
      setFields([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setFields(await listMetadataFields(documentTypeId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [documentTypeId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const createField = async (payload) => {
    const created = await createMetadataField(documentTypeId, payload);
    await reload();
    return created;
  };

  const updateField = async (id, payload) => {
    const updated = await updateMetadataField(id, payload);
    await reload();
    return updated;
  };

  const removeField = async (id) => {
    await deleteMetadataField(id);
    await reload();
  };

  return { fields, loading, error, reload, createField, updateField, removeField };
}
