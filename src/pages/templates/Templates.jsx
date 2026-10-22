import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet, Map, Sprout, Calendar } from 'lucide-react';
import { Button } from "@/components/ui/button";

// --- Existing Financial Templates ---
const INCOME_HEADERS = ["reason", "quantity", "amountReceived", "expectedAmount", "category", "incomeDate", "currency"];
const INCOME_SAMPLE = [
    ["Maize Sales - Batch 1", 1, 15000, 15000, "CROP_SALES", "2024-01-15", "XAF"],
    ["Tilapia Harvest", 10, 8500, 8500, "FISH_SALES", "2024-02-01", "XAF"]
];

const EXPENSE_HEADERS = ["reason", "qtyPurchased", "amountPaid", "expectedAmount", "category", "expenseDate", "currency"];
const EXPENSE_SAMPLE = [
    ["Hybrid Maize Seeds", 10, 2500, 2500, "SEEDS", "2024-01-20", "XAF"],
    ["NPK Fertilizer", 5, 3200, 3200, "FERTILIZERS", "2024-02-05", "XAF"]
];

// --- Existing Personnel Templates ---
const TASK_HEADERS = ["personnel_email", "title", "description", "deadline", "expected_hours"];
const TASK_SAMPLE = [
    ["john@farm.com", "Harvest Plot A", "Bring harvester", "2026-12-31", 8],
    ["mary@farm.com", "Feed the poultry", "Morning + evening", "2026-12-15", 4]
];

const SALARY_HEADERS = ["personnel_email", "amount", "payment_date"];
const SALARY_SAMPLE = [
    ["john@farm.com", 50000, "2026-10-21"],
    ["mary@farm.com", 45000, "2026-10-21"]
];

// --- NEW Crop Management Templates ---
const FIELD_HEADERS = ["name", "size_hectares", "soil_type"];
const FIELD_SAMPLE = [
    ["North Plot", 2.5, "Loamy"],
    ["South Plot", 1.2, "Clay"]
];

const CROP_HEADERS = ["name", "variety", "expected_days_to_harvest"];
const CROP_SAMPLE = [
    ["Maize", "Hybrid 123", 90],
    ["Tomato", "Roma", 75]
];

const CYCLE_HEADERS = ["field_name", "crop_name", "variety", "planting_date", "notes"];
const CYCLE_SAMPLE = [
    ["North Plot", "Maize", "Hybrid 123", "2026-11-01", "Spring planting"],
    ["South Plot", "Tomato", "Roma", "2026-11-15", "Test batch"]
];

const downloadExcel = (headers, data, filename, sheetName) => {
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, filename);
};

