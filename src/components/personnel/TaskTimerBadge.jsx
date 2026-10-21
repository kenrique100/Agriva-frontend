import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export default function TaskTimerBadge({ startTime }) {
    const [elapsed, setElapsed] = useState('');

    useEffect(() => {
        if (!startTime) return;
        const start = new Date(startTime).getTime();
        const tick = () => {
            const diff = Math.max(0, Date.now() - start);
            const m = Math.floor(diff / 60000);
            const h = Math.floor(m / 60);
            const rem = m % 60;
            setElapsed(h > 0 ? `${h}h ${rem}m` : `${m}m`);
        };
        tick();
        const interval = setInterval(tick, 30000);
        return () => clearInterval(interval);
    }, [startTime]);

    if (!startTime || !elapsed) return null;

    return (
        <div className="flex items-center gap-1 text-xs font-medium text-blue-600 mt-1">
            <Clock className="h-3 w-3 animate-pulse" /> {elapsed} running
        </div>
    );
}