import { useEffect, useState } from 'react';
import { Calendar, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { todayLocal } from '@/utils/dates';

const PRESETS = [
    { key: 'all',       label: 'All time' },
    { key: '7d',        label: 'Last 7 days' },
    { key: '30d',       label: 'Last 30 days' },
    { key: 'month',     label: 'This month' },
    { key: 'lastmonth', label: 'Last month' },
    { key: 'custom',    label: 'Custom' },
];

function ymd(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return ymd(d);
}

function computeRange(preset) {
    const today = todayLocal();
    if (preset === 'all') return { from: '', to: '' };
    if (preset === '7d') return { from: daysAgo(7), to: today };
    if (preset === '30d') return { from: daysAgo(30), to: today };
    if (preset === 'month') {
        const d = new Date();
        const first = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
        return { from: first, to: today };
    }
    if (preset === 'lastmonth') {
        const d = new Date();
        const firstPrev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
        const lastPrev = new Date(d.getFullYear(), d.getMonth(), 0);
        return { from: ymd(firstPrev), to: ymd(lastPrev) };
    }
    return null;
}

export default function ExportDateRangeDialog({
                                                  open,
                                                  onClose,
                                                  onConfirm,
                                                  loading = false,
                                                  title = 'Export CSV',
                                                  description = 'Choose a date range. Leave empty to export all records.',
                                              }) {
    const [preset, setPreset] = useState('all');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    useEffect(() => {
        if (open) {
            setPreset('all');
            setFrom('');
            setTo('');
        }
    }, [open]);

    const handlePreset = (key) => {
        setPreset(key);
        if (key === 'custom') return;
        const r = computeRange(key);
        if (r) {
            setFrom(r.from);
            setTo(r.to);
        }
    };

    const handleFrom = (v) => {
        setPreset('custom');
        setFrom(v);
    };

    const handleTo = (v) => {
        setPreset('custom');
        setTo(v);
    };

    const invalid = !!(from && to && from > to);
    const canConfirm = !invalid && !loading;

    const handleConfirm = () => {
        if (!canConfirm) return;
        onConfirm({ from: from || null, to: to || null });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !loading && !o && onClose()}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 pt-2">
                    <p className="text-sm text-muted-foreground">{description}</p>

                    <div className="flex flex-wrap gap-2" role="group" aria-label="Date range preset">
                        {PRESETS.map((p) => (
                            <button
                                key={p.key}
                                type="button"
                                disabled={loading}
                                aria-pressed={preset === p.key}
                                onClick={() => handlePreset(p.key)}
                                className={`px-3 h-8 rounded-full border text-xs font-medium transition ${
                                    preset === p.key
                                        ? 'bg-primary-600 text-white border-primary-600'
                                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                } disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-muted-foreground">From</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="date"
                                    className="pl-9"
                                    value={from}
                                    max={to || todayLocal()}
                                    disabled={loading}
                                    onChange={(e) => handleFrom(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-muted-foreground">To</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="date"
                                    className="pl-9"
                                    value={to}
                                    min={from}
                                    max={todayLocal()}
                                    disabled={loading}
                                    onChange={(e) => handleTo(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {invalid && (
                        <p className="text-xs text-red-600">From must be on or before To.</p>
                    )}

                    <p className="text-xs text-muted-foreground">
                        Dates are sent as ISO <code className="font-mono">yyyy-MM-dd</code> and filter rows inclusively on both bounds.
                    </p>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={!canConfirm}>
                        <Download className="h-4 w-4 mr-2" />
                        {loading ? 'Exporting…' : 'Export CSV'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}