import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import type { SavedStore } from '../types/auth';
import type { Product } from '../types/product';

export interface EmployeeRecord {
    ID: string;
    Name: string;
    Type: string;
    Which: string;
    Phone: string;
    Email: string;
    'Start Date': string;
    'Payment Amount': string;
    'Amount In Text': string;
    'Account Number': string;
    IFSC: string;
    'Branch Name': string;
    PAN: string;
    UAN: string;
    'Bank Name': string;
}

export interface PayrollHistoryRecord {
    id: number;
    emp_id: string;
    month: string;
    generated_at: string;
    basic: number;
    hra: number;
    special: number;
    pf: number;
    pt: number;
    tds: number;
    net_pay: number;
}

export interface EstimatorProject {
    id: number;
    name: string;
    client: string;
    base_rate: number;
    volatility_buffer: number;
    currency: 'INR' | 'USD';
    include_gst: boolean;
    created_at?: string;
}

export interface EstimatorFeature {
    id: number;
    project_id: number;
    name: string;
    hours: number;
    multiplier: number;
    phase: string;
}

export interface ProductEditLog {
    id: number;
    store_id: string;
    product_id: number;
    field: string;
    old_value: string;
    new_value: string;
    edited_at: string;
}

const IDB_NAME = 'workflow_tools_sqlite_store';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'active_workspace';

const getSqlWasmUrl = (): string => {
    if (import.meta.env.VITEST) {
        return 'public/sql-wasm.wasm';
    }
    const raw = import.meta.env.BASE_URL || '/';
    const clean = raw.endsWith('/') ? raw : `${raw}/`;
    return `${clean}sql-wasm.wasm`;
};

const readIndexedDbBytes = async (): Promise<Uint8Array | null> => {
    if (typeof indexedDB === 'undefined') return null;
    return new Promise((resolve) => {
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                req.result.createObjectStore(IDB_STORE);
            };
            req.onsuccess = () => {
                try {
                    const tx = req.result.transaction(IDB_STORE, 'readonly');
                    const getReq = tx.objectStore(IDB_STORE).get(IDB_KEY);
                    getReq.onsuccess = () => {
                        resolve(getReq.result instanceof Uint8Array ? getReq.result : null);
                    };
                    getReq.onerror = () => resolve(null);
                } catch {
                    resolve(null);
                }
            };
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
};

const writeIndexedDbBytes = async (bytes: Uint8Array): Promise<void> => {
    if (typeof indexedDB === 'undefined') return;
    return new Promise((resolve) => {
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                req.result.createObjectStore(IDB_STORE);
            };
            req.onsuccess = () => {
                try {
                    const tx = req.result.transaction(IDB_STORE, 'readwrite');
                    tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => resolve();
                } catch {
                    resolve();
                }
            };
            req.onerror = () => resolve();
        } catch {
            resolve();
        }
    });
};

type Listener = () => void;

class SqliteWorkspaceService {
    private sqlPromise: Promise<SqlJsStatic> | null = null;
    private initPromise: Promise<void> | null = null;
    private db: Database | null = null;
    private fileHandle: FileSystemFileHandle | null = null;
    private dbName = 'Browser SQLite';
    private listeners = new Set<Listener>();
    private persistTimer: ReturnType<typeof setTimeout> | null = null;

    private getSql(): Promise<SqlJsStatic> {
        if (!this.sqlPromise) {
            const p = initSqlJs({ locateFile: () => getSqlWasmUrl() });
            this.sqlPromise = p;
            return p;
        }
        return this.sqlPromise;
    }

    subscribe(listener: Listener): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private notify() {
        this.listeners.forEach((fn) => fn());
    }

    isReady(): boolean {
        return this.db !== null;
    }

    getDbName(): string {
        return this.dbName;
    }

    hasFileHandle(): boolean {
        return this.fileHandle !== null;
    }