export default function Templates() {
    return (
        <div className="max-w-3xl space-y-6">
            <div>
                <h2 className="text-xl font-bold text-gray-900">Import Templates</h2>
                <p className="text-sm text-gray-600 mt-1">
                    Download the sample files below to prepare your data for bulk upload.
                    Do not change the column headers.
                </p>
            </div>

            <div className="flex flex-col gap-4">
                {/* FINANCIALS */}
                <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 font-medium text-gray-900">
                            <FileSpreadsheet className="h-4 w-4 text-green-600" /> Income Template
                        </div>
                        <p className="text-xs text-gray-500">Headers: {INCOME_HEADERS.join(', ')}</p>
                    </div>
                    <Button variant="outline" className="shrink-0 bg-green-50 text-green-700"
                            onClick={() => downloadExcel(INCOME_HEADERS, INCOME_SAMPLE, "income_template.xlsx", "Income")}>
                        <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                </div>

                <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 font-medium text-gray-900">
                            <FileSpreadsheet className="h-4 w-4 text-red-600" /> Expense Template
                        </div>
                        <p className="text-xs text-gray-500">Headers: {EXPENSE_HEADERS.join(', ')}</p>
                    </div>
                    <Button variant="outline" className="shrink-0 bg-red-50 text-red-700"
                            onClick={() => downloadExcel(EXPENSE_HEADERS, EXPENSE_SAMPLE, "expense_template.xlsx", "Expenses")}>
                        <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                </div>

                {/* PERSONNEL */}
                <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 font-medium text-gray-900">
                            <FileSpreadsheet className="h-4 w-4 text-blue-600" /> Task Template
                        </div>
                        <p className="text-xs text-gray-500">Headers: {TASK_HEADERS.join(', ')}</p>
                    </div>
                    <Button variant="outline" className="shrink-0 bg-blue-50 text-blue-700"
                            onClick={() => downloadExcel(TASK_HEADERS, TASK_SAMPLE, "task_template.xlsx", "Tasks")}>
                        <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                </div>

                <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 font-medium text-gray-900">
                            <FileSpreadsheet className="h-4 w-4 text-purple-600" /> Salary Template
                        </div>
                        <p className="text-xs text-gray-500">Headers: {SALARY_HEADERS.join(', ')}</p>
                    </div>
                    <Button variant="outline" className="shrink-0 bg-purple-50 text-purple-700"
                            onClick={() => downloadExcel(SALARY_HEADERS, SALARY_SAMPLE, "salary_template.xlsx", "Salaries")}>
                        <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                </div>

                {/* CROP MANAGEMENT */}
                <div className="mt-4 pt-4 border-t">
                    <h3 className="text-sm font-bold text-gray-900 mb-4">Crop Management Templates</h3>

                    <div className="flex flex-col gap-4">
                        <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 font-medium text-gray-900">
                                    <Map className="h-4 w-4 text-amber-600" /> Fields Template
                                </div>
                                <p className="text-xs text-gray-500">Headers: {FIELD_HEADERS.join(', ')}</p>
                            </div>
                            <Button variant="outline" className="shrink-0 bg-amber-50 text-amber-700"
                                    onClick={() => downloadExcel(FIELD_HEADERS, FIELD_SAMPLE, "fields_template.xlsx", "Fields")}>
                                <Download className="w-4 h-4 mr-2" /> Download
                            </Button>
                        </div>

                        <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 font-medium text-gray-900">
                                    <Sprout className="h-4 w-4 text-emerald-600" /> Crop Catalog Template
                                </div>
                                <p className="text-xs text-gray-500">Headers: {CROP_HEADERS.join(', ')}</p>
                            </div>
                            <Button variant="outline" className="shrink-0 bg-emerald-50 text-emerald-700"
                                    onClick={() => downloadExcel(CROP_HEADERS, CROP_SAMPLE, "crops_template.xlsx", "Crops")}>
                                <Download className="w-4 h-4 mr-2" /> Download
                            </Button>
                        </div>

                        <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 font-medium text-gray-900">
                                    <Calendar className="h-4 w-4 text-indigo-600" /> Crop Cycles Template
                                </div>
                                <p className="text-xs text-gray-500">Headers: {CYCLE_HEADERS.join(', ')}</p>
                            </div>
                            <Button variant="outline" className="shrink-0 bg-indigo-50 text-indigo-700"
                                    onClick={() => downloadExcel(CYCLE_HEADERS, CYCLE_SAMPLE, "cycles_template.xlsx", "Crop Cycles")}>
                                <Download className="w-4 h-4 mr-2" /> Download
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 text-sm text-yellow-800">
                <p className="font-semibold mb-1">Formatting Notes:</p>
                <ul className="list-disc pl-5 space-y-1">
                    <li>Dates must be <code className="bg-yellow-100 px-1 py-0.5 rounded">YYYY-MM-DD</code> (e.g., 2026-12-31).</li>
                    <li>Currency and Categories must match system enums.</li>
                    <li>For <strong>Task/Salary</strong>: <code className="bg-yellow-100 px-1 rounded">personnel_email</code> must already exist on the farm.</li>
                    <li>For <strong>Crop Cycles</strong>: <code className="bg-yellow-100 px-1 rounded">field_name</code> and <code className="bg-yellow-100 px-1 rounded">crop_name</code> must already exist in your database. Variety is optional.</li>
                </ul>
            </div>
        </div>
    );
}