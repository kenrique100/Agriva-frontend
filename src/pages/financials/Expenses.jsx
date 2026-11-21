import { useState, useEffect } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import { Plus, AlertTriangle, FileText, X, Edit, Trash2, MoreHorizontal, Eye } from 'lucide-react';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters.js';
import { openProtectedFile } from '@/utils/files.js';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import CreateExpenseDialog from './CreateExpenseDialog';

const PAGE_SIZE = 20;

export default function Expenses() {
    const [page, setPage] = useState(0);

    const { data: response, loading, refetch } = useFetch(
        `/expenses?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );

    const expenses = response?.content || [];
    const hasNext = response?.hasNext === true;
    const hasPrev = response?.hasPrevious === true;
    const totalPages = response?.totalPages ?? 1;

    const { data: activeInvestment, refetch: refetchActiveInvestment } = useFetch('/investments/active');
    const hasActive = !!activeInvestment?.id;
    const remaining = Number(activeInvestment?.remainingAmount ?? 0);
    const activeExhausted = hasActive && remaining <= 0;
    const canRecordExpense = hasActive && !activeExhausted;

    const [showCreate, setShowCreate] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState(null);
    const [showDetails, setShowDetails] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (response && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [response, page, totalPages]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const confirmDelete = async () => {
        if (!deletingId) return;
        setDeleteBusy(true);
        try {
            await api.delete(`/expenses/${deletingId}`);
            setDeletingId(null);
            if (expenses.length === 1 && page > 0) {
                setPage(p => Math.max(0, p - 1));
            } else {
                refetch();
            }
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete expense.') });
            setDeletingId(null);
        } finally {
            setDeleteBusy(false);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Expense records</h1>
                    <p className="text-sm text-gray-500 mt-1">Track farm income, expenses and investment capital.</p>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <Button
                        variant="accent"
                        className="flex-1 md:flex-none"
                        onClick={() => { setExpenseToEdit(null); setShowCreate(true); }}
                        disabled={!canRecordExpense && !expenseToEdit}
                    >
                        <Plus className="h-4 w-4 mr-2" /> Add expense
                    </Button>
                </div>
            </div>

            {flash && (
                <div role="status" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 text-red-800 px-4 py-3 text-sm">
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)}><X className="h-4 w-4" /></button>
                </div>
            )}

            {!hasActive && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                        <h3 className="text-sm font-bold text-red-900">No active investment</h3>
                        <p className="text-sm text-red-700 mt-1">Activate an investment before recording expenses.</p>
                    </div>
                </div>
            )}
            {activeExhausted && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                        <h3 className="text-sm font-bold text-red-900">Investment fully spent</h3>
                        <p className="text-sm text-red-700 mt-1">
                            {activeInvestment.investorName} has 0 {activeInvestment.currency} remaining. Activate a new investment to add expenses.
                        </p>
                    </div>
                </div>
            )}

            {hasActive && (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col md:flex-row items-center gap-6">
                    <div className="flex-1">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Remaining balance</p>
                        <h2 className={`text-3xl font-extrabold tracking-tight ${activeExhausted ? 'text-red-600' : 'text-gray-900'}`}>
                            {formatCurrency(remaining, activeInvestment.currency)}
                        </h2>
                    </div>
                    <div className="flex-1 w-full">
                        <div className="flex justify-between text-xs font-medium text-gray-500 mb-2">
                            <span>{formatCurrency(activeInvestment.spentAmount, activeInvestment.currency)} spent</span>
                            <span>of {formatCurrency(activeInvestment.amount, activeInvestment.currency)}</span>
                        </div>
                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#E89F16] rounded-full"
                                style={{ width: `${Math.min(100, (activeInvestment.spentAmount / activeInvestment.amount) * 100)}%` }}
                            />
                        </div>
                    </div>
                </div>
            )}

            <Dialog open={!!showDetails} onOpenChange={(open) => !open && setShowDetails(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>Expense Details</DialogTitle></DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Reason</p>
                                <p className="font-medium text-base">{showDetails.reason}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Date</p>
                                <p className="font-medium">{formatDate(showDetails.expenseDate)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Category</p>
                                <Badge variant="outline">{showDetails.category?.replace(/_/g, ' ')}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Amount Paid</p>
                                <p className="font-semibold text-red-600 text-lg">-{formatCurrency(showDetails.amountPaid, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Expected</p>
                                <p className="font-medium">{formatCurrency(showDetails.expectedAmount, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Due</p>
                                <p className={`font-medium ${Number(showDetails.dueBalance) > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                                    {formatCurrency(showDetails.dueBalance, showDetails.currency)}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Qty</p>
                                <p className="font-medium">{showDetails.qtyPurchased}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Receipt</p>
                                {showDetails.receipt ? (
                                    <button type="button" onClick={() => openProtectedFile(showDetails.receipt)} className="text-blue-600 hover:underline flex items-center mt-1">
                                        <FileText className="w-4 h-4 mr-1" /> View Receipt
                                    </button>
                                ) : (
                                    <p className="text-gray-400 italic">None</p>
                                )}
                            </div>
                            <div className="col-span-2 border-t pt-4 mt-2">
                                <p className="text-muted-foreground text-xs">Added by {showDetails.createdByUsername || 'Unknown'} on {formatDate(showDetails.createdAt)}</p>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <DataTable>
                <DataTableHeader>
                    <DataTableHead>Date</DataTableHead>
                    <DataTableHead>Reason</DataTableHead>
                    <DataTableHead className="hidden md:table-cell">Category</DataTableHead>
                    <DataTableHead align="right">Paid amount</DataTableHead>
                    <DataTableHead align="right">Actions</DataTableHead>
                </DataTableHeader>
                <DataTableBody>
                    {loading && expenses.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                    ) : expenses.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No records found</DataTableCell></DataTableRow>
                    ) : expenses.map(exp => (
                        <DataTableRow key={exp.id} onClick={() => setShowDetails(exp)}>
                            <DataTableCell className="whitespace-nowrap text-gray-500">{formatDate(exp.expenseDate)}</DataTableCell>
                            <DataTableCell className="font-medium text-gray-900">{exp.reason}</DataTableCell>
                            <DataTableCell className="hidden md:table-cell">
                                <Badge variant="outline">{exp.category?.replace(/_/g, ' ')}</Badge>
                            </DataTableCell>
                            <DataTableCell align="right" className="font-bold text-red-600 whitespace-nowrap">
                                -{formatCurrency(exp.amountPaid, exp.currency)}
                            </DataTableCell>
                            <DataTableCell align="right" onClick={e => e.stopPropagation()}>
                                <div className="hidden sm:flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" title="Edit" onClick={() => { setExpenseToEdit(exp); setShowCreate(true); }}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" title="Delete" className="text-red-500" onClick={() => setDeletingId(exp.id)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                                <div className="flex sm:hidden justify-end">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-5 w-5" /></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => setShowDetails(exp)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => { setExpenseToEdit(exp); setShowCreate(true); }}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => setDeletingId(exp.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={expenses.length}
                itemLabel="expense"
            />

            {showCreate && (
                <CreateExpenseDialog
                    open={showCreate}
                    expense={expenseToEdit} // Pass expense to support editing
                    onClose={() => { setShowCreate(false); setExpenseToEdit(null); }}
                    onSaved={() => {
                        refetch();
                        refetchActiveInvestment();
                        setShowCreate(false);
                        setExpenseToEdit(null);
                    }}
                />
            )}

            <ConfirmDialog
                open={!!deletingId}
                onClose={() => !deleteBusy && setDeletingId(null)}
                onConfirm={confirmDelete}
                submitting={deleteBusy}
                title="Delete Expense"
                description="Are you sure you want to delete this expense record? This action cannot be undone."
                buttonLabel="Delete"
            />
        </div>
    );
}