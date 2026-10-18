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

export default function Investments() {
    const { data: response, loading, refetch } = useFetch('/investments');
    const investments = response?.content || [];

    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ amount: '', investorName: '', type: '', investmentDate: '', currency: 'USD' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/investments', formData);
            setShowModal(false);
            setFormData({ amount: '', investorName: '', type: '', investmentDate: '', currency: 'USD' });
            refetch();
        } catch (err) {
            alert('Failed to add investment.');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold tracking-tight">Investments</h2>

                <Dialog open={showModal} onOpenChange={setShowModal}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary-600 hover:bg-primary-700">
                            <Plus className="w-4 h-4 mr-2" /> Add Investment
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Add New Investment</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Amount</label>
                                <Input type="number" step="0.01" required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Investor Name</label>
                                <Input type="text" placeholder="e.g. East Africa Agri Fund" required value={formData.investorName} onChange={e => setFormData({...formData, investorName: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Type</label>
                                <Input type="text" placeholder="e.g. EQUIPMENT" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date</label>
                                <Input type="date" required value={formData.investmentDate} onChange={e => setFormData({...formData, investmentDate: e.target.value})} />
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
                            <TableHead>Investor</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Recorded By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : investments.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No investments found</TableCell></TableRow>
                        ) : (
                            investments.map(inv => (
                                <TableRow key={inv.id}>
                                    <TableCell>{formatDate(inv.investmentDate)}</TableCell>
                                    <TableCell className="font-medium">{inv.investorName}</TableCell>
                                    <TableCell><Badge variant="secondary">{inv.type || 'N/A'}</Badge></TableCell>
                                    <TableCell className="text-right font-semibold text-blue-600">{formatCurrency(inv.amount)}</TableCell>
                                    <TableCell className="text-muted-foreground">{inv.createdByUsername || 'Unknown'}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}