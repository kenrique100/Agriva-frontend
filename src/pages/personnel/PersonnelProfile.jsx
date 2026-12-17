import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatCurrency, formatDuration, extractErrorMessage } from '@/utils/formatters';
import { Edit, ArrowLeft, ClipboardList, Wallet, Clock, AlertCircle, Camera, Trash2, Mail, Phone, Calendar, Briefcase, FileText, UserX } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PersonnelStatusBadge from '@/components/personnel/PersonnelStatusBadge';
import TaskStatusBadge from '@/components/personnel/TaskStatusBadge';
import SalaryStatusBadge from '@/components/personnel/SalaryStatusBadge';
import ProtectedImage from '@/components/personnel/ProtectedImage';
import PersonnelStatusDialog from './PersonnelStatusDialog';
import PersonnelFormDialog from './PersonnelFormDialog';
import ConfirmDialog from '@/components/ui/confirm-dialog';

export default function PersonnelProfile({ self = false }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const url = self ? '/personnel/me' : (id ? `/personnel/${id}` : null);
    const { data, loading, error, refetch } = useFetch(url);

    const [showEdit, setShowEdit] = useState(false);
    const [showStatus, setShowStatus] = useState(false);
    const [showDeleteAccount, setShowDeleteAccount] = useState(false);
    const [deletingAccount, setDeletingAccount] = useState(false);
    const [accountError, setAccountError] = useState('');
    const [uploadingImage, setUploadingImage] = useState(false);
    const fileInputRef = useRef(null);

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading profile…</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
    if (!data) return null;

    const { personnel, statusHistory, tasks, salaryPayments } = data;
    const workedHours = personnel.totalHoursWorkedLast30Days || 0;
    const role = user?.role;
    const isMasterRole = role === 'MASTER';

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { alert('File is too large. Max 5MB.'); return; }

        setUploadingImage(true);
        const body = new FormData();
        body.append('file', file);
        try {
            await api.post(`/personnel/${personnel.id}/picture`, body);
            await refetch();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed to upload picture'));
        } finally {
            setUploadingImage(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleImageDelete = async () => {
        if (!window.confirm('Remove your profile picture?')) return;
        try {
            await api.delete(`/personnel/${personnel.id}/picture`);
            await refetch();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed to delete picture'));
        }
    };

    const viewPdf = async (salaryId) => {
        try {
            const res = await api.get(`/salaries/${salaryId}/receipt/pdf`, {
                params: { preview: true }, responseType: 'blob',
            });
            const blob = new Blob([res.data], { type: 'application/pdf' });
            window.open(window.URL.createObjectURL(blob), '_blank');
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed to load PDF'));
        }
    };

    const handleDeleteAccount = async () => {
        setDeletingAccount(true);
        setAccountError('');
        try {
            // Backend AuthController.deleteMyAccount reads a @RequestBody
            // DeleteAccountRequest with a `confirmation` field. Sending it as a
            // query string (params) would 400 — must go in `data`.
            await api.delete('/users/me', {
                data: { confirmation: 'DELETE_MY_ACCOUNT' },
            });
            // Backend has already revoked every token for this user. Skip the
            // extra POST /users/logout (which would 401) and go straight to login.
            await logout({ skipServer: true });
            navigate('/login', { replace: true });
        } catch (err) {
            setAccountError(extractErrorMessage(err, 'Failed to delete account'));
        } finally {
            setDeletingAccount(false);
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            {!self && (
                <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2 -ml-2">
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back
                </Button>
            )}

            <div className="bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="p-6 sm:p-8">
                    <div className="flex flex-col sm:flex-row items-start gap-6">
                        <div className="relative group shrink-0">
                            <div className="h-24 w-24 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900 dark:to-primary-800 flex items-center justify-center overflow-hidden ring-4 ring-white dark:ring-gray-950 shadow-sm">
                                <ProtectedImage
                                    src={personnel.profilePictureUrl}
                                    alt={personnel.name}
                                    className="h-full w-full object-cover"
                                    fallback={
                                        <span className="text-3xl font-bold text-primary-700 dark:text-primary-300">
                                            {personnel.name?.charAt(0).toUpperCase()}
                                        </span>
                                    }
                                />
                            </div>
                            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => fileInputRef.current?.click()} disabled={uploadingImage} className="p-2 text-white hover:text-primary-300 transition-colors" title="Upload new picture">
                                    <Camera className="h-5 w-5" />
                                </button>
                                {personnel.profilePictureUrl && (
                                    <button onClick={handleImageDelete} className="p-2 text-white hover:text-red-400 transition-colors" title="Remove picture">
                                        <Trash2 className="h-5 w-5" />
                                    </button>
                                )}
                            </div>
                            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
                        </div>

                        <div className="flex-1 w-full">
                            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{personnel.name}</h1>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-1">
                                        <Mail className="h-4 w-4" /> {personnel.email || '—'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <PersonnelStatusBadge status={personnel.status} />
                                    {!self && (
                                        <>
                                            <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                                                <Edit className="h-4 w-4 mr-1" /> Edit
                                            </Button>
                                            <Button size="sm" onClick={() => setShowStatus(true)} className="bg-primary-600 hover:bg-primary-700">
                                                Change Status
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-y-6 gap-x-4 mt-6 pt-6 border-t border-gray-100 dark:border-gray-800">
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold flex items-center gap-1"><Briefcase className="h-3 w-3" /> Department</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{personnel.department?.replace(/_/g, ' ') || '—'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold flex items-center gap-1"><Calendar className="h-3 w-3" /> Employment</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{personnel.dateOfEmployment ? formatDate(personnel.dateOfEmployment) : '—'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{personnel.phoneNumber || '—'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold flex items-center gap-1"><Clock className="h-3 w-3" /> Hours (30d)</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{workedHours.toFixed(1)} h</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Gender</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{personnel.gender || '—'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Date of Birth</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{personnel.dateOfBirth ? formatDate(personnel.dateOfBirth) : '—'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">National ID</p>
                                    <p className="text-sm font-medium mt-1 text-gray-900 dark:text-gray-200">{personnel.nationalId || '—'}</p>
                                </div>
                            </div>

                            {personnel.status === 'ON_LEAVE' && personnel.statusExpiration && (
                                <div className="mt-6 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg text-sm text-amber-900 dark:text-amber-200 flex items-center">
                                    <Clock className="h-4 w-4 mr-2" /> On leave until <strong className="ml-1">{formatDate(personnel.statusExpiration)}</strong>
                                </div>
                            )}
                            {personnel.status === 'SUSPENDED' && personnel.suspensionDuration && (
                                <div className="mt-6 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg text-sm text-red-900 dark:text-red-200 flex items-center">
                                    <AlertCircle className="h-4 w-4 mr-2" /> Suspended for <strong className="mx-1">{formatDuration(personnel.suspensionDuration)}</strong>
                                    {personnel.statusExpiration && <> (until {formatDate(personnel.statusExpiration)})</>}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <Tabs defaultValue="tasks">
                    <div className="px-6 pt-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20">
                        <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-6">
                            <TabsTrigger value="tasks" className="rounded-none border-b-2 border-transparent data-active:border-primary-600 data-active:bg-transparent data-active:shadow-none px-2 pb-3 pt-2 text-sm font-medium">
                                <ClipboardList className="h-4 w-4 mr-2" /> Tasks ({tasks?.length || 0})
                            </TabsTrigger>
                            <TabsTrigger value="salaries" className="rounded-none border-b-2 border-transparent data-active:border-primary-600 data-active:bg-transparent data-active:shadow-none px-2 pb-3 pt-2 text-sm font-medium">
                                <Wallet className="h-4 w-4 mr-2" /> Salaries ({salaryPayments?.length || 0})
                            </TabsTrigger>
                            <TabsTrigger value="history" className="rounded-none border-b-2 border-transparent data-active:border-primary-600 data-active:bg-transparent data-active:shadow-none px-2 pb-3 pt-2 text-sm font-medium">
                                <Clock className="h-4 w-4 mr-2" /> Status History
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="tasks" className="p-0 m-0">
                        <Table>
                            <TableHeader className="bg-gray-50 dark:bg-gray-900/50">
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
                                    <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground">No tasks assigned yet</TableCell></TableRow>
                                ) : tasks.map(t => (
                                    <TableRow key={t.id}>
                                        <TableCell className="font-medium">{t.title}</TableCell>
                                        <TableCell className="text-sm">{formatDate(t.deadline)}</TableCell>
                                        <TableCell className="text-sm">{t.actualHours?.toFixed(1) || '0'} / {t.expectedHours || '—'} h</TableCell>
                                        <TableCell><TaskStatusBadge status={t.status} isValidated={t.isValidated} /></TableCell>
                                        <TableCell className="text-right text-sm text-gray-500">{formatDate(t.createdAt)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TabsContent>

                    <TabsContent value="salaries" className="p-0 m-0">
                        <Table>
                            <TableHeader className="bg-gray-50 dark:bg-gray-900/50">
                                <TableRow>
                                    <TableHead>Payment Date</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Reference</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!salaryPayments || salaryPayments.length === 0 ? (
                                    <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground">No salary payments yet</TableCell></TableRow>
                                ) : salaryPayments.map(s => (
                                    <TableRow key={s.id}>
                                        <TableCell className="text-sm">{formatDate(s.paymentDate)}</TableCell>
                                        <TableCell className="text-sm font-semibold">{formatCurrency(s.amount)}</TableCell>
                                        <TableCell><SalaryStatusBadge status={s.status} /></TableCell>
                                        <TableCell className="text-xs font-mono text-gray-500">{s.paymentReference}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm" onClick={() => viewPdf(s.id)}>
                                                <FileText className="h-4 w-4 mr-1" /> View PDF
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TabsContent>

                    <TabsContent value="history" className="p-0 m-0">
                        <Table>
                            <TableHeader className="bg-gray-50 dark:bg-gray-900/50">
                                <TableRow>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Start Date</TableHead>
                                    <TableHead>End Date</TableHead>
                                    <TableHead>Duration</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!statusHistory || statusHistory.length === 0 ? (
                                    <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No status history</TableCell></TableRow>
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
                    </TabsContent>
                </Tabs>
            </div>

            {self && role !== 'ADMIN' && (
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-2xl p-6">
                    <div className="flex items-start gap-3">
                        <UserX className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <h3 className="font-bold text-red-900 dark:text-red-200">Delete Account</h3>
                            <p className="text-sm text-red-800 dark:text-red-300 mt-1">
                                {isMasterRole
                                    ? 'This permanently deletes your farm and every user, record, and file associated with it.'
                                    : 'This permanently deletes your account. Your historical records will be retained for audit.'}
                                {' '}This action cannot be undone.
                            </p>
                            {accountError && (
                                <div className="text-red-700 text-sm mt-2">{accountError}</div>
                            )}
                            <Button
                                variant="destructive"
                                className="mt-4"
                                onClick={() => setShowDeleteAccount(true)}
                            >
                                <Trash2 className="h-4 w-4 mr-2" /> Delete My Account
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {showEdit && (
                <PersonnelFormDialog open={showEdit} onClose={() => setShowEdit(false)}
                                     personnel={personnel}
                                     onSaved={() => { refetch(); setShowEdit(false); }} />
            )}
            {showStatus && (
                <PersonnelStatusDialog open={showStatus} onClose={() => setShowStatus(false)}
                                       personnelId={personnel.id} currentStatus={personnel.status}
                                       onSaved={() => { refetch(); setShowStatus(false); }} />
            )}
            {showDeleteAccount && (
                <ConfirmDialog
                    open={showDeleteAccount}
                    onClose={() => setShowDeleteAccount(false)}
                    onConfirm={handleDeleteAccount}
                    submitting={deletingAccount}
                    title={isMasterRole ? 'Delete farm and account' : 'Delete account'}
                    description={
                        isMasterRole
                            ? 'This will permanently delete your farm and every user, record, and file associated with it.'
                            : 'This will permanently delete your account.'
                    }
                    confirmText="DELETE_MY_ACCOUNT"
                    buttonLabel="Delete My Account"
                />
            )}
        </div>
    );
}