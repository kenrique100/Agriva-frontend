import * as XLSX from 'xlsx';
import {
    Download, FileSpreadsheet, Map, Sprout, Calendar,
    Package, FlaskConical, Factory, Utensils,
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useFeatureFlags } from '@/context/FeatureFlagContext';

/* ---------------- Financial templates ---------------- */

const INCOME_HEADERS = ["reason", "quantity", "amountReceived", "expectedAmount", "category", "incomeDate", "currency"];
const INCOME_SAMPLE = [
    ["Maize Sales - Batch 1", 1, 15000, 15000, "CROP_SALES", "2024-01-15", "XAF"],
    ["Tilapia Harvest", 10, 8500, 8500, "FISH_SALES", "2024-02-01", "XAF"],
];

const EXPENSE_HEADERS = ["reason", "qtyPurchased", "amountPaid", "expectedAmount", "category", "expenseDate", "currency"];
const EXPENSE_SAMPLE = [
    ["Hybrid Maize Seeds", 10, 2500, 2500, "SEEDS", "2024-01-20", "XAF"],
    ["NPK Fertilizer", 5, 3200, 3200, "FERTILIZERS", "2024-02-05", "XAF"],
];

/* ---------------- Personnel templates ---------------- */

const TASK_HEADERS = ["personnel_email", "title", "description", "deadline", "expected_hours"];
const TASK_SAMPLE = [
    ["john@farm.com", "Harvest Plot A", "Bring harvester", "2026-12-31", 8],
    ["mary@farm.com", "Feed the poultry", "Morning + evening", "2026-12-15", 4],
];

const SALARY_HEADERS = ["personnel_email", "amount", "payment_date"];
const SALARY_SAMPLE = [
    ["john@farm.com", 50000, "2026-10-21"],
    ["mary@farm.com", 45000, "2026-10-21"],
];

/* ---------------- Crop Management templates ---------------- */

const FIELD_HEADERS = ["name", "size_hectares", "soil_type"];
const FIELD_SAMPLE = [
    ["North Plot", 2.5, "Loamy"],
    ["South Plot", 1.2, "Clay"],
];

const CROP_HEADERS = ["name", "variety", "expected_days_to_harvest"];
const CROP_SAMPLE = [
    ["Maize", "Hybrid 123", 90],
    ["Tomato", "Roma", 75],
];

const CYCLE_HEADERS = ["field_name", "crop_name", "variety", "planting_date", "notes"];
const CYCLE_SAMPLE = [
    ["North Plot", "Maize", "Hybrid 123", "2026-11-01", "Spring planting"],
    ["South Plot", "Tomato", "Roma", "2026-11-15", "Test batch"],
];

/* ---------------- Feed Management templates ---------------- */

const FEED_INGREDIENT_HEADERS = [
    "name", "unit", "quantity", "cost_per_unit",
    "currency", "supplier", "density_kg_per_l",
];
const FEED_INGREDIENT_SAMPLE = [
    ["Maize", "KG", 500, 500, "XAF", "Local supplier", ""],
    ["Palm Oil", "L", 50, 1500, "XAF", "Local supplier", 0.90],
];

const FEED_FORMULATION_HEADERS = [
    "name", "target_species", "mode", "target_quantity_kg",
    "ingredient_name", "quantity_kg", "target_cp_value",
];
const FEED_FORMULATION_SAMPLE = [
    ["Tilapia Starter", "TILAPIA", "CUSTOM", 100, "Maize", 70, ""],
    ["Tilapia Starter", "TILAPIA", "CUSTOM", 100, "Soya beans", 30, ""],
];

const FEED_PRODUCTION_HEADERS = ["formulation_name", "produced_kg", "production_date", "notes"];
const FEED_PRODUCTION_SAMPLE = [
    ["Tilapia Starter", 100, "2026-11-10", "Morning batch"],
    ["Tilapia Starter", 350, "2026-11-11", ""],
];

