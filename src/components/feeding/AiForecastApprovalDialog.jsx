import { CheckCircle2, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/utils/formatters';

export default function AiForecastApprovalDialog({ open, forecast, onClose, onConfirm, submitting }) {
    if (!forecast) return null;
    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Approve AI Forecast
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-3 pt-2 text-sm">
                    <p className="text-muted-foreground">
                        Approving marks this AI proposal as accepted for further use (e.g. formulation creation and feed production).
                        It does <strong>not</strong> create a production order — that's a separate step.
                    </p>
                    <div className="rounded-md border bg-muted/30 p-3 space-y-1 text-xs">
                        <div><span className="text-muted-foreground">Species:</span> <strong>{forecast.species}</strong></div>
                        <div><span className="text-muted-foreground">Target:</span> <strong>{formatNumber(forecast.targetQuantityKg, { maximumFractionDigits: 2 })} kg</strong></div>
                        {forecast.model && (
                            <div>
                                <span className="text-muted-foreground">Model:</span>{' '}
                                <span className="font-mono">{forecast.provider} / {forecast.model}</span>
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button
                        onClick={onConfirm}
                        disabled={submitting}
                        className="bg-emerald-600 hover:bg-emerald-700"
                    >
                        {submitting && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                        {submitting ? 'Approving…' : 'Approve'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}