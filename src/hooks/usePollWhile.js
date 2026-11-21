import { useEffect, useRef } from 'react';

/**
 * Custom hook to poll an API conditionally.
 * @param {boolean} condition - Only polls if true.
 * @param {Function} callback - The function to call (e.g., refetch).
 * @param {number} interval - Polling interval in ms (default 5000).
 */
export function usePollWhile(condition, callback, interval = 5000) {
    const savedCallback = useRef(callback);

    useEffect(() => {
        savedCallback.current = callback;
    }, [callback]);

    useEffect(() => {
        if (!condition) return undefined;

        const tick = () => savedCallback.current();
        const id = setInterval(tick, interval);
        return () => clearInterval(id);
    }, [condition, interval]);
}