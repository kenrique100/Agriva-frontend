import { useEffect, useState } from 'react';
import api from '@/services/api.js';

/**
 * Renders an <img> for a protected file served by /api/v1/files/*.
 * The browser's <img src> cannot attach the Authorization header, so we
 * fetch the bytes with axios (which does attach it) and swap in a blob: URL.
 */
export default function ProtectedImage({ src, alt, className, fallback }) {
    const [url, setUrl] = useState(null);

    useEffect(() => {
        if (!src) { setUrl(null); return; }
        let cancelled = false;

        (async () => {
            try {
                const path = src.startsWith('/api/v1')
                    ? src.replace(/^\/api\/v1/, '')
                    : src;
                const res = await api.get(path, { responseType: 'blob' });
                if (!cancelled) setUrl(window.URL.createObjectURL(res.data));
            } catch {
                if (!cancelled) setUrl(null);
            }
        })();

        return () => { cancelled = true; };
    }, [src]);

    useEffect(() => () => { if (url) window.URL.revokeObjectURL(url); }, [url]);

    if (!url) return fallback ?? null;
    return <img src={url} alt={alt} className={className} />;
}