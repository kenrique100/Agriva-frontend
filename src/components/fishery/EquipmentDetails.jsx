import { formatCurrency, formatDate, formatNumber } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Wrench } from 'lucide-react';
import EquipmentStatusBadge, { daysUntilService } from './EquipmentStatusBadge';

const fmtMonths = (m) => {
    if (m == null) return '—';
    if (m < 12) return `${m} month${m === 1 ? '' : 's'}`;
    const years = m / 12;
    return Number.isInteger(years) ? `${years} year${years === 1 ? '' : 's'}` : `${m} months`;
};

const computeMonthlyDepreciation = (equipment) => {
    if (
        equipment.purchaseCost == null ||
        equipment.depreciationMonths == null ||
        Number(equipment.depreciationMonths) <= 0
    ) return null;
    return Number(equipment.purchaseCost) / Number(equipment.depreciationMonths);
};

const computeBookValue = (equipment) => {
    if (
        equipment.purchaseCost == null ||
        !equipment.purchaseDate ||
        equipment.depreciationMonths == null ||
        Number(equipment.depreciationMonths) <= 0
    ) return null;
    const purchase = new Date(`${String(equipment.purchaseDate).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(purchase.getTime())) return null;
    const now = new Date();
    const monthsElapsed =
        (now.getFullYear() - purchase.getFullYear()) * 12 +
        (now.getMonth() - purchase.getMonth());
    const monthly = computeMonthlyDepreciation(equipment);
    if (monthly == null) return null;
    const book = Number(equipment.purchaseCost) - monthly * Math.max(0, monthsElapsed);
    return Math.max(0, book);
};

export default function EquipmentDetails({ open, onClose, equipment, pondName }) {
    if (!equipment) return null;

    const monthly = computeMonthlyDepreciation(equipment);
    const book = computeBookValue(equipment);
    const days = daysUntilService(equipment.nextServiceOn);
    const currency = equipment.purchaseCurrency || 'XAF';

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Wrench className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="break-words">{equipment.name}</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-4 py-2 text-sm">
                    <div className="col-span-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {equipment.equipmentType}
                        </span>
                        <EquipmentStatusBadge nextServiceOn={equipment.nextServiceOn} />
                    </div>

                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Pond</p>
                        <p className="font-medium">
                            {equipment.pondId ? (pondName || 'Pond') : 'Farm-wide'}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Power</p>
                        <p className="font-medium">
                            {equipment.powerKw != null
                                ? `${formatNumber(equipment.powerKw, { maximumFractionDigits: 2 })} kW`
                                : '—'}
                        </p>
                    </div>

                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Purchase cost</p>
                        <p className="font-medium">
                            {equipment.purchaseCost != null
                                ? formatCurrency(equipment.purchaseCost, currency)
                                : '—'}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Purchase date</p>
                        <p className="font-medium">
                            {equipment.purchaseDate ? formatDate(equipment.purchaseDate) : '—'}
                        </p>
                    </div>

                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Depreciation</p>
                        <p className="font-medium">{fmtMonths(equipment.depreciationMonths)}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Monthly dep.</p>
                        <p className="font-medium">
                            {monthly != null ? formatCurrency(monthly, currency) : '—'}
                        </p>
                    </div>

                    {book != null && (
                        <div className="col-span-2">
                            <p className="text-muted-foreground text-xs uppercase font-semibold">Estimated book value</p>
                            <p className="font-medium">{formatCurrency(book, currency)}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                Linear depreciation over {equipment.depreciationMonths} months from {formatDate(equipment.purchaseDate)}
                            </p>
                        </div>
                    )}

                    <div className="col-span-2">
                        <p className="text-muted-foreground text-xs uppercase font-semibold">Next service</p>
                        {equipment.nextServiceOn ? (
                            <div className="flex items-center gap-2 flex-wrap mt-1">
                                <span className="font-medium">{formatDate(equipment.nextServiceOn)}</span>
                                {days != null && (
                                    <span className="text-xs text-muted-foreground">
                                        ({days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'today' : `in ${days}d`})
                                    </span>
                                )}
                            </div>
                        ) : (
                            <p className="text-muted-foreground italic">No service scheduled</p>
                        )}
                    </div>

                    <div className="col-span-2 border-t pt-3 mt-1">
                        <p className="text-xs text-muted-foreground">
                            Added {equipment.createdAt ? formatDate(equipment.createdAt) : '—'}
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}