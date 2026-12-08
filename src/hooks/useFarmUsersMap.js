import { useEffect, useState } from 'react';
import api from '@/services/api';

const cache = new Map();

export function useFarmUsersMap(farmId) {
    const [map, setMap] = useState(() => (farmId ? cache.get(farmId) || new Map() : new Map()));

    useEffect(() => {
        if (!farmId) return;
        if (cache.has(farmId)) {
            setMap(cache.get(farmId));
            return;
        }
        let cancelled = false;
        api.get('/users/farm/users')
            .then((res) => {
                if (cancelled) return;
                const users = res.data?.content || res.data || [];
                const built = new Map();
                for (const u of users) {
                    const id = u.id || u.userId;
                    const name = u.personnelName || u.username || u.email || 'User';
                    if (id) built.set(id, name);
                }
                cache.set(farmId, built);
                setMap(built);
            })
            .catch(() => { /* keep empty map - UserName will fall back */ });
        return () => { cancelled = true; };
    }, [farmId]);

    return map;
}