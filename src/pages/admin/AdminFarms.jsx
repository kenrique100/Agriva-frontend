import { useFetch } from '../../hooks/useFetch';
import { formatCurrency } from '../../utils/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminFarms() {
    const { data: response, loading } = useFetch('/users/admin/all-farms');
    const farms = response?.farms || [];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold tracking-tight">All Farms</h2>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Farm Overview</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Farm Name</TableHead>
                                <TableHead className="text-right">Total Income</TableHead>
                                <TableHead className="text-right">Total Expense</TableHead>
                                <TableHead className="text-right">Net Position</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-8">Loading...</TableCell></TableRow>
                            ) : farms.length === 0 ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No farms found</TableCell></TableRow>
                            ) : (
                                farms.map(f => (
                                    <TableRow key={f.farmId}>
                                        <TableCell className="font-medium">{f.farmName}</TableCell>
                                        <TableCell className="text-right text-green-600">{formatCurrency(f.totalIncomeAmount)}</TableCell>
                                        <TableCell className="text-right text-red-600">{formatCurrency(f.totalExpenseAmount)}</TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(f.netPosition)}</TableCell>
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