import { useEffect, useState } from 'react';
import { fetchOfficialFormationDetail } from '../lib/api';

/**
 * Hook reusable untuk mengambil detail formasi resmi (`jobdesc` & `persyaratan`)
 * dengan pembatalan otomatis saat komponen ditutup atau item berganti.
 */
export function useFormationDetail(formation, enabled = true) {
  const [state, setState] = useState({ data: null, loading: false });

  useEffect(() => {
    if (!enabled || !formation?.eventId || !formation?.id) {
      setState({ data: null, loading: false });
      return undefined;
    }

    const controller = new AbortController();
    setState({ data: null, loading: true });

    fetchOfficialFormationDetail(formation.eventId, formation.id, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data, loading: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ data: null, loading: false });
        }
      });

    return () => controller.abort();
  }, [enabled, formation?.eventId, formation?.id]);

  return state;
}