    async init(): Promise<void> {
        if (this.db) return;
        if (!this.initPromise) {
            this.initPromise = (async () => {
                const SQL = await this.getSql();
                const savedBytes = await readIndexedDbBytes();
                this.db = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
                this.dbName = savedBytes ? 'Browser SQLite (Restored)' : 'Browser SQLite';
                this.runMigrations();
                this.notify();
            })();
        }
        return this.initPromise;
    }

    /** Used in unit tests to inject a pre-initialized Database instance synchronously. */
    setDatabaseForTesting(db: Database, name = 'Test SQLite') {
        this.db = db;
        this.fileHandle = null;
        this.dbName = name;
        this.runMigrations();
        this.notify();
    }

    private runMigrations() {
        if (!this.db) return;

        this.db.run(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                version INTEGER NOT NULL,
                applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
        `);

        let currentVersion = 0;
        try {
            const res = this.db.exec('SELECT MAX(version) as v FROM schema_migrations');
            if (res.length > 0 && res[0].values.length > 0 && res[0].values[0][0] !== null) {
                currentVersion = Number(res[0].values[0][0]);
            }
        } catch {
            currentVersion = 0;
        }

        const migrations: { version: number; up: string }[] = [
            {
                version: 1,
                up: `
                    CREATE TABLE IF NOT EXISTS employees (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        emp_id TEXT UNIQUE,
                        name TEXT,
                        type TEXT,
                        which_role TEXT,
                        phone TEXT,
                        email TEXT,
                        start_date TEXT,
                        payment_amount TEXT,
                        amount_in_text TEXT,
                        account_number TEXT,
                        ifsc TEXT,
                        branch_name TEXT
                    );
                    CREATE TABLE IF NOT EXISTS settings (
                        key TEXT PRIMARY KEY,
                        value TEXT
                    );
                `,
            },
            {
                version: 2,
                up: `
                    ALTER TABLE employees ADD COLUMN pan TEXT;
                    ALTER TABLE employees ADD COLUMN uan TEXT;
                    ALTER TABLE employees ADD COLUMN bank_name TEXT;
                `,
            },
            {
                version: 3,
                up: `
                    CREATE TABLE IF NOT EXISTS payroll_history (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        emp_id TEXT,
                        month TEXT,
                        generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        basic REAL,
                        hra REAL,
                        special REAL,
                        pf REAL,
                        pt REAL,
                        tds REAL,
                        net_pay REAL
                    );
                `,
            },
            {
                version: 4,
                up: `
                    CREATE TABLE IF NOT EXISTS bpu_stores (
                        id TEXT PRIMARY KEY,
                        platform TEXT NOT NULL,
                        store_url TEXT NOT NULL,
                        consumer_key TEXT NOT NULL,
                        consumer_secret TEXT NOT NULL,
                        label TEXT,
                        last_used_at TEXT
                    );
                    CREATE TABLE IF NOT EXISTS bpu_products_cache (
                        store_id TEXT NOT NULL,
                        product_id INTEGER NOT NULL,
                        payload_json TEXT NOT NULL,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (store_id, product_id)
                    );
                    CREATE TABLE IF NOT EXISTS bpu_edit_log (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        store_id TEXT NOT NULL,
                        product_id INTEGER NOT NULL,
                        field TEXT NOT NULL,
                        old_value TEXT,
                        new_value TEXT,
                        edited_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    );
                `,
            },
            {
                version: 5,
                up: `
                    CREATE TABLE IF NOT EXISTS projects (
                        id INTEGER PRIMARY KEY,
                        name TEXT NOT NULL,
                        client TEXT NOT NULL,
                        base_rate REAL NOT NULL,
                        volatility_buffer REAL NOT NULL,
                        currency TEXT NOT NULL,
                        include_gst INTEGER NOT NULL,
                        created_at TEXT
                    );
                    CREATE TABLE IF NOT EXISTS features (
                        id INTEGER PRIMARY KEY,
                        project_id INTEGER NOT NULL,
                        name TEXT NOT NULL,
                        hours REAL NOT NULL,
                        multiplier REAL NOT NULL,
                        phase TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS sms_recipients (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        payload_json TEXT NOT NULL,
                        status TEXT NOT NULL,
                        log TEXT
                    );
                    CREATE TABLE IF NOT EXISTS wa_contacts (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT,
                        phone TEXT,
                        extra_json TEXT
                    );
                `,
            },
        ];

        migrations.forEach((m) => {
            if (m.version > currentVersion) {
                try {
                    this.db!.exec(m.up);
                    this.db!.run('INSERT INTO schema_migrations (version) VALUES (?)', [m.version]);
                } catch (err) {
                    console.error(`Migration v${m.version} error:`, err);
                }
            }
        });
    }

    private schedulePersist() {
        if (!this.db) return;
        const snapshot = this.db.export();
        if (this.persistTimer) clearTimeout(this.persistTimer);
        this.persistTimer = setTimeout(() => {
            void writeIndexedDbBytes(snapshot);
            if (this.fileHandle) {
                void this.writeToHandle(this.fileHandle, snapshot);
            }
        }, 120);
    }

    private async writeToHandle(handle: FileSystemFileHandle, bytes: Uint8Array): Promise<boolean> {
        try {
            const writable = await (
                handle as unknown as {
                    createWritable: () => Promise<{ write: (d: Uint8Array) => Promise<void>; close: () => Promise<void> }>;
                }
            ).createWritable();
            await writable.write(bytes);
            await writable.close();
            return true;
        } catch {
            return false;
        }
    }

    async openDatabaseFile(): Promise<{ success: boolean; name: string }> {
        const picker = (
            window as unknown as {
                showOpenFilePicker?: (opts: unknown) => Promise<FileSystemFileHandle[]>;
            }
        ).showOpenFilePicker;
        if (!picker) {
            throw new Error('File System Access API is not supported in this browser.');
        }

        const [handle] = await picker({
            types: [
                {
                    description: 'SQLite Database',
                    accept: { 'application/x-sqlite3': ['.sqlite', '.db'] },
                },
            ],
        });
        const file = await handle.getFile();
        const bytes = new Uint8Array(await file.arrayBuffer());
        const SQL = await this.getSql();
        this.db = new SQL.Database(bytes);
        this.fileHandle = handle;
        this.dbName = file.name;
        this.runMigrations();
        await writeIndexedDbBytes(this.db.export());
        this.notify();
        return { success: true, name: file.name };
    }

    async openDatabaseFromFileObject(file: File): Promise<{ success: boolean; name: string }> {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const SQL = await this.getSql();
        this.db = new SQL.Database(bytes);
        this.fileHandle = null;
        this.dbName = file.name;
        this.runMigrations();
        await writeIndexedDbBytes(this.db.export());
        this.notify();
        return { success: true, name: file.name };
    }

    async createNewDatabaseFile(): Promise<{ success: boolean; name: string }> {
        const SQL = await this.getSql();
        this.db = new SQL.Database();
        this.runMigrations();
        const data = this.db.export();

        const saver = (
            window as unknown as {
                showSaveFilePicker?: (opts: unknown) => Promise<FileSystemFileHandle>;
            }
        ).showSaveFilePicker;

        if (saver) {
            try {
                const handle = await saver({
                    suggestedName: 'workflow_tools_workspace.sqlite',
                    types: [
                        {
                            description: 'SQLite Database',
                            accept: { 'application/x-sqlite3': ['.sqlite'] },
                        },
                    ],
                });
                this.fileHandle = handle;
                this.dbName = handle.name || 'workflow_tools_workspace.sqlite';
                await this.writeToHandle(handle, data);
            } catch (err) {
                if ((err as Error)?.name === 'AbortError') {
                    this.fileHandle = null;
                    this.dbName = 'Browser SQLite';
                }
            }
        } else {
            this.fileHandle = null;
            this.dbName = 'Browser SQLite';
        }

        await writeIndexedDbBytes(data);
        this.notify();
        return { success: true, name: this.dbName };
    }

    async saveDatabase(): Promise<{ success: boolean; message?: string }> {
        if (!this.db) return { success: false, message: 'Database not initialized' };
        const data = this.db.export();
        await writeIndexedDbBytes(data);

        if (this.fileHandle) {
            const ok = await this.writeToHandle(this.fileHandle, data);
            if (ok) return { success: true };
        }

        const saver = (
            window as unknown as {
                showSaveFilePicker?: (opts: unknown) => Promise<FileSystemFileHandle>;
            }
        ).showSaveFilePicker;
        if (saver) {
            try {
                const handle = await saver({
                    suggestedName: 'workflow_tools_workspace.sqlite',
                    types: [
                        {
                            description: 'SQLite Database',
                            accept: { 'application/x-sqlite3': ['.sqlite'] },
                        },
                    ],
                });
                this.fileHandle = handle;
                this.dbName = handle.name || 'workflow_tools_workspace.sqlite';
                await this.writeToHandle(handle, data);
                this.notify();
                return { success: true };
            } catch (err) {
                if ((err as Error)?.name === 'AbortError') {
                    return { success: false, message: 'Save cancelled.' };
                }
            }
        }

        this.downloadBackup();
        return { success: true, message: 'Downloaded .sqlite backup.' };
    }

    downloadBackup() {
        if (!this.db) return;
        const data = this.db.export();
        const blob = new Blob([new Uint8Array(data)], { type: 'application/x-sqlite3' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `workflow_tools_${new Date().toISOString().slice(0, 10)}.sqlite`;
        a.click();
        URL.revokeObjectURL(url);
    }

    query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
        if (!this.db) return [];
        const stmt = this.db.prepare(sql);
        stmt.bind(params as (string | number | null | Uint8Array)[]);
        const rows: T[] = [];
        while (stmt.step()) {
            rows.push(stmt.getAsObject() as T);
        }
        stmt.free();
        return rows;
    }

    run(sql: string, params: unknown[] = []): void {
        if (!this.db) return;
        this.db.run(sql, params as (string | number | null | Uint8Array)[]);
        this.schedulePersist();
        this.notify();
    }

    getSetting(key: string): string | null {
        if (!this.db) return null;
        const rows = this.query<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
        return rows.length > 0 ? rows[0].value : null;
    }

    saveSetting(key: string, value: string): void {
        if (!this.db) return;
        this.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
    }

    // --- Bulk Product Updater SQLite helpers ---

    getSavedStores(): SavedStore[] {
        const rows = this.query<{
            id: string;
            platform: string;
            store_url: string;
            consumer_key: string;
            consumer_secret: string;
            label: string | null;
            last_used_at: string;
        }>('SELECT * FROM bpu_stores ORDER BY last_used_at DESC');

        return rows.map((r) => ({
            id: r.id,
            platform: r.platform as SavedStore['platform'],
            storeUrl: r.store_url,
            consumerKey: r.consumer_key,
            consumerSecret: r.consumer_secret,
            label: r.label || undefined,
            lastUsedAt: r.last_used_at,
        }));
    }

    upsertSavedStore(store: SavedStore): void {
        if (!this.db) return;
        this.run(
            `INSERT OR REPLACE INTO bpu_stores (id, platform, store_url, consumer_key, consumer_secret, label, last_used_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                store.id,
                store.platform,
                store.storeUrl,
                store.consumerKey,
                store.consumerSecret,
                store.label || null,
                store.lastUsedAt,
            ],
        );
    }

    removeSavedStore(id: string): void {
        if (!this.db) return;
        this.run('DELETE FROM bpu_stores WHERE id = ?', [id]);
    }

    cacheProducts(storeId: string, products: Product[]): void {
        if (!this.db || !storeId) return;
        for (const p of products) {
            this.db.run(
                `INSERT OR REPLACE INTO bpu_products_cache (store_id, product_id, payload_json, updated_at)
                 VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
                [storeId, p.id, JSON.stringify(p)],
            );
        }
        this.schedulePersist();
        this.notify();
    }

    getCachedProducts(storeId: string): Product[] {
        const rows = this.query<{ payload_json: string }>(
            'SELECT payload_json FROM bpu_products_cache WHERE store_id = ? ORDER BY product_id ASC',
            [storeId],
        );
        const list: Product[] = [];
        for (const row of rows) {
            try {
                list.push(JSON.parse(row.payload_json) as Product);
            } catch {
                // Skip invalid row
            }
        }
        return list;
    }

    getCachedProductCount(storeId?: string): number {
        const rows = storeId
            ? this.query<{ cnt: number }>(
                  'SELECT COUNT(*) as cnt FROM bpu_products_cache WHERE store_id = ?',
                  [storeId],
              )
            : this.query<{ cnt: number }>('SELECT COUNT(*) as cnt FROM bpu_products_cache');
        return rows[0]?.cnt ?? 0;
    }

    logProductEdit(
        storeId: string,
        productId: number,
        field: string,
        oldValue: string,
        newValue: string,
    ): void {
        if (!this.db) return;
        this.run(
            `INSERT INTO bpu_edit_log (store_id, product_id, field, old_value, new_value)
             VALUES (?, ?, ?, ?, ?)`,
            [storeId, productId, field, oldValue, newValue],
        );
        this.notify();
    }

    getProductEditLogs(storeId?: string, limit = 50): ProductEditLog[] {
        return storeId
            ? this.query<ProductEditLog>(
                  'SELECT * FROM bpu_edit_log WHERE store_id = ? ORDER BY id DESC LIMIT ?',
                  [storeId, limit],
              )
            : this.query<ProductEditLog>(
                  'SELECT * FROM bpu_edit_log ORDER BY id DESC LIMIT ?',
                  [limit],
              );
    }

    // --- HR & Payroll helpers ---

    getEmployees(): EmployeeRecord[] {
        const rows = this.query<Record<string, unknown>>('SELECT * FROM employees');
        return rows.map((r) => ({
            ID: String(r.emp_id || r.id || ''),
            Name: String(r.name || ''),
            Type: String(r.type || 'Full Time'),
            Which: String(r.which_role || ''),
            Phone: String(r.phone || ''),
            Email: String(r.email || ''),
            'Start Date': String(r.start_date || ''),
            'Payment Amount': String(r.payment_amount || ''),
            'Amount In Text': String(r.amount_in_text || ''),
            'Account Number': String(r.account_number || ''),
            IFSC: String(r.ifsc || ''),
            'Branch Name': String(r.branch_name || ''),
            PAN: String(r.pan || ''),
            UAN: String(r.uan || ''),
            'Bank Name': String(r.bank_name || ''),
        }));
    }

    addEmployee(emp: EmployeeRecord): void {
        this.run(
            `INSERT INTO employees (
                emp_id, name, type, which_role, phone, email, start_date,
                payment_amount, amount_in_text, account_number, ifsc, branch_name,
                pan, uan, bank_name
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                emp.ID,
                emp.Name,
                emp.Type,
                emp.Which,
                emp.Phone,
                emp.Email,
                emp['Start Date'],
                emp['Payment Amount'],
                emp['Amount In Text'],
                emp['Account Number'],
                emp.IFSC,
                emp['Branch Name'],
                emp.PAN,
                emp.UAN,
                emp['Bank Name'],
            ],
        );
    }

    updateEmployee(emp: EmployeeRecord): void {
        this.run(
            `UPDATE employees SET
                name = ?, type = ?, which_role = ?, phone = ?, email = ?, start_date = ?,
                payment_amount = ?, amount_in_text = ?, account_number = ?, ifsc = ?, branch_name = ?,
                pan = ?, uan = ?, bank_name = ?
             WHERE emp_id = ?`,
            [
                emp.Name,
                emp.Type,
                emp.Which,
                emp.Phone,
                emp.Email,
                emp['Start Date'],
                emp['Payment Amount'],
                emp['Amount In Text'],
                emp['Account Number'],
                emp.IFSC,
                emp['Branch Name'],
                emp.PAN,
                emp.UAN,
                emp['Bank Name'],
                emp.ID,
            ],
        );
    }

    deleteEmployee(empId: string): void {
        this.run('DELETE FROM employees WHERE emp_id = ?', [empId]);
    }

    importEmployees(employees: Partial<EmployeeRecord & { 'Employee ID'?: string }>[]): {
        successCount: number;
        errors: { name: string; error: string }[];
    } {
        let successCount = 0;
        const errors: { name: string; error: string }[] = [];

        employees.forEach((raw) => {
            try {
                if (!raw.Name || !raw.Email) {
                    throw new Error('Missing Name or Email for row');
                }
                const emp: EmployeeRecord = {
                    ID: raw['Employee ID'] || raw.ID || `EMP${Math.floor(Math.random() * 100000)}`,
                    Name: raw.Name,
                    Type: raw.Type || 'Full Time',
                    Which: raw.Which || '',
                    Phone: raw.Phone || '',
                    Email: raw.Email,
                    'Start Date': raw['Start Date'] || '',
                    'Payment Amount': raw['Payment Amount'] || '',
                    'Amount In Text': raw['Amount In Text'] || '',
                    'Account Number': raw['Account Number'] || '',
                    IFSC: raw.IFSC || '',
                    'Branch Name': raw['Branch Name'] || '',
                    PAN: raw.PAN || '',
                    UAN: raw.UAN || '',
                    'Bank Name': raw['Bank Name'] || '',
                };
                this.addEmployee(emp);
                successCount++;
            } catch (e) {
                errors.push({
                    name: raw.Name || 'Unknown',
                    error: e instanceof Error ? e.message : String(e),
                });
            }
        });

        return { successCount, errors };
    }

    savePayrollHistory(record: {
        emp_id: string;
        month: string;
        basic?: number;
        hra?: number;
        special?: number;
        pf?: number;
        pt?: number;
        tds?: number;
        net_pay?: number;
    }): void {
        this.run(
            `INSERT INTO payroll_history (emp_id, month, basic, hra, special, pf, pt, tds, net_pay)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                record.emp_id,
                record.month,
                record.basic ?? 0,
                record.hra ?? 0,
                record.special ?? 0,
                record.pf ?? 0,
                record.pt ?? 0,
                record.tds ?? 0,
                record.net_pay ?? 0,
            ],
        );
    }

    getPayrollHistory(empId: string): PayrollHistoryRecord[] {
        return this.query<PayrollHistoryRecord>(
            'SELECT * FROM payroll_history WHERE emp_id = ? ORDER BY month DESC',
            [empId],
        );
    }

    // --- Project Cost Estimator helpers ---

    getProjects(): EstimatorProject[] {
        const rows = this.query<Record<string, unknown>>(
            'SELECT * FROM projects ORDER BY created_at DESC',
        );
        return rows.map((r) => ({
            id: Number(r.id),
            name: String(r.name),
            client: String(r.client),
            base_rate: Number(r.base_rate),
            volatility_buffer: Number(r.volatility_buffer),
            currency: r.currency === 'USD' ? 'USD' : 'INR',
            include_gst: Boolean(r.include_gst),
            created_at: r.created_at ? String(r.created_at) : undefined,
        }));
    }

    addProject(project: Omit<EstimatorProject, 'id' | 'created_at'>): number {
        const id = Date.now() + Math.floor(Math.random() * 100);
        const createdAt = new Date().toISOString();
        this.run(
            `INSERT INTO projects (id, name, client, base_rate, volatility_buffer, currency, include_gst, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                project.name,
                project.client,
                project.base_rate,
                project.volatility_buffer,
                project.currency,
                project.include_gst ? 1 : 0,
                createdAt,
            ],
        );
        return id;
    }

    updateProject(id: number, updates: Partial<EstimatorProject>): void {
        const current = this.getProjects().find((p) => p.id === id);
        if (!current) return;
        const merged = { ...current, ...updates };
        this.run(
            `UPDATE projects SET name = ?, client = ?, base_rate = ?, volatility_buffer = ?, currency = ?, include_gst = ?
             WHERE id = ?`,
            [
                merged.name,
                merged.client,
                merged.base_rate,
                merged.volatility_buffer,
                merged.currency,
                merged.include_gst ? 1 : 0,
                id,
            ],
        );
    }

    deleteProject(id: number): void {
        this.run('DELETE FROM features WHERE project_id = ?', [id]);
        this.run('DELETE FROM projects WHERE id = ?', [id]);
    }

    getProjectFeatures(projectId: number): EstimatorFeature[] {
        return this.query<EstimatorFeature>('SELECT * FROM features WHERE project_id = ?', [
            projectId,
        ]);
    }

    addFeature(feature: Omit<EstimatorFeature, 'id'>): void {
        const id = Date.now() + Math.floor(Math.random() * 1000);
        this.run(
            `INSERT INTO features (id, project_id, name, hours, multiplier, phase)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, feature.project_id, feature.name, feature.hours, feature.multiplier, feature.phase],
        );
    }

    deleteFeature(id: number): void {
        this.run('DELETE FROM features WHERE id = ?', [id]);
    }

    // --- Bulk SMS & WhatsApp helpers ---

    getSmsRecipients<T = Record<string, unknown>>(): T[] {
        const rows = this.query<{ payload_json: string; status: string; log: string }>(
            'SELECT * FROM sms_recipients ORDER BY id ASC',
        );
        return rows.map((r) => ({
            ...JSON.parse(r.payload_json),
            __status: r.status,
            __log: r.log,
        })) as T[];
    }

    saveSmsRecipients(items: Record<string, unknown>[]): void {
        if (!this.db) return;
        this.db.run('DELETE FROM sms_recipients');
        for (const item of items) {
            const { __status, __log, ...rest } = item;
            this.db.run(
                'INSERT INTO sms_recipients (payload_json, status, log) VALUES (?, ?, ?)',
                [JSON.stringify(rest), String(__status || 'pending'), String(__log || '')],
            );
        }
        this.schedulePersist();
        this.notify();
    }

    clearSmsRecipients(): void {
        this.run('DELETE FROM sms_recipients');
    }

    getWaContacts(): Record<string, string>[] {
        const rows = this.query<{ name: string; phone: string; extra_json: string }>(
            'SELECT * FROM wa_contacts ORDER BY id ASC',
        );
        return rows.map((r) => {
            let extra: Record<string, string> = {};
            try {
                extra = r.extra_json ? JSON.parse(r.extra_json) : {};
            } catch {
                extra = {};
            }
            return { ...extra, name: r.name, phone: r.phone };
        });
    }

    saveWaContacts(contacts: Record<string, string>[]): void {
        if (!this.db) return;
        this.db.run('DELETE FROM wa_contacts');
        for (const c of contacts) {
            const { name, phone, ...rest } = c;
            this.db.run('INSERT INTO wa_contacts (name, phone, extra_json) VALUES (?, ?, ?)', [
                name || '',
                phone || '',
                JSON.stringify(rest),
            ]);
        }
        this.schedulePersist();
        this.notify();
    }

    clearWaContacts(): void {
        this.run('DELETE FROM wa_contacts');
    }
}

export const sqliteWorkspace = new SqliteWorkspaceService();
