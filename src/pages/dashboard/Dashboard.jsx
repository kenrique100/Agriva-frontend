import { useFetch } from '../../hooks/useFetch';
import { TrendingUp, TrendingDown, Wallet, Activity } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../../components/StatCard';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Dashboard() {
    const { data, loading } = useFetch('/dashboard/me');

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading dashboard...</div>;
    if (!data) return <div className="p-8 text-center text-red-500">Failed to load data.</div>;

    const { farm, transactions } = data;

    const chartData = [
        { name: 'Income', value: farm.totalIncome || 0, color: '#22c55e' },
        { name: 'Expense', value: farm.totalExpense || 0, color: '#ef4444' },
    ];

    if (farm.totalInvestment !== undefined) {
        chartData.push({ name: 'Investment', value: farm.totalInvestment || 0, color: '#3b82f6' });
    }

    return (
        <div className="space-y-6">
            {/* Top Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Income" value={farm.totalIncome} icon={TrendingUp} color="text-green-600" bgColor="bg-green-50" />
                <StatCard title="Total Expense" value={farm.totalExpense} icon={TrendingDown} color="text-red-600" bgColor="bg-red-50" />
                {farm.totalInvestment !== undefined && (
                    <StatCard title="Total Investment" value={farm.totalInvestment} icon={Wallet} color="text-blue-600" bgColor="bg-blue-50" />
                )}
                <StatCard title="Transactions" value={farm.totalTransactions} icon={Activity} color="text-purple-600" bgColor="bg-purple-50" isCurrency={false} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chart */}
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Financial Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                        {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                    </Pie>
                                    <Tooltip formatter={(value) => formatCurrency(value)} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Recent Transactions */}
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Recent Transactions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Ref</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead className="text-right">Income</TableHead>
                                    <TableHead className="text-right">Expense</TableHead>
                                    {farm.totalInvestment !== undefined && <TableHead className="text-right">Investment</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!transactions || transactions.length === 0 ? (
                                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No transactions found</TableCell></TableRow>
                                ) : (
                                    transactions.slice(0, 5).map(tx => (
                                        <TableRow key={tx.id}>
                                            <TableCell className="font-medium">{tx.transactionRef}</TableCell>
                                            <TableCell className="text-muted-foreground">{formatDate(tx.occurredAt)}</TableCell>
                                            <TableCell className="text-right text-green-600">+{formatCurrency(tx.income)}</TableCell>
                                            <TableCell className="text-right text-red-600">-{formatCurrency(tx.expense)}</TableCell>
                                            {farm.totalInvestment !== undefined && <TableCell className="text-right text-blue-600">{formatCurrency(tx.investment)}</TableCell>}
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}