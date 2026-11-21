import { useState, useEffect } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DEPARTMENTS = [
    'ADMINISTRATION','FISHERY','POULTRY','RABBITRY','CONSTRUCTION','CROPS','LIVESTOCK',
    'FARM_MANAGEMENT','DAIRY','AGRO_FORESTRY','IRRIGATION','AGRICULTURAL_ENGINEERING','FOOD_PROCESSING',
];

export default function PersonnelFormDialog({ open, onClose, personnel, onSaved }) {
    const [form, setForm] = useState({
        name: '', gender: '', dateOfBirth: '', email: '', nationalId: '',
        phoneNumber: '', department: '', dateOfEmployment: '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // FIX: Added 'open' to dependency array
    useEffect(() => {
        if (open) {
            if (personnel) {
                setForm({
                    name: personnel.name || '',
                    gender: personnel.gender || '',
                    dateOfBirth: personnel.dateOfBirth || '',
                    email: personnel.email || '',
                    nationalId: personnel.nationalId || '',
                    phoneNumber: personnel.phoneNumber || '',
                    department: personnel.department || '',
                    dateOfEmployment: personnel.dateOfEmployment || '',
                });
            } else {
                setForm({
                    name: '', gender: '', dateOfBirth: '', email: '', nationalId: '',
                    phoneNumber: '', department: '', dateOfEmployment: '',
                });
            }
            setError('');
        }
    }, [open, personnel]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = {};
            if (form.name) payload.name = form.name;
            if (form.gender) payload.gender = form.gender;
            if (form.dateOfBirth) payload.dateOfBirth = form.dateOfBirth;
            if (form.email) payload.email = form.email;
            if (form.nationalId) payload.nationalId = form.nationalId;
            if (form.phoneNumber) payload.phoneNumber = form.phoneNumber;
            if (form.department) payload.department = form.department;
            if (form.dateOfEmployment) payload.dateOfEmployment = form.dateOfEmployment;

            await api.put(`/personnel/${personnel.id}`, payload);
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to save'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Edit Personnel</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Name</label>
                        <Input type="text" required value={form.name}
                               onChange={e => setForm({ ...form, name: e.target.value })} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Gender</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                                <option value="">—</option>
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Date of Birth</label>
                            <Input type="date" value={form.dateOfBirth}
                                   onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Email</label>
                        <Input type="email" value={form.email}
                               onChange={e => setForm({ ...form, email: e.target.value })} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">National ID</label>
                            <Input type="text" value={form.nationalId}
                                   onChange={e => setForm({ ...form, nationalId: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Phone</label>
                            <Input type="tel" value={form.phoneNumber}
                                   onChange={e => setForm({ ...form, phoneNumber: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Department</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>
                                <option value="">—</option>
                                {DEPARTMENTS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Employment Date</label>
                            <Input type="date" value={form.dateOfEmployment}
                                   onChange={e => setForm({ ...form, dateOfEmployment: e.target.value })} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}