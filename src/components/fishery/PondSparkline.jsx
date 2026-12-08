import { LineChart, Line, ResponsiveContainer } from 'recharts';

/**
 * Tiny weight-trend sparkline. Renders a neutral placeholder when
 * fewer than 2 data points are present (backend sampleHistory not wired yet).
 *
 * @param {Array<{ date: string, weightG: number }>} data
 * @param {string} color — stroke colour
 * @param {number} height — pixels
 */
export default function PondSparkline({ data, color = '#16a34a', height = 40 }) {
    if (!Array.isArray(data) || data.length < 2) {
        return (
            <div
                className="flex items-center justify-center text-[10px] text-muted-foreground"
                style={{ height }}
            >
                No trend yet
            </div>
        );
    }
    return (
        <div style={{ height }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                    <Line
                        type="monotone"
                        dataKey="weightG"
                        stroke={color}
                        strokeWidth={1.5}
                        dot={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}