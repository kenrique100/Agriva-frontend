import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForecast } from '@/hooks/useForecasts.js';
import { formatDate, formatDateTime } from '@/utils/formatters.js';
import {
    ArrowLeft, Calculator, AlertTriangle, Layers,
} from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';

const fmtNumber = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) => (v == null ? '—' : `${Number(v).toLocaleString()} kg`);
const fmtDecimal = (v) => (v == null ? '—' : Number(v).toFixed(4));

export default function ForecastDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: forecast, loading, error } = useForecast(id);

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading forecast…</div>;
    }

    if (error) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Forecast not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {error || 'The forecast may have been deleted or belongs to another farm.'}
                        </p>
                        <Link to="/feeding/forecasts" className="inline-block mt-4">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Forecasts
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    if (!forecast) return null;

    const stages = forecast.stages || [];

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/feeding/forecasts')}
                className="-ml-2"
            >
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Forecasts
            </Button>

            {/* Header card */}
            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <Calculator className="h-6 w-6 text-primary-600" />
                            <h1 className="text-2xl font-bold tracking-tight">Forecast</h1>
                            <Badge variant="outline" className="font-mono text-xs ml-2">
                                {forecast.species}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Created {formatDateTime(forecast.createdAt)} ·{' '}
                            Algorithm <span className="font-mono text-xs">{forecast.algorithmVersion}</span>
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Head Count</p>
                        <p className="text-lg font-bold mt-1">{fmtNumber(forecast.numberOfHead)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Initial → Target</p>
                        <p className="text-lg font-bold mt-1">
                            {fmtWeight(forecast.initialWeightKg)} → {fmtWeight(forecast.targetWeightKg)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Feed</p>
                        <p className="text-lg font-bold mt-1 text-primary-700">{fmtWeight(forecast.totalFeedKg)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Duration</p>
                        <p className="text-lg font-bold mt-1">{fmtNumber(forecast.totalDays)} days</p>
                    </div>
                </div>

                {(forecast.waterTemperatureC != null || forecast.targetCpValue != null) && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t">
                        {forecast.waterTemperatureC != null && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Water Temp</p>
                                <p className="text-sm font-medium mt-1">{fmtDecimal(forecast.waterTemperatureC)} °C</p>
                            </div>
                        )}
                        {forecast.targetCpValue != null && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Target CP</p>
                                <p className="text-sm font-medium mt-1">{fmtDecimal(forecast.targetCpValue)} %</p>
                            </div>
                        )}
                    </div>
                )}

                <div className="mt-4 pt-4 border-t">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Average Daily Feed</p>
                    <p className="text-sm font-medium mt-1">{fmtWeight(forecast.averageDailyFeedKg)} / day</p>
                </div>
            </div>

            {/* Stages table */}
            <Card className="border-0 shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="h-5 w-5 text-muted-foreground" />
                        Growth Stages ({stages.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12">#</TableHead>
                                    <TableHead>Stage</TableHead>
                                    <TableHead>Start → End Weight</TableHead>
                                    <TableHead className="text-right">Days</TableHead>
                                    <TableHead className="text-right">Feed Consumed</TableHead>
                                    <TableHead className="text-right">Daily Feed</TableHead>
                                    <TableHead className="text-right">Feeds / Day</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {stages.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                            No stages recorded for this forecast.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    stages.map((s, i) => (
                                        <TableRow key={s.stageIndex ?? i}>
                                            <TableCell className="text-muted-foreground text-sm">
                                                {(s.stageIndex ?? i) + 1}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="font-mono text-xs">
                                                    {s.stageName || '—'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {fmtWeight(s.startWeightKg)} → {fmtWeight(s.endWeightKg)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm">{fmtNumber(s.daysInStage)}</TableCell>
                                            <TableCell className="text-right text-sm font-medium">
                                                {fmtWeight(s.feedConsumedKg)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm">
                                                {fmtWeight(s.dailyFeedRequirementKg)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm">
                                                {fmtNumber(s.feedingTimesPerDay)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}