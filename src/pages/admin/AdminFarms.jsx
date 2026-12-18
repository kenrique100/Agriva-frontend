import { useState } from 'react';
import PaginationControls from '@/components/shared/PaginationControls';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import { extractErrorMessage, formatCurrency } from '@/utils/formatters.js';
import { Trash2, AlertCircle, RefreshCw } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ConfirmDialog from '@/components/ui/confirm-dialog';

export default function AdminFarms() {
    const { data: response, loading, error, refetch } = useFetch('/users/admin/all-farms');
    const [deletingFarm, setDeletingFarm] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const farms = response?.farms || [];
    const [page, setPage] = useState(0);
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(farms.length / pageSize));
    const paginatedFarms = farms.slice(page * pageSize, (page + 1) * pageSize);

    const handleDelete = async () => {
        if (!deletingFarm) return;
        setDeleting(true);
        try {
            await api.delete(`/users/admin/farm/${deletingFarm.farmId}`);
            setDeletingFarm(null);
            refetch();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed to delete farm.'));
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight">All Farms</h2>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetch?.()}
                    disabled={loading}
                    className="bg-white"
                >
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {error && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{typeof error === 'string' ? error : 'Failed to load farms.'}</span>
                </div>
            )}

            <Card className="flex flex-1 flex-col">
                <CardHeader><CardTitle>Farm Overview</CardTitle></CardHeader>
                <CardContent className="flex flex-1 flex-col">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Farm Name</TableHead>
                                <TableHead className="text-right">Total Income</TableHead>
                                <TableHead className="text-right">Total Expense</TableHead>
                                <TableHead className="text-right">Net Position</TableHead>
                                <TableHead className="text-right w-[60px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                            ) : farms.length === 0 ? (
                                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No farms found</TableCell></TableRow>
                            ) : paginatedFarms.map(f => (
                                <TableRow key={f.farmId}>
                                    <TableCell className="font-medium">{f.farmName}</TableCell>
                                    <TableCell className="text-right text-green-600">{formatCurrency(f.totalIncomeAmount)}</TableCell>
                                    <TableCell className="text-right text-red-600">{formatCurrency(f.totalExpenseAmount)}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(f.netPosition)}</TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-red-500 hover:text-red-700"
                                            title="Delete farm"
                                            onClick={() => setDeletingFarm(f)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <PaginationControls pageNumber={page + 1} totalPages={totalPages} hasPrev={page > 0} hasNext={page + 1 < totalPages} onPrev={() => setPage(p => Math.max(0, p - 1))} onNext={() => setPage(p => Math.min(totalPages - 1, p + 1))} onPageNumberChange={n => setPage(n - 1)} itemCount={farms.length} itemLabel="farm" loading={loading} />
                </CardContent>
            </Card>

            <ConfirmDialog
                open={!!deletingFarm}
                onClose={() => !deleting && setDeletingFarm(null)}
                onConfirm={handleDelete}
                submitting={deleting}
                title="Delete Farm"
                description={
                    deletingFarm
                        ? `Delete "${deletingFarm.farmName}"? This soft-deletes the farm and every user under it. The farm and its data will no longer be accessible.`
                        : undefined
                }
                confirmText="DELETE"
                buttonLabel="Delete Farm"
            />
        </div>
    );
}