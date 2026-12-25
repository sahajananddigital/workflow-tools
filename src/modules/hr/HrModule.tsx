import React, { useMemo, useState } from 'react';
import {
    Button,
    Card,
    CardBody,
    Notice,
    SearchControl,
    TabPanel,
} from '@wordpress/components';
import { FileText, Mail, Plus, Settings as SettingsIcon, Upload } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { useSqlite } from '../../db/SqliteContext';
import { sqliteWorkspace, type EmployeeRecord } from '../../db/sqliteWorkspace';
import { parseCSV } from './csvParser';
import EmployeeForm from './EmployeeForm';
import EmployeeTable from './EmployeeTable';
import Settings from './Settings';

const TABS = [
    { name: 'directory', title: 'Directory' },
    { name: 'import', title: 'Import CSV' },
    { name: 'payroll', title: 'Payroll & Payslips' },
    { name: 'letters', title: 'Offer Letters' },
    { name: 'settings', title: 'Company Settings' },
];

export const HrModule: React.FC = () => {
    const { ready, revision } = useSqlite();
    const [activeTab, setActiveTab] = useState('directory');
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(null);
    const [notice, setNotice] = useState<{ status: 'success' | 'error'; message: string } | null>(null);
    const [refreshTick, setRefreshTick] = useState(0);

    const employees = useMemo(() => {
        if (!ready && !sqliteWorkspace.isReady()) return [];
        void revision;
        void refreshTick;
        return sqliteWorkspace.getEmployees();
    }, [ready, revision, refreshTick]);

    const filteredEmployees = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return employees;
        return employees.filter(
            (emp) =>
                emp.Name?.toLowerCase().includes(q) ||
                emp.ID?.toLowerCase().includes(q) ||
                emp.Which?.toLowerCase().includes(q) ||
                emp.Email?.toLowerCase().includes(q),
        );
    }, [employees, searchQuery]);

    const fullTimeCount = useMemo(
        () => employees.filter((e) => (e.Type || '').toLowerCase().includes('full')).length,
        [employees],
    );

    const handleSaveEmployee = (empData: EmployeeRecord) => {
        if (editingEmployee) {
            sqliteWorkspace.updateEmployee(empData);
            setNotice({ status: 'success', message: `Updated ${empData.Name}.` });
        } else {
            sqliteWorkspace.addEmployee(empData);
            setNotice({ status: 'success', message: `Added ${empData.Name}.` });
        }
        setShowAddForm(false);
        setEditingEmployee(null);
        setRefreshTick((t) => t + 1);
    };

    const handleDeleteEmployee = (emp: EmployeeRecord) => {
        sqliteWorkspace.deleteEmployee(emp.ID);
        setNotice({ status: 'success', message: `Removed ${emp.Name}.` });
        setRefreshTick((t) => t + 1);
    };

    const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const parsed = await parseCSV(file);
            const result = sqliteWorkspace.importEmployees(parsed);
            setNotice({
                status: 'success',
                message: `Imported ${result.successCount} employees.${
                    result.errors.length ? ` (${result.errors.length} skipped)` : ''
                }`,
            });
            setRefreshTick((t) => t + 1);
            setActiveTab('directory');
        } catch (err) {
            setNotice({
                status: 'error',
                message: `CSV import failed: ${err instanceof Error ? err.message : String(err)}`,
            });
        } finally {
            e.target.value = '';
        }
    };

    return (
        <main className="app-main wide">
            <PageHeader
                title="HR & Payroll Studio"
                description="Manage staff records, batch payroll slips, offer letters, and company settings in your shared SQLite workspace."
                badge={`${employees.length} Staff`}
                actions={
                    <Button
                        variant="primary"
                        onClick={() => {
                            setEditingEmployee(null);
                            setShowAddForm(true);
                        }}
                    >
                        <Plus size={15} /> Add Employee
                    </Button>
                }
            />

            {notice && (
                <div style={{ marginBottom: '1rem' }}>
                    <Notice status={notice.status} onRemove={() => setNotice(null)}>
                        {notice.message}
                    </Notice>
                </div>
            )}

            <div className="wpds-stat-grid">
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Total Staff</div>
                        <div className="wpds-stat-value">{employees.length}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Full Time</div>
                        <div className="wpds-stat-value">{fullTimeCount}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Other / Contract</div>
                        <div className="wpds-stat-value">{Math.max(0, employees.length - fullTimeCount)}</div>
                    </CardBody>
                </Card>
            </div>

            <Card>
                <TabPanel tabs={TABS} initialTabName={activeTab} onSelect={setActiveTab} key={activeTab}>
                    {(tab) => (
                        <CardBody>
                            {tab.name === 'directory' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ maxWidth: '340px' }}>
                                        <SearchControl
                                            label="Search staff"
                                            placeholder="Search by name, ID, role, or email..."
                                            value={searchQuery}
                                            onChange={setSearchQuery}
                                            __nextHasNoMarginBottom
                                        />
                                    </div>
                                    <EmployeeTable
                                        employees={filteredEmployees}
                                        mode="view"
                                        onEdit={(emp: EmployeeRecord) => {
                                            setEditingEmployee(emp);
                                            setShowAddForm(true);
                                        }}
                                        onDelete={handleDeleteEmployee}
                                    />
                                </div>
                            )}

                            {tab.name === 'import' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <label className="wpds-dropzone">
                                        <Upload size={28} color="var(--wpds-color-bg-interactive-brand)" />
                                        <strong style={{ fontSize: '0.95rem' }}>
                                            Drop an employee CSV file here or click to browse
                                        </strong>
                                        <span style={{ fontSize: '0.82rem', color: 'var(--wpds-color-fg-muted)' }}>
                                            Columns: Name, Email, ID, Type, Which, Phone, Start Date, Payment Amount, PAN, UAN
                                        </span>
                                        <input type="file" accept=".csv" onChange={(e) => void handleCsvUpload(e)} />
                                    </label>
                                </div>
                            )}

                            {tab.name === 'payroll' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--wpds-color-fg-secondary)' }}>
                                        <FileText size={16} />
                                        <span>Select staff rows to generate PDF salary slips and record monthly payroll runs into SQLite.</span>
                                    </div>
                                    <EmployeeTable
                                        employees={employees}
                                        mode="payroll"
                                        onEdit={() => {}}
                                        onDelete={() => {}}
                                    />
                                </div>
                            )}

                            {tab.name === 'letters' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--wpds-color-fg-secondary)' }}>
                                        <Mail size={16} />
                                        <span>Generate and send templated PDF offer letters using saved Company Settings.</span>
                                    </div>
                                    <EmployeeTable
                                        employees={employees}
                                        mode="offer-letter"
                                        onEdit={() => {}}
                                        onDelete={() => {}}
                                    />
                                </div>
                            )}

                            {tab.name === 'settings' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--wpds-color-fg-secondary)' }}>
                                        <SettingsIcon size={16} />
                                        <span>Company branding and email dispatch configuration stored in SQLite settings.</span>
                                    </div>
                                    <Settings />
                                </div>
                            )}
                        </CardBody>
                    )}
                </TabPanel>
            </Card>

            {showAddForm && (
                <EmployeeForm
                    initialData={editingEmployee}
                    onClose={() => {
                        setShowAddForm(false);
                        setEditingEmployee(null);
                    }}
                    onSave={handleSaveEmployee}
                />
            )}
        </main>
    );
};

export default HrModule;
