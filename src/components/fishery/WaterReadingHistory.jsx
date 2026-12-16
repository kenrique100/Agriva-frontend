import { formatDateTime } from '@/utils/formatters';
import { Droplet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import TimelineList, { TimelineRow } from './TimelineList';
import StatusChip from './StatusChip';

const PARAM_META = {
    TEMPERATURE:      { label: 'Temp',  unit: '°C',   key: 'temperatureC' },
    DISSOLVED_OXYGEN: { label: 'DO',    unit: 'mg/L', key: 'dissolvedOxygenMgL' },
    PH:               { label: 'pH',    unit: '',     key: 'ph' },
    AMMONIA:          { label: 'NH₃',   unit: 'mg/L', key: 'ammoniaMgL' },
    NITRITE:          { label: 'NO₂',   unit: 'mg/L', key: 'nitriteMgL' },
    NITRATE:          { label: 'NO₃',   unit: 'mg/L', key: 'nitrateMgL' },
    ALKALINITY:       { label: 'Alk',   unit: 'mg/L', key: 'alkalinityMgL' },
    HARDNESS:         { label: 'Hard',  unit: 'mg/L', key: 'hardnessMgL' },
    SALINITY:         { label: 'Sal',   unit: 'ppt',  key: 'salinityPpt' },
    TURBIDITY:        { label: 'Turb',  unit: 'NTU',  key: 'turbidityNtu' },
};

const STATUS_DOT = {
    OPTIMAL:  'bg-emerald-500',
    WARNING:  'bg-amber-500',
    CRITICAL: 'bg-red-500',
    UNKNOWN:  'bg-gray-400',
};

const dotFor = (status) => STATUS_DOT[String(status || 'UNKNOWN').toUpperCase()] || STATUS_DOT.UNKNOWN;

const SESSION_LABELS = {
    MORNING: 'Morning', AFTERNOON: 'Afternoon', EVENING: 'Evening', NIGHT: 'Night',
};

const fmtVal = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 3 });

function ReadingParams({ reading }) {
    const perParam = reading.perParameterStatus || {};
    const present = Object.entries(PARAM_META)
        .map(([param, meta]) => ({ param, meta, value: reading[meta.key] }))
        .filter(({ value }) => value != null);

    if (present.length === 0) {
        return <span className="text-xs text-muted-foreground italic">No measurements</span>;
    }

    return (
        <span className="flex flex-wrap gap-1.5 mt-1">
            {present.map(({ param, meta, value }) => {
                const s = perParam[param] || 'UNKNOWN';
                return (
                    <span
                        key={param}
                        className="inline-flex items-center gap-1 rounded-md border bg-white px-1.5 py-0.5 text-[11px]"
                        title={`${param}: ${s}`}
                    >
                        <span className={`inline-block h-1.5 w-1.5 rounded-full ${dotFor(s)}`} />
                        <span className="text-muted-foreground">{meta.label}</span>
                        <span className="font-mono font-medium">
                            {fmtVal(value)}{meta.unit ? ` ${meta.unit}` : ''}
                        </span>
                    </span>
                );
            })}
        </span>
    );
}

export default function WaterReadingHistory({
                                                readings,
                                                loading,
                                                error,
                                                isMaster,
                                                onVoid,
                                            }) {
    return (
        <TimelineList
            items={readings}
            loading={loading}
            error={error}
            emptyIcon={Droplet}
            emptyTitle="No water readings yet"
            emptyDescription={
                isMaster
                    ? 'Record the first reading to start tracking water quality.'
                    : 'No readings recorded for this pond yet.'
            }
            renderItem={(r) => {
                const isVoid = r.voided === true;
                return (
                    <TimelineRow
                        dotClass={isVoid ? 'bg-gray-300' : dotFor(r.status)}
                        title={
                            <span className={`flex items-center gap-2 flex-wrap ${isVoid ? 'line-through opacity-60' : ''}`}>
                                <span>{formatDateTime(r.measuredAt)}</span>
                                {r.session && (
                                    <Badge variant="outline" className="text-[10px] font-normal">
                                        {SESSION_LABELS[r.session] || r.session}
                                    </Badge>
                                )}
                            </span>
                        }
                        subtitle={<ReadingParams reading={r} />}
                        chip={<StatusChip status={r.status} />}
                        actions={
                            isVoid ? (
                                <Badge variant="outline" className="text-[10px]">VOIDED</Badge>
                            ) : isMaster ? (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-600"
                                    onClick={() => onVoid(r)}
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