import { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import api from '../../services/api';
import { Plus } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export default function Expenses() {
    const { data: response, loading, refetch } = useFetch('/expenses');
    const expenses = response?.content || [];

    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ amount: '', vendor: '', category: '', expenseDate: '', currency: 'USD' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/expenses', formData);
            setShowModal(false);
            setFormData({ amount: '', vendor: '', category: '', expenseDate: '', currency: 'USD' });
            refetch();
        } catch (err) {
            alert('Failed to add expense.');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold tracking-tight">Expense Records</h2>

                <Dialog open={showModal} onOpenChange={setShowModal}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary-600 hover:bg-primary-700">
                            <Plus className="w-4 h-4 mr-2" /> Add Expense
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Add New Expense</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Amount</label>
                                <Input type="number" step="0.01" required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Vendor</label>
                                <Input type="text" placeholder="e.g. Agro Supply" required value={formData.vendor} onChange={e => setFormData({...formData, vendor: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Category</label>
                                <Input type="text" placeholder="e.g. Feed" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date</label>
                                <Input type="date" required value={formData.expenseDate} onChange={e => setFormData({...formData, expenseDate: e.target.value})} />
                            </div>
                            <div className="flex justify-end pt-4">
                                <Button type="submit">Submit</Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="rounded-md border bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Created By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : expenses.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No expense records found</TableCell></TableRow>
                        ) : (
                            expenses.map(exp => (
                                <TableRow key={exp.id}>
                                    <TableCell>{formatDate(exp.expenseDate)}</TableCell>
                                    <TableCell className="font-medium">{exp.vendor}</TableCell>
                                    <TableCell><Badge variant="outline">{exp.category || 'N/A'}</Badge></TableCell>
                                    <TableCell className="text-right font-semibold text-red-600">-{formatCurrency(exp.amount)}</TableCell>
                                    <TableCell className="text-muted-foreground">{exp.createdByUsername || 'Unknown'}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}