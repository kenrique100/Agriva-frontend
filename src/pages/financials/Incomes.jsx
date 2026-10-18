import { useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import { Plus } from 'lucide-react';
import { formatCurrency, formatDate } from '@/utils/formatters.js';

// Shadcn Imports
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export default function Incomes() {
    const { data: response, loading, refetch } = useFetch('/incomes');
    const incomes = response?.content || [];

    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ amount: '', source: '', category: '', incomeDate: '', currency: 'USD' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/incomes', formData);
            setShowModal(false);
            setFormData({ amount: '', source: '', category: '', incomeDate: '', currency: 'USD' });
            refetch();
        } catch (err) {
            alert('Failed to add income.');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold tracking-tight">Income Records</h2>

                <Dialog open={showModal} onOpenChange={setShowModal}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary-600 hover:bg-primary-700">
                            <Plus className="w-4 h-4 mr-2" /> Add Income
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Add New Income</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Amount</label>
                                <Input type="number" step="0.01" required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Source</label>
                                <Input type="text" placeholder="e.g. Milk Sales" required value={formData.source} onChange={e => setFormData({...formData, source: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date</label>
                                <Input type="date" required value={formData.incomeDate} onChange={e => setFormData({...formData, incomeDate: e.target.value})} />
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
                            <TableHead>Source</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Created By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : incomes.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No income records found</TableCell></TableRow>
                        ) : (
                            incomes.map(inc => (
                                <TableRow key={inc.id}>
                                    <TableCell>{formatDate(inc.incomeDate)}</TableCell>
                                    <TableCell className="font-medium">{inc.source}</TableCell>
                                    <TableCell><Badge variant="outline">{inc.category || 'N/A'}</Badge></TableCell>
                                    <TableCell className="text-right font-semibold text-green-600">+{formatCurrency(inc.amount)}</TableCell>
                                    <TableCell className="text-muted-foreground">{inc.createdByUsername || 'Unknown'}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}