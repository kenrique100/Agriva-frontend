import { useState, useEffect } from 'react';
import api from '@/services/api';

export function usePondStockSummaries(ponds) {
    const [summaries, setSummaries] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!ponds?.length) { setSummaries({}); return; }

        let cancelled = false;
        setLoading(true);

        Promise.all(
            ponds.map((p) =>
                api.get(`/fishery/ponds/${p.id}`)
                    .then((r) => [p.id, r.data?.stock || null])
                    .catch(() => [p.id, null])
            )
        ).then((entries) => {
            if (!cancelled) {
                setSummaries(Object.fromEntries(entries));
                setLoading(false);
            }
        });

        return () => { cancelled = true; };
    }, [ponds]);

    return { summaries, loading };
}

export function usePoultryHouseSummaries(houses) {
    const [summaries, setSummaries] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!houses?.length) { setSummaries({}); return; }

        let cancelled = false;
        setLoading(true);

        Promise.all(
            houses.map((h) =>
                api.get(`/poultry/houses/${h.id}`)
                    .then((r) => [h.id, r.data?.batches || null])
                    .catch(() => [h.id, null])
            )
        ).then((entries) => {
            if (!cancelled) {
                setSummaries(Object.fromEntries(entries));
                setLoading(false);
            }
        });

        return () => { cancelled = true; };
    }, [houses]);

    return { summaries, loading };
}