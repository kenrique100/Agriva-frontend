import { useState, useEffect } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DEPARTMENTS = [
    'ADMINISTRATION','FISHERY','POULTRY','RABBITRY','CONSTRUCTION','CROPS','LIVESTOCK',
    'FARM_MANAGEMENT','DAIRY','AGRO_FORESTRY','IRRIGATION','AGRICULTURAL_ENGINEERING','FOOD_PROCESSING',
];

const initialFormState = {
    email: '', name: '', username: '', password: '',
    gender: 'MALE', dateOfBirth: '', phoneNumber: '', address: '',
    department: 'ADMINISTRATION', nationalId: '',
};

export default function CreatePersonnelDialog({ open, onClose, onSaved }) {
    const [formData, setFormData] = useState(initialFormState);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (open) {
            setFormData(initialFormState);
            setError('');
        }
    }, [open]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        setError('');
        setSubmitting(true);
        try {
            // Validate age
            if (formData.dateOfBirth) {
                const birthDate = new Date(formData.dateOfBirth);
                const today = new Date();
                let age = today.getFullYear() - birthDate.getFullYear();
                const m = today.getMonth() - birthDate.getMonth();
                if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
                if (age < 18) { setError('Personnel must be at least 18 years old.'); setSubmitting(false); return; }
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

            // Calls the Auth endpoint which auto-generates the linked Personnel record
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
                nationalId: formData.nationalId,
            });

            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to create personnel.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Add Personnel / Sub-User</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email</label>
                            <Input type="email" required value={formData.email}
                                   onChange={e => setFormData({ ...formData, email: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Full Name</label>
                            <Input type="text" required value={formData.name}
                                   onChange={e => setFormData({ ...formData, name: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Username (Optional)</label>
                            <Input type="text" value={formData.username}
                                   onChange={e => setFormData({ ...formData, username: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Password</label>
                            <div className="relative">
                                <Input type={showPassword ? 'text' : 'password'} required minLength={12} placeholder="At least 12 chars"
                                       value={formData.password}
                                       onChange={e => setFormData({ ...formData, password: e.target.value })} className="pr-11" />
                                <button type="button" onClick={() => setShowPassword(v => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-gray-500 hover:bg-gray-100">
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Department</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })}>
                                {DEPARTMENTS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">National ID</label>
                            <Input type="text" required maxLength={15} pattern="^[A-Za-z0-9-]*$" title="Only letters, numbers, and hyphens"
                                   value={formData.nationalId}
                                   onChange={e => setFormData({ ...formData, nationalId: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Gender</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}>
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

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Phone Number</label>
                            <Input type="tel" required value={formData.phoneNumber}
                                   onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Address</label>
                            <Input type="text" required value={formData.address}
                                   onChange={e => setFormData({ ...formData, address: e.target.value })} />
                        </div>
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting} className="bg-[#0B4E2E] hover:bg-[#0D5F3B]">
                            {submitting ? 'Creating…' : 'Create Personnel'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}