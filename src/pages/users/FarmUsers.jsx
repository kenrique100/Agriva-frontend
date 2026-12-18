import { useState } from 'react';
import PaginationControls from '@/components/shared/PaginationControls';
import { useFetch } from '@/hooks/useFetch.js';
import { useIsMaster } from '@/hooks/useIsMaster';
import api from '../../services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Plus, Edit, Trash2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const DEPARTMENTS = [
    'ADMINISTRATION','FISHERY','POULTRY','RABBITRY','CONSTRUCTION','CROPS','LIVESTOCK',
    'FARM_MANAGEMENT','DAIRY','AGRO_FORESTRY','IRRIGATION','AGRICULTURAL_ENGINEERING','FOOD_PROCESSING',
];

const initialFormState = {
    email: '', name: '', username: '', password: '',
    gender: 'MALE', dateOfBirth: '', phoneNumber: '', address: '',
    department: 'ADMINISTRATION',
};

export default function FarmUsers() {
    const isMaster = useIsMaster();
    const { data: users, loading, error: listError, refetch } = useFetch('/users/farm/users');

    const [page, setPage] = useState(0);
    const pageSize = 10;
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState(initialFormState);
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const allUsers = users || [];
    const totalPages = Math.max(1, Math.ceil(allUsers.length / pageSize));
    const paginatedUsers = allUsers.slice(page * pageSize, (page + 1) * pageSize);

    const openCreateModal = () => {
        setEditingId(null);
        setFormData(initialFormState);
        setError('');
        setShowModal(true);
    };

    const openEditModal = (u) => {
        setEditingId(u.userId);
        setFormData({
            email: u.email,
            name: u.name || '',
            username: u.username || '',
            password: '',
            gender: u.gender || 'MALE',
            dateOfBirth: '',
            phoneNumber: u.phoneNumber || '',
            address: '',
            department: u.department || 'ADMINISTRATION',
        });
        setError('');
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        setSubmitting(true);
        try {
            if (editingId) {
                await api.put(`/users/master/sub-user/${editingId}`, {
                    email: formData.email,
                    username: formData.username,
                    gender: formData.gender,
                    phoneNumber: formData.phoneNumber,
                    address: formData.address,
                });
            } else {
                if (formData.dateOfBirth) {
                    const birthDate = new Date(formData.dateOfBirth);
                    const today = new Date();
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const m = today.getMonth() - birthDate.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
                    if (age < 18) { setError('Sub-user must be at least 18 years old.'); setSubmitting(false); return; }
                } else {
                    setError('Date of birth is required.');
                    setSubmitting(false);
                    return;
                }
                if (!formData.password || formData.password.length < 12) {
                    setError('Password must be at least 12 characters long.');
                    setSubmitting(false);
                    return;
                }

                await api.post('/users/register/sub-user', {
                    email: formData.email,
                    name: formData.name,
                    username: formData.username,
                    password: formData.password,
                    gender: formData.gender,
                    dateOfBirth: formData.dateOfBirth,
                    phoneNumber: formData.phoneNumber,
                    address: formData.address,
                    department: formData.department,
                });
            }
            setShowModal(false);
            await refetch();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to save user.'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this sub-user?')) return;
        try {
            await api.delete(`/users/master/sub-user/${id}`);
            await refetch();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed to delete user.'));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Farm Users</h2>
                <Button onClick={openCreateModal} className="bg-primary-800 hover:bg-primary-900 w-full sm:w-auto">
                    <Plus className="w-4 h-4 mr-2" /> Add Sub-User
                </Button>
            </div>

            {listError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{typeof listError === 'string' ? listError : 'Failed to load farm users.'}</span>
                </div>
            )}

            <Dialog open={showModal} onOpenChange={(o) => !submitting && setShowModal(o)}>
                <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingId ? 'Edit Sub-User' : 'Create Sub-User'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email</label>
                            <Input type="email" required value={formData.email}
                                   onChange={e => setFormData({ ...formData, email: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Full Name</label>
                            <Input type="text" value={formData.name}
                                   onChange={e => setFormData({ ...formData, name: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Username (Optional)</label>
                            <Input type="text" value={formData.username}
                                   onChange={e => setFormData({ ...formData, username: e.target.value })} />
                        </div>

                        {!editingId && (
                            <>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Password</label>
                                    <div className="relative">
                                <Input type={showPassword ? 'text' : 'password'} required minLength={12}
                                       value={formData.password}
                                       onChange={e => setFormData({ ...formData, password: e.target.value })}
                                       placeholder="At least 12 characters" className="pr-11" />
                                <button type="button" onClick={() => setShowPassword(v => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-gray-500 hover:bg-gray-100">
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Gender</label>
                                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                                value={formData.gender}
                                                onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                                            <option value="MALE">Male</option>
                                            <option value="FEMALE">Female</option>
                                            <option value="OTHER">Other</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Date of Birth</label>
                                        <Input type="date" required value={formData.dateOfBirth}
                                               onChange={e => setFormData({ ...formData, dateOfBirth: e.target.value })} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Department</label>
                                    <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                            value={formData.department}
                                            onChange={e => setFormData({ ...formData, department: e.target.value })}>
                                        {DEPARTMENTS.map(d => (
                                            <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>
                                        ))}
                                    </select>
                                </div>
                            </>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Phone Number</label>
                            <Input type="tel" required value={formData.phoneNumber}
                                   onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Address / Resident</label>
                            <Input type="text" required value={formData.address}
                                   onChange={e => setFormData({ ...formData, address: e.target.value })} />
                        </div>

                        <div className="flex justify-end pt-4">
                            <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <div className="flex flex-1 flex-col rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Email</TableHead>
                            <TableHead>Username</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !users || users.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No users found</TableCell></TableRow>
                        ) : paginatedUsers.map(u => (
                            <TableRow key={u.userId}>
                                <TableCell className="font-medium">{u.email}</TableCell>
                                <TableCell>{u.username || 'N/A'}</TableCell>
                                <TableCell>{u.phoneNumber || 'N/A'}</TableCell>
                                <TableCell>
                                    <Badge variant={u.role === 'MASTER' ? 'default' : 'secondary'}>{u.role}</Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    {u.role === 'SUB_USER' && (
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => openEditModal(u)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700"
                                                    onClick={() => handleDelete(u.userId)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <PaginationControls pageNumber={page + 1} totalPages={totalPages} hasPrev={page > 0} hasNext={page + 1 < totalPages} onPrev={() => setPage(p => Math.max(0, p - 1))} onNext={() => setPage(p => Math.min(totalPages - 1, p + 1))} onPageNumberChange={n => setPage(n - 1)} itemCount={allUsers.length} itemLabel="user" loading={loading} />
            </div>
        </div>
    );
}