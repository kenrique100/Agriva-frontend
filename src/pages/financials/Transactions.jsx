import { useFetch } from '../../hooks/useFetch';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Transactions() {
    const { data: response, loading } = useFetch('/transactions');
    const transactions = response?.content || [];

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">All Transactions</h2>

            <div className="rounded-md border bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Ref</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Notes</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : transactions.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No transactions found</TableCell></TableRow>
                        ) : (
                            transactions.map(tx => (
                                <TableRow key={tx.id}>
                                    <TableCell className="font-medium">{tx.transactionRef}</TableCell>
                                    <TableCell>{formatDate(tx.occurredAt)}</TableCell>
                                    <TableCell>
                                        <Badge variant={tx.status === 'POSTED' ? 'default' : 'secondary'}>
                                            {tx.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{tx.notes || 'No notes'}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}