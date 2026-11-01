import { Card, CardContent } from "@/components/ui/card.jsx";

export default function StatCard({ title, value, icon: Icon, color, bgColor, isCurrency = true }) {
    return (
        <Card className="border-none shadow-sm">
            <CardContent className="flex items-center p-6">
                <div className={`p-4 rounded-xl ${bgColor} ${color} mr-4`}>
                    <Icon className="w-6 h-6" />
                </div>
                <div>
                    <p className="text-sm font-medium text-muted-foreground">{title}</p>
                    <h3 className="text-2xl font-bold text-foreground">
                        {isCurrency ? `$${Number(value || 0).toFixed(2)}` : value}
                    </h3>
                </div>
            </CardContent>
        </Card>
    );
}