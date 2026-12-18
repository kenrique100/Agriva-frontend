import { useState, useEffect } from 'react';
import PaginationControls from '@/components/shared/PaginationControls';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch.js';
import { useAuth } from '@/context/AuthContext';
import api from '../../services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Edit, Trash2, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const CURRENCIES = ['USD','EUR','GBP','JPY','CAD','AUD','CHF','CNY','INR','NGN','GHS','ZAR','XAF','XOF','KES','UGX','TZS','RWF'];

export default function AdminUsers() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { data: users, loading, error: listError, refetch } = useFetch('/users/admin/all-users');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const pageSize = 10;
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState('');
    const [loadingUser, setLoadingUser] = useState(false);

    const initialFormState = {
        email: '', username: '', role: 'SUB_USER', gender: 'MALE',
        dateOfBirth: '', phoneNumber: '', address: '', city: '',
        state: '', country: '', postalCode: '', preferredCurrency: 'XAF'
    };
    const [formData, setFormData] = useState(initialFormState);

    const openEditModal = async (u) => {
        setError('');
        setLoadingUser(true);
        try {
            const response = await api.get(`/users/${u.userId}`);
            const full = response.data;
            setEditingId(full.id);
            setFormData({
                email: full.email || '',
                username: full.username || '',
                role: full.role,
                gender: full.gender || 'MALE',
                dateOfBirth: full.dateOfBirth || '',
                phoneNumber: full.phoneNumber || '',
                address: full.address || '',
                city: full.city || '',
                state: full.state || '',
                country: full.country || '',
                postalCode: full.postalCode || '',
                preferredCurrency: full.preferredCurrency || 'XAF',
            });
            setShowModal(true);
        } catch (err) {
            setError('Failed to load user details. Please try again.');
            setShowModal(true);
            setEditingId(u.userId);
        } finally {
            setLoadingUser(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError('');
            await api.put(`/users/admin/user/${editingId}`, {
                email: formData.email,
                username: formData.username,
                role: formData.role,
                gender: formData.gender,
                dateOfBirth: formData.dateOfBirth || null,
                phoneNumber: formData.phoneNumber,
                address: formData.address,
                city: formData.city,
                state: formData.state,
                country: formData.country,
                postalCode: formData.postalCode,
                preferredCurrency: formData.preferredCurrency
            });
            setShowModal(false);
            refetch();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setError(Object.values(data.errors).join(', '));
            else setError(data?.message || 'Failed to update user.');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this user? This also removes their farm if they are MASTER.')) return;
        try {
            await api.delete(`/users/admin/user/${id}`);
            // Self-delete: backend has just revoked all tokens for this admin
            // (deleteUserByAdmin → farmDeletionService.deleteUser → blacklist+revoke).
            // Clear the local session and go straight to login instead of
            // letting refetch() 401 in the background.
            if (user?.userId === id) {
                await logout({ skipServer: true });
                navigate('/login', { replace: true });
                return;
            }
            refetch();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed to delete user.'));
        }
    };

    const filteredUsers = users?.filter(u =>
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.username && u.username.toLowerCase().includes(searchQuery.toLowerCase()))
    ) || [];
    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
    const paginatedUsers = filteredUsers.slice(page * pageSize, (page + 1) * pageSize);
    useEffect(() => { setPage(0); }, [searchQuery]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">All Users</h2>
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input placeholder="Search users..." className="pl-10"
                           value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                </div>
            </div>

            {listError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {typeof listError === 'string' ? listError : 'Failed to load users.'}
                </div>
            )}

            <Dialog open={showModal} onOpenChange={setShowModal}>
                <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>Edit User Profile</DialogTitle></DialogHeader>
                    {loadingUser ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">Loading user…</div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                            {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Email</label>
                                    <Input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Username</label>
                                    <Input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Role</label>
                                    <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                            value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                                        <option value="SUB_USER">SUB_USER</option>
                                        <option value="MASTER">MASTER</option>
                                        <option value="ADMIN">ADMIN</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Gender</label>
                                    <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                            value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                                        <option value="MALE">Male</option>
                                        <option value="FEMALE">Female</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Date of Birth</label>
                                    <Input type="date" value={formData.dateOfBirth} onChange={e => setFormData({...formData, dateOfBirth: e.target.value})} />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Phone</label>
                                    <Input type="tel" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Address</label>
                                <Input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><label className="text-sm font-medium">City</label><Input type="text" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} /></div>
                                <div className="space-y-2"><label className="text-sm font-medium">State</label><Input type="text" value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} /></div>
                                <div className="space-y-2"><label className="text-sm font-medium">Country</label><Input type="text" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} /></div>
                                <div className="space-y-2"><label className="text-sm font-medium">Postal Code</label><Input type="text" value={formData.postalCode} onChange={e => setFormData({...formData, postalCode: e.target.value})} /></div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Preferred Currency</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        value={formData.preferredCurrency} onChange={e => setFormData({...formData, preferredCurrency: e.target.value})}>
                                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div className="flex justify-end pt-4"><Button type="submit">Update User</Button></div>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            <div className="flex flex-1 flex-col rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Email</TableHead>
                            <TableHead>Username</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : filteredUsers.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No users found</TableCell></TableRow>
                        ) : paginatedUsers.map(u => (
                            <TableRow key={u.userId}>
                                <TableCell className="font-medium">{u.email}</TableCell>
                                <TableCell>{u.username || 'N/A'}</TableCell>
                                <TableCell>
                                    <Badge variant={u.role === 'ADMIN' ? 'destructive' : u.role === 'MASTER' ? 'default' : 'secondary'}>
                                        {u.role}
                                    </Badge>
                                </TableCell>
                                <TableCell>{u.phoneNumber || 'N/A'}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <Button variant="ghost" size="icon" onClick={() => openEditModal(u)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDelete(u.userId)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <PaginationControls pageNumber={page + 1} totalPages={totalPages} hasPrev={page > 0} hasNext={page + 1 < totalPages} onPrev={() => setPage(p => Math.max(0, p - 1))} onNext={() => setPage(p => Math.min(totalPages - 1, p + 1))} onPageNumberChange={n => setPage(n - 1)} itemCount={filteredUsers.length} itemLabel="user" loading={loading} />
            </div>
        </div>
    );
}