const FEED_FEEDING_HEADERS = ["consumer_type", "consumer_name", "quantity_kg", "fed_at", "notes"];
const FEED_FEEDING_SAMPLE = [
    ["FISHERY", "Pond 1", 25, "2026-11-10", "Morning ration"],
    ["POULTRY", "House A", 15, "2026-11-10", ""],
];

/* ---------------- helper ---------------- */

const downloadExcel = (headers, data, filename, sheetName) => {
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, filename);
};

/* ---------------- shared card ---------------- */

function TemplateCard({ icon: Icon, iconColor, bgColor, title, headers, onDownload }) {
    return (
        <div className="border rounded-md bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:shadow transition-shadow">
            <div className="space-y-1">
                <div className="flex items-center gap-2 font-medium text-gray-900">
                    <Icon className={`h-4 w-4 ${iconColor}`} /> {title}
                </div>
                <p className="text-xs text-gray-500">Headers: {headers.join(', ')}</p>
            </div>
            <Button
                variant="outline"
                className={`shrink-0 ${bgColor}`}
                onClick={onDownload}
            >
                <Download className="w-4 h-4 mr-2" /> Download
            </Button>
        </div>
    );
}

export default function Templates() {
    const { isEnabled } = useFeatureFlags();
    const feedingEnabled = isEnabled('feeding');

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-10">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">Import Templates</h2>
                <p className="text-sm text-gray-600 mt-1">
                    Download the sample files below to prepare your data for bulk upload.
                    Do not change the column headers.
                </p>
            </div>

            <div className="flex flex-col gap-4">
                {/* FINANCIALS */}
                <div className="mt-2">
                    <h3 className="text-sm font-bold text-gray-900 mb-4">Financial Templates</h3>
                    <div className="flex flex-col gap-4">
                        <TemplateCard
                            icon={FileSpreadsheet}
                            iconColor="text-green-600"
                            bgColor="bg-green-50 text-green-700 hover:bg-green-100"
                            title="Income Template"
                            headers={INCOME_HEADERS}
                            onDownload={() => downloadExcel(
                                INCOME_HEADERS, INCOME_SAMPLE, "income_template.xlsx", "Income"
                            )}
                        />
                        <TemplateCard
                            icon={FileSpreadsheet}
                            iconColor="text-red-600"
                            bgColor="bg-red-50 text-red-700 hover:bg-red-100"
                            title="Expense Template"
                            headers={EXPENSE_HEADERS}
                            onDownload={() => downloadExcel(
                                EXPENSE_HEADERS, EXPENSE_SAMPLE, "expense_template.xlsx", "Expenses"
                            )}
                        />
                    </div>
                </div>

                {/* PERSONNEL */}
                <div className="mt-4 pt-4 border-t">
                    <h3 className="text-sm font-bold text-gray-900 mb-4">Personnel Templates</h3>
                    <div className="flex flex-col gap-4">
                        <TemplateCard
                            icon={FileSpreadsheet}
                            iconColor="text-blue-600"
                            bgColor="bg-blue-50 text-blue-700 hover:bg-blue-100"
                            title="Task Template"
                            headers={TASK_HEADERS}
                            onDownload={() => downloadExcel(
                                TASK_HEADERS, TASK_SAMPLE, "task_template.xlsx", "Tasks"
                            )}
                        />
                        <TemplateCard
                            icon={FileSpreadsheet}
                            iconColor="text-purple-600"
                            bgColor="bg-purple-50 text-purple-700 hover:bg-purple-100"
                            title="Salary Template"
                            headers={SALARY_HEADERS}
                            onDownload={() => downloadExcel(
                                SALARY_HEADERS, SALARY_SAMPLE, "salary_template.xlsx", "Salaries"
                            )}
                        />
                    </div>
                </div>

                {/* CROP MANAGEMENT */}
                <div className="mt-4 pt-4 border-t">
                    <h3 className="text-sm font-bold text-gray-900 mb-4">Crop Management Templates</h3>
                    <div className="flex flex-col gap-4">
                        <TemplateCard
                            icon={Map}
                            iconColor="text-amber-600"
                            bgColor="bg-amber-50 text-amber-700 hover:bg-amber-100"
                            title="Fields Template"
                            headers={FIELD_HEADERS}
                            onDownload={() => downloadExcel(
                                FIELD_HEADERS, FIELD_SAMPLE, "fields_template.xlsx", "Fields"
                            )}
                        />
                        <TemplateCard
                            icon={Sprout}
                            iconColor="text-emerald-600"
                            bgColor="bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            title="Crop Catalog Template"
                            headers={CROP_HEADERS}
                            onDownload={() => downloadExcel(
                                CROP_HEADERS, CROP_SAMPLE, "crops_template.xlsx", "Crops"
                            )}
                        />
                        <TemplateCard
                            icon={Calendar}
                            iconColor="text-indigo-600"
                            bgColor="bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                            title="Crop Cycles Template"
                            headers={CYCLE_HEADERS}
                            onDownload={() => downloadExcel(
                                CYCLE_HEADERS, CYCLE_SAMPLE, "cycles_template.xlsx", "Crop Cycles"
                            )}
                        />
                    </div>
                </div>

                {/* FEED MANAGEMENT — shown when feeding module is enabled */}
                {feedingEnabled && (
                    <div className="mt-4 pt-4 border-t">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-2">
                            <h3 className="text-sm font-bold text-gray-900">Feed Management Templates</h3>
                            <span className="text-[11px] text-muted-foreground bg-slate-50 px-2 py-1 rounded border">
                                Upload these from the corresponding{' '}
                                <code className="bg-slate-200 px-1 rounded font-semibold text-slate-700">
                                    Feed Management
                                </code>{' '}
                                page
                            </span>
                        </div>

                        <div className="flex flex-col gap-4">
                            <TemplateCard
                                icon={Package}
                                iconColor="text-orange-600"
                                bgColor="bg-orange-50 text-orange-700 hover:bg-orange-100"
                                title="Feed Ingredients Template"
                                headers={FEED_INGREDIENT_HEADERS}
                                onDownload={() => downloadExcel(
                                    FEED_INGREDIENT_HEADERS,
                                    FEED_INGREDIENT_SAMPLE,
                                    "feed_ingredients_template.xlsx",
                                    "Ingredients"
                                )}
                            />
                            <TemplateCard
                                icon={FlaskConical}
                                iconColor="text-violet-600"
                                bgColor="bg-violet-50 text-violet-700 hover:bg-violet-100"
                                title="Feed Formulations Template"
                                headers={FEED_FORMULATION_HEADERS}
                                onDownload={() => downloadExcel(
                                    FEED_FORMULATION_HEADERS,
                                    FEED_FORMULATION_SAMPLE,
                                    "feed_formulations_template.xlsx",
                                    "Formulations"
                                )}
                            />
                            <TemplateCard
                                icon={Factory}
                                iconColor="text-slate-600"
                                bgColor="bg-slate-50 text-slate-700 hover:bg-slate-100"
                                title="Feed Productions Template"
                                headers={FEED_PRODUCTION_HEADERS}
                                onDownload={() => downloadExcel(
                                    FEED_PRODUCTION_HEADERS,
                                    FEED_PRODUCTION_SAMPLE,
                                    "feed_productions_template.xlsx",
                                    "Productions"
                                )}
                            />
                            <TemplateCard
                                icon={Utensils}
                                iconColor="text-teal-600"
                                bgColor="bg-teal-50 text-teal-700 hover:bg-teal-100"
                                title="Feed Feedings Template"
                                headers={FEED_FEEDING_HEADERS}
                                onDownload={() => downloadExcel(
                                    FEED_FEEDING_HEADERS,
                                    FEED_FEEDING_SAMPLE,
                                    "feed_feedings_template.xlsx",
                                    "Feedings"
                                )}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}