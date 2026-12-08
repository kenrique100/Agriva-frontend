import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatDate } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const COLORS = ['#16a34a', '#0ea5e9', '#7c3aed', '#e89f16'];

/**
 * Weight-over-time chart with a table fallback. Data is grouped by species.
 * @param {Array<{ species, averageWeightG, sampledAt }>} samples
 */
export default function WeightChart({ samples = [] }) {
    const [view, setView] = useState('chart'); // 'chart' | 'table'

    const { series, species } = useMemo(() => {
        const grouped = new Map();
        for (const s of samples) {
            const key = s.species || 'Unknown';
            if (!grouped.has(key)) grouped.set(key, []);
            grouped.get(key).push({
                date: s.sampledAt,
                weightG: Number(s.averageWeightG),
            });
        }
        const speciesList = Array.from(grouped.keys());
        // Build aligned row-per-date map for recharts
        const dates = Array.from(new Set(samples.map((s) => s.sampledAt))).sort();
        const series = dates.map((d) => {
            const row = { date: d };
            for (const sp of speciesList) {
                const hit = grouped.get(sp).find((x) => x.date === d);
                if (hit) row[sp] = hit.weightG;
            }
            return row;
        });
        return { series, species: speciesList };
    }, [samples]);

    if (!samples || samples.length < 2) {
        return (
            <div className="rounded-xl border bg-white p-5 text-sm text-muted-foreground">
                Not enough samples for a trend yet — record at least 2 samples.
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl border shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-gray-900">Average weight trend</h3>
                <Button variant="ghost" size="sm" onClick={() => setView(view === 'chart' ? 'table' : 'chart')}>
                    {view === 'chart' ? 'View as table' : 'View as chart'}
                </Button>
            </div>

            {view === 'chart' ? (
                <div className="h-64" role="img" aria-label="Average weight trend chart">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                            <XAxis dataKey="date" tickFormatter={(v) => formatDate(v)} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                            <YAxis tickFormatter={(v) => `${v} g`} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                            <Tooltip formatter={(v) => [`${Number(v).toLocaleString()} g`]} labelFormatter={(v) => formatDate(v)} />
                            <Legend />
                            {species.map((sp, i) => (
                                <Line
                                    key={sp}
                                    type="monotone"
                                    dataKey={sp}
                                    stroke={COLORS[i % COLORS.length]}
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                    connectNulls
                                />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <div className="rounded-md border overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                {species.map((sp) => <TableHead key={sp} className="text-right">{sp} (g)</TableHead>)}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {series.map((row) => (
                                <TableRow key={row.date}>
                                    <TableCell className="text-sm whitespace-nowrap">{formatDate(row.date)}</TableCell>
                                    {species.map((sp) => (
                                        <TableCell key={sp} className="text-right tabular-nums text-sm">
                                            {row[sp] != null ? Number(row[sp]).toLocaleString() : '—'}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}