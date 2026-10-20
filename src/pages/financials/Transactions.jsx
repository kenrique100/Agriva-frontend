import { useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Transactions() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: incomeRes, loading: incLoad } = useFetch('/incomes');
    const { data: expenseRes, loading: expLoad } = useFetch('/expenses');
    const { data: investRes, loading: invLoad } = useFetch(isMaster ? '/investments' : null);

    const [selectedItem, setSelectedItem] = useState(null);

    const incomes = incomeRes?.content || [];
    const expenses = expenseRes?.content || [];
    const investments = investRes?.content || [];

    const ledger = [
        ...incomes.map(i => ({ ...i, type: 'INCOME', date: i.incomeDate })),
        ...expenses.map(e => ({ ...e, type: 'EXPENSE', date: e.expenseDate })),
        ...(isMaster ? investments.map(v => ({ ...v, type: 'INVESTMENT', date: v.investmentDate })) : [])
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    const isLoading = incLoad || expLoad || (isMaster && invLoad);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold tracking-tight">Unified Ledger</h2>
            </div>

            {/* Details Modal */}
            <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>{selectedItem?.type} Details</DialogTitle></DialogHeader>
                    {selectedItem && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Description / Name</p>
                                <p className="font-medium text-base">
                                    {selectedItem.type === 'INVESTMENT' ? selectedItem.investorName : selectedItem.reason}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Date</p>
                                <p className="font-medium">{formatDate(selectedItem.date)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Type</p>
                                <Badge variant="outline">{selectedItem.type}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Amount</p>
                                <p className={`font-semibold text-lg ${
                                    selectedItem.type === 'INCOME' ? 'text-green-600' :
                                        selectedItem.type === 'EXPENSE' ? 'text-red-600' : 'text-blue-600'
                                }`}>
                                    {formatCurrency(
                                        selectedItem.type === 'INCOME' ? selectedItem.amountReceived :
                                            selectedItem.type === 'EXPENSE' ? selectedItem.amountPaid : selectedItem.amount,
                                        selectedItem.currency
                                    )}
                                </p>
                            </div>
                            {selectedItem.type !== 'INVESTMENT' && (
                                <div>
                                    <p className="text-muted-foreground text-xs uppercase font-semibold">Category</p>
                                    <p className="font-medium">{selectedItem.category?.replace(/_/g, ' ')}</p>
                                </div>
                            )}
                            <div className="col-span-2 border-t pt-4 mt-2">
                                <p className="text-muted-foreground text-xs">Recorded by {selectedItem.createdByUsername || 'Unknown'}</p>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Card>
                <CardContent className="pt-6">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Description / Reason</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead className="hidden md:table-cell">Recorded By</TableHead>
                                <TableHead className="text-right w-[60px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow><TableCell colSpan={6} className="text-center py-8">Loading ledger...</TableCell></TableRow>
                            ) : ledger.length === 0 ? (
                                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No transactions found</TableCell></TableRow>
                            ) : (
                                ledger.map(item => (
                                    <TableRow key={`${item.type}-${item.id}`} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelectedItem(item)}>
                                        <TableCell>{formatDate(item.date)}</TableCell>
                                        <TableCell>
                                            <Badge variant={item.type === 'INCOME' ? 'default' : item.type === 'EXPENSE' ? 'destructive' : 'secondary'}>
                                                {item.type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-medium truncate max-w-[200px]">
                                            {item.type === 'INCOME' ? item.reason : item.type === 'EXPENSE' ? item.reason : item.investorName}
                                        </TableCell>
                                        <TableCell className={`text-right font-semibold ${
                                            item.type === 'INCOME' ? 'text-green-600' :
                                                item.type === 'EXPENSE' ? 'text-red-600' : 'text-blue-600'
                                        }`}>
                                            {item.type === 'INCOME' ? '+' : item.type === 'EXPENSE' ? '-' : ''}
                                            {formatCurrency(
                                                item.type === 'INCOME' ? item.amountReceived :
                                                    item.type === 'EXPENSE' ? item.amountPaid : item.amount,
                                                item.currency
                                            )}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-muted-foreground">{item.createdByUsername || 'Unknown'}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400">
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}