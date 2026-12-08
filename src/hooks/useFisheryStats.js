import { useState, useEffect } from 'react';
import api from '@/services/api';

export function useFisheryStats() {
    const [stats, setStats] = useState({
        mortalityLast30Days: 0,
        averageWeightG: null
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        api.get('/fishery/ponds/stats')
            .then((r) => {
                if (!cancelled) {
                    setStats(r.data);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setStats({ mortalityLast30Days: 0, averageWeightG: null });
                    setLoading(false);
                }
            });

        return () => { cancelled = true; };
    }, []);

    return { stats, loading };
}