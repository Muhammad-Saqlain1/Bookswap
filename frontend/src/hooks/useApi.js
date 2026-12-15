// Custom hook shared by screens for loading data and running actions.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

// Loads data and reloads it after every successful change.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    api(path)
      .then((result) => active && setData(result))
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [path, version]);

  // Sends a change, then bumps the version so the data reloads.
  const run = useCallback(async (target, options) => {
    setError('');
    try {
      await api(target, options);
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }, []);

  // setError lets a screen clear a stale message (for example when a dialog opens).
  return { data, error, setError, run };
}
