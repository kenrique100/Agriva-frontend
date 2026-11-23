/** Build a CSV string from rows + column defs and trigger a browser download. */
export function exportCsv(filename, rows, columns) {
    const safe = (v) => {
        if (v == null) return '';
        const s = String(v).replace(/"/g, '""');
        return /[",\n]/.test(s) ? `"${s}"` : s;
    };
    const header = columns.map((c) => safe(c.label)).join(',');
    const body = (rows || [])
        .map((r) => columns.map((c) => safe(r[c.key])).join(','))
        .join('\n');
    const csv = `${header}\n${body}`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
}