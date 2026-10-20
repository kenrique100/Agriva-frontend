import { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function FarmUsers() {
    const { user } = useAuth();
    const { data: users, loading, refetch } = useFetch('/users/farm/users');

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const initialFormState = { email: '', username: '', password: '', role: 'SUB_USER' };
    const [formData, setFormData] = useState(initialFormState);
    const [error, setError] = useState('');

    const openCreateModal = () => {
        setEditingId(null);
        setFormData(initialFormState);
        setError('');
        setShowModal(true);
    };

    const openEditModal = (u) => {
        setEditingId(u.userId);
        setFormData({ email: u.email, username: u.username || '', password: '', role: u.role });
        setError('');
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError('');
            if (editingId) {
                // Master updating a sub-user (password is not updated here, only email/username)
                await api.put(`/users/master/sub-user/${editingId}`, {
                    email: formData.email,
                    username: formData.username
                });
            } else {
                // Creating new sub-user
                await api.post('/users/register/sub-user', {
                    ...formData,
                    farmId: user.farmId
                });
            }
            setShowModal(false);
            refetch();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save user.');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this sub-user?')) {
            try {
                await api.delete(`/users/master/sub-user/${id}`);
                refetch();
            } catch (err) {
                alert('Failed to delete user.');
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Farm Users</h2>

                <Button onClick={openCreateModal} className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto">
                    <Plus className="w-4 h-4 mr-2" /> Add Sub-User
                </Button>
            </div>

            <Dialog open={showModal} onOpenChange={setShowModal}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingId ? 'Edit Sub-User' : 'Create Sub-User'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email</label>
                            <Input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Username (Optional)</label>
                            <Input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
                        </div>

                        {/* Only show password field when creating */}
                        {!editingId && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Password</label>
                                <Input type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                            </div>
                        )}

                        <div className="flex justify-end pt-4">
                            <Button type="submit">Save</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Email</TableHead>
                            <TableHead>Username</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !users || users.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No users found</TableCell></TableRow>
                        ) : (
                            users.map(u => (
                                <TableRow key={u.userId}>
                                    <TableCell className="font-medium">{u.email}</TableCell>
                                    <TableCell>{u.username || 'N/A'}</TableCell>
                                    <TableCell>
                                        <Badge variant={u.role === 'MASTER' ? 'default' : 'secondary'}>{u.role}</Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {/* Prevent deleting/editing the Master from this view */}
                                        {u.role === 'SUB_USER' && (
                                            <div className="flex justify-end gap-2">
                                                <Button variant="ghost" size="icon" onClick={() => openEditModal(u)}><Edit className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(u.userId)}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}