import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Edit, ArrowLeft, Clock, Camera, Trash2, Mail, Phone, Calendar, Briefcase, UserX } from 'lucide-react';
import { Button } from "@/components/ui/button";
import ProtectedImage from '@/components/personnel/ProtectedImage';
import PersonnelFormDialog from './PersonnelFormDialog';
import ConfirmDialog from '@/components/ui/confirm-dialog';

export default function PersonnelProfile({ self = false }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const url = self ? '/personnel/me' : (id ? `/personnel/${id}` : null);
    const { data, loading, error, refetch } = useFetch(url);

    const [showEdit, setShowEdit] = useState(false);
    const [showDeleteAccount, setShowDeleteAccount] = useState(false);
    const [deletingAccount, setDeletingAccount] = useState(false);
    const [accountError, setAccountError] = useState('');
    const [uploadingImage, setUploadingImage] = useState(false);
    const fileInputRef = useRef(null);

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading profile…</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
    if (!data) return null;

    const { personnel } = data;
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
            window.dispatchEvent(new Event('agriva:profile-updated'));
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
            window.dispatchEvent(new Event('agriva:profile-updated'));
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
                                    {!self && (
                                        <>
                                            <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                                                <Edit className="h-4 w-4 mr-1" /> Edit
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

                        </div>
                    </div>
                </div>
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
                                     onSaved={() => { refetch(); window.dispatchEvent(new Event('agriva:profile-updated')); setShowEdit(false); }} />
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