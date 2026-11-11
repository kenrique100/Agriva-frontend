import { Warehouse, RefreshCw, PackageX, PackageCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/utils/formatters';

/**
 * Farm feed store balance card.
 * Thresholds mirror the backend alert in application.properties:
 *   < 100 kg   → low warning
 *   = 0 kg     → empty
 */
export default function FeedStoreCard({ store, loading, error, onRefresh }) {
    if (error) {
        return (
            <Card className="border-0 shadow-sm">
                <CardContent className="p-5 text-sm text-red-600">
                    Could not load feed store: {error}
                </CardContent>
            </Card>
        );
    }

    const qty     = Number(store?.quantityOnHandKg ?? 0);
    const bagSize = Number(store?.bagSizeKg ?? 50);
    const bags    = Number(store?.fullBags ?? 0);
    const rem     = Number(store?.remainderKg ?? 0);
    const updated = store?.lastUpdatedAt;

    // Colour banding — same thresholds the alerting layer uses.
    let tone = 'from-emerald-50 to-emerald-100/40 border-emerald-200';
    let iconTone = 'text-emerald-600';
    let iconBg = 'bg-emerald-100';
    let Icon = PackageCheck;
    if (qty === 0) {
        tone = 'from-red-50 to-red-100/40 border-red-200';
        iconTone = 'text-red-600';
        iconBg = 'bg-red-100';
        Icon = PackageX;
    } else if (qty < 100) {
        tone = 'from-amber-50 to-amber-100/40 border-amber-200';
        iconTone = 'text-amber-600';
        iconBg = 'bg-amber-100';
    }

    return (
        <Card className={`border shadow-sm bg-gradient-to-br ${tone}`}>
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                        <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                            <Warehouse className={`h-6 w-6 ${iconTone}`} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Farm Feed Store
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-3xl font-extrabold tracking-tight">
                                    {qty.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                                </span>
                                <span className="text-sm text-muted-foreground">kg on hand</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                    <Icon className={`h-3.5 w-3.5 ${iconTone}`} />
                                    {bags} bag{bags === 1 ? '' : 's'} × {bagSize} kg
                                </span>
                                {rem > 0 && (
                                    <span className="font-medium">+ {rem.toLocaleString()} kg bulk</span>
                                )}
                                {updated && (
                                    <span>· updated {formatDateTime(updated)}</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {onRefresh && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onRefresh}
                            disabled={loading}
                            title="Refresh store balance"
                        >
                            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}