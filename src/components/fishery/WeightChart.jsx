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
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-600 sm:p-6">
                <p className="font-semibold text-slate-800">Growth trend will appear here</p><p className="mt-1 leading-5">Record at least two samples for the same species to see average weight changes over time.</p>
            </div>
        );
    }

    return (
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div><h3 className="text-sm font-semibold text-slate-900">Average weight trend</h3><p className="mt-1 text-xs text-slate-500">Track sample weight by species over time.</p></div>
                <div className="inline-flex w-fit rounded-lg bg-slate-100 p-1">
                    <Button variant={view === 'chart' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('chart')} aria-pressed={view === 'chart'}>Chart</Button>
                    <Button variant={view === 'table' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('table')} aria-pressed={view === 'table'}>Table</Button>
                </div>
            </div>

            {view === 'chart' ? (
                <div className="h-64 min-w-0 sm:h-72" role="img" aria-label="Average weight trend chart">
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
                <div className="overflow-x-auto rounded-xl border border-slate-200">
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
        </section>
    );
}