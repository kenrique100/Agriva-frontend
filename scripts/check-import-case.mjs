// Fails the build if any "@/..." import's casing doesn't match a file on disk.
//
// Why this exists: Windows NTFS is case-insensitive — `import ... from
// "@/components/ui/Confirm-Dialog"` silently resolves to `confirm-dialog.jsx`
// during local `npm run build`, then fails inside the Linux Docker build
// (`node:22-alpine`) with `UNLOADABLE_DEPENDENCY`. This script compares each
// import's casing against the real directory listing, so it catches the bug
// before Docker does — on Windows, on Linux, and in CI.
//
// Runs from "prebuild" in package.json, so `npm run build` and the Dockerfile's
// `RUN npm run build` both go through this check first.

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDir, '..');
const srcRoot = join(projectRoot, 'src');

const EXTS = ['', '.jsx', '.js', '.tsx', '.ts'];
const IMPORT_RE = /from\s+["']@\/([^"']+)["']/g;
const SOURCE_RE = /\.(jsx?|tsx?)$/;

function walk(dir, out = []) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (SOURCE_RE.test(e.name)) out.push(p);
    }
    return out;
}

/**
 * True only if every path segment exists with EXACT casing. Verified by
 * listing each parent directory and comparing strings — Windows statSync /
 * existsSync are case-insensitive and would return true for the wrong case.
 */
function exactCaseExists(absPath) {
    const m = absPath.match(/^([A-Za-z]:)?[\\/](.*)$/);
    if (!m) return false;
    const drive = m[1] || '';
    const segments = m[2].split(/[\\/]/).filter(Boolean);

    let cur = drive + sep; // "C:\" on Windows, "/" on Linux
    for (const seg of segments) {
        let entries;
        try {
            entries = readdirSync(cur);
        } catch {
            return false;
        }
        if (!entries.includes(seg)) return false;
        cur = cur.endsWith(sep) ? cur + seg : cur + sep + seg;
    }
    return true;
}

/** Returns the exact-cased target path for `@/rel`, or null if none exists. */
function findExactCasedTarget(rel) {
    for (const ext of EXTS) {
        const candidate = join(srcRoot, rel + ext);
        if (exactCaseExists(candidate)) return candidate;
    }
    return null;
}

const mismatches = [];

for (const file of walk(srcRoot)) {
    const text = readFileSync(file, 'utf8');
    IMPORT_RE.lastIndex = 0;
    let m;
    while ((m = IMPORT_RE.exec(text)) !== null) {
        const rel = m[1];
        if (!findExactCasedTarget(rel)) {
            const line = text.slice(0, m.index).split('\n').length;
            const from = file.slice(projectRoot.length + 1).split(sep).join('/');
            mismatches.push({ file: from, line, importPath: rel });
        }
    }
}

if (mismatches.length > 0) {
    console.error('Import casing mismatch — these will fail on Linux/Docker:\n');
    for (const x of mismatches) {
        console.error(`  ${x.file}:${x.line}  →  @/${x.importPath}`);
    }
    console.error(`\n${mismatches.length} mismatch(es). Fix the import's casing to match the file on disk.`);
    process.exit(1);
}

console.log('Import case check: OK');