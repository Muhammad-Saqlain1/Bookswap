//// Data load karne aur actions chalane ke liye
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

// Loads data and reloads it after every successful change.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

//commponet load hone ka bad ka action 
  useEffect(() => {
    let active = true;//agr user active to data load wrna save na kro.
    api(path)//
      .then((result) => active && setData(result))
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [path, version]);

  // Sends a change,  version ko update kro data reloads.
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

  // Purana error message saaf karne ke liye
  return { data, error, setError, run };
}
