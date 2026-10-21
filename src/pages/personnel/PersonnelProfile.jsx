import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { formatDate, formatCurrency, formatDuration } from '@/utils/formatters';
import { Edit, ArrowLeft, ClipboardList, Wallet, Clock, AlertCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PersonnelStatusBadge from '@/components/personnel/PersonnelStatusBadge';
import TaskStatusBadge from '@/components/personnel/TaskStatusBadge';
import SalaryStatusBadge from '@/components/personnel/SalaryStatusBadge';
import PersonnelStatusDialog from './PersonnelStatusDialog';
import PersonnelFormDialog from './PersonnelFormDialog';

export default function PersonnelProfile({ self = false }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const url = self ? '/personnel/me' : (id ? `/personnel/${id}` : null);
    const { data, loading, error, refetch } = useFetch(url);

    const [showEdit, setShowEdit] = useState(false);
    const [showStatus, setShowStatus] = useState(false);

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading profile…</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
    if (!data) return null;

    const { personnel, statusHistory, tasks, salaryPayments } = data;
    const workedHours = personnel.totalHoursWorkedLast30Days || 0;

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            {!self && (
                <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2">
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back
                </Button>
            )}

            {/* Header card */}
            <div className="bg-white rounded-xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row items-start gap-6">
                    <div className="h-20 w-20 rounded-full bg-linear-to-br from-primary-100 to-primary-200 flex items-center justify-center shrink-0 overflow-hidden">
                        {personnel.profilePictureUrl ? (
                            <img src={personnel.profilePictureUrl} alt={personnel.name}
                                 className="h-full w-full object-cover" />
                        ) : (
                            <span className="text-2xl font-bold text-primary-700">
                                {personnel.name?.charAt(0).toUpperCase()}
                            </span>
                        )}
                    </div>
                    <div className="flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">{personnel.name}</h1>
                                <p className="text-sm text-gray-500 mt-1">{personnel.email || '—'}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <PersonnelStatusBadge status={personnel.status} />
                                {!self && (
                                    <>
                                        <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                                            <Edit className="h-4 w-4 mr-1" /> Edit
                                        </Button>
                                        <Button size="sm" onClick={() => setShowStatus(true)}
                                                className="bg-primary-600 hover:bg-primary-700">
                                            Change Status
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                            <div>
                                <p className="text-xs text-gray-500 uppercase font-semibold">Department</p>
                                <p className="text-sm font-medium mt-1">{personnel.department?.replace(/_/g, ' ') || '—'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase font-semibold">Employment</p>
                                <p className="text-sm font-medium mt-1">{personnel.dateOfEmployment ? formatDate(personnel.dateOfEmployment) : '—'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase font-semibold">National ID</p>
                                <p className="text-sm font-medium mt-1">{personnel.nationalId || '—'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase font-semibold">Hours (30 days)</p>
                                <p className="text-sm font-medium mt-1">{workedHours.toFixed(1)} h</p>
                            </div>
                        </div>

                        {personnel.status === 'ON_LEAVE' && personnel.statusExpiration && (
                            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
                                <Clock className="inline h-4 w-4 mr-1" />
                                On leave until <strong>{formatDate(personnel.statusExpiration)}</strong>
                            </div>
                        )}
                        {personnel.status === 'SUSPENDED' && personnel.suspensionDuration && (
                            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900">
                                <AlertCircle className="inline h-4 w-4 mr-1" />
                                Suspended for <strong>{formatDuration(personnel.suspensionDuration)}</strong>
                                {personnel.statusExpiration && <> (until {formatDate(personnel.statusExpiration)})</>}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="tasks">
                <TabsList>
                    <TabsTrigger value="tasks"><ClipboardList className="h-4 w-4 mr-1" /> Tasks ({tasks?.length || 0})</TabsTrigger>
                    {!self && (
                        <TabsTrigger value="salaries"><Wallet className="h-4 w-4 mr-1" /> Salaries ({salaryPayments?.length || 0})</TabsTrigger>
                    )}
                    <TabsTrigger value="history"><Clock className="h-4 w-4 mr-1" /> Status History</TabsTrigger>
                </TabsList>

                <TabsContent value="tasks" className="mt-4">
                    <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Task</TableHead>
                                    <TableHead>Deadline</TableHead>
                                    <TableHead>Hours</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Created</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!tasks || tasks.length === 0 ? (
                                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No tasks yet</TableCell></TableRow>
                                ) : tasks.map(t => (
                                    <TableRow key={t.id}>
                                        <TableCell className="font-medium">{t.title}</TableCell>
                                        <TableCell className="text-sm">{formatDate(t.deadline)}</TableCell>
                                        <TableCell className="text-sm">
                                            {t.actualHours?.toFixed(1) || '0'} / {t.expectedHours || '—'} h
                                        </TableCell>
                                        <TableCell><TaskStatusBadge status={t.status} isValidated={t.isValidated} /></TableCell>
                                        <TableCell className="text-right text-sm text-gray-500">{formatDate(t.createdAt)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TabsContent>

                {!self && (
                    <TabsContent value="salaries" className="mt-4">
                        <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Payment Date</TableHead>
                                        <TableHead>Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Reference</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {!salaryPayments || salaryPayments.length === 0 ? (
                                        <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No salary payments yet</TableCell></TableRow>
                                    ) : salaryPayments.map(s => (
                                        <TableRow key={s.id}>
                                            <TableCell className="text-sm">{formatDate(s.paymentDate)}</TableCell>
                                            <TableCell className="text-sm font-semibold">{formatCurrency(s.amount)}</TableCell>
                                            <TableCell><SalaryStatusBadge status={s.status} /></TableCell>
                                            <TableCell className="text-right text-sm text-gray-500 font-mono">{s.paymentReference}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </TabsContent>
                )}

                <TabsContent value="history" className="mt-4">
                    <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Start</TableHead>
                                    <TableHead>End</TableHead>
                                    <TableHead>Duration</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!statusHistory || statusHistory.length === 0 ? (
                                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No history</TableCell></TableRow>
                                ) : statusHistory.map((h, i) => (
                                    <TableRow key={i}>
                                        <TableCell><PersonnelStatusBadge status={h.status} /></TableCell>
                                        <TableCell className="text-sm">{formatDate(h.startTimestamp)}</TableCell>
                                        <TableCell className="text-sm">{h.endTimestamp ? formatDate(h.endTimestamp) : <Badge variant="secondary">Current</Badge>}</TableCell>
                                        <TableCell className="text-sm text-gray-500">{formatDuration(h.actualDuration) || '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TabsContent>
            </Tabs>

            {showEdit && (
                <PersonnelFormDialog
                    open={showEdit}
                    onClose={() => setShowEdit(false)}
                    personnel={personnel}
                    onSaved={() => { refetch(); setShowEdit(false); }}
                />
            )}
            {showStatus && (
                <PersonnelStatusDialog
                    open={showStatus}
                    onClose={() => setShowStatus(false)}
                    personnelId={personnel.id}
                    currentStatus={personnel.status}
                    onSaved={() => { refetch(); setShowStatus(false); }}
                />
            )}
        </div>
    );
}