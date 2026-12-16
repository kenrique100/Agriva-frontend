import { formatDate, formatDateTime, formatCurrency } from '@/utils/formatters';
import { FlaskConical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import TimelineList, { TimelineRow } from './TimelineList';

const TYPE_LABELS = {
    LIME: 'Lime',
    SALT: 'Salt',
    POTASSIUM_PERMANGANATE: 'Potassium permanganate',
    CHLORINE: 'Chlorine',
    PROBIOTIC: 'Probiotic',
    HERBICIDE: 'Herbicide',
    OTHER: 'Other',
};

const typeLabel = (t) => TYPE_LABELS[t] || t || 'Treatment';

const fmtDose = (t) => {
    if (t.dose == null) return null;
    const unit = t.doseUnit ? ` ${t.doseUnit}` : '';
    return `${Number(t.dose).toLocaleString(undefined, { maximumFractionDigits: 4 })}${unit}`;
};

export default function WaterTreatmentHistory({
                                                  treatments,
                                                  loading,
                                                  error,
                                                  isMaster,
                                                  onVoid,
                                              }) {
    return (
        <TimelineList
            items={treatments}
            loading={loading}
            error={error}
            emptyIcon={FlaskConical}
            emptyTitle="No water treatments yet"
            emptyDescription={
                isMaster
                    ? 'Record the first water treatment to track applications and withdrawals.'
                    : 'No water treatments recorded for this pond yet.'
            }
            renderItem={(t) => {
                const isVoid = t.voided === true;

                const metaParts = [];
                const doseStr = fmtDose(t);
                if (doseStr) metaParts.push(doseStr);
                if (t.purpose) metaParts.push(t.purpose);
                if (t.costAmount != null) {
                    metaParts.push(formatCurrency(t.costAmount, t.costCurrency));
                }

                return (
                    <TimelineRow
                        dotClass={
                            isVoid
                                ? 'bg-gray-300'
                                : t.inWithdrawal
                                    ? 'bg-red-500'
                                    : 'bg-blue-500'
                        }
                        title={
                            <span
                                className={`block break-words ${isVoid ? 'line-through opacity-60' : ''}`}
                            >
                                {typeLabel(t.treatmentType)}
                                {t.productName ? ` · ${t.productName}` : ''}
                            </span>
                        }
                        subtitle={
                            <span className="flex flex-col gap-0.5 min-w-0">
                                <span className="text-xs">{formatDateTime(t.appliedAt)}</span>
                                {metaParts.length > 0 && (
                                    <span className="text-xs text-muted-foreground break-words">
                                        {metaParts.join(' · ')}
                                    </span>
                                )}
                            </span>
                        }
                        chip={
                            isVoid ? (
                                <Badge variant="outline" className="text-[10px]">VOIDED</Badge>
                            ) : t.inWithdrawal ? (
                                <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs whitespace-nowrap">
                                    Until {formatDate(t.withdrawalEndsAt)}
                                </Badge>
                            ) : t.withdrawalEndsAt ? (
                                <Badge variant="outline" className="text-[10px] whitespace-nowrap">
                                    Ended {formatDate(t.withdrawalEndsAt)}
                                </Badge>
                            ) : null
                        }
                        actions={
                            isMaster && !isVoid ? (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-600 shrink-0"
                                    onClick={() => onVoid(t)}
                                >
                                    Void
                                </Button>
                            ) : null
                        }
                    />
                );
            }}
        />
    );
}