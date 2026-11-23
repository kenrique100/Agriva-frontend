import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { exportCsv } from '@/utils/csv';

export default function ExportButton({ rows, columns, filename }) {
    return (
        <Button variant="outline" className="bg-white"
                onClick={() => exportCsv(`${filename}_${new Date().toISOString().split('T')[0]}.csv`, rows, columns)}>
            <Download className="h-4 w-4 mr-2" /> Export
        </Button>
    );
}