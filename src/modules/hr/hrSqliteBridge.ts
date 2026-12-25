import { sqliteWorkspace, type EmployeeRecord } from '../../db/sqliteWorkspace';

export const DatabaseService = {
    query: (sql: string, params: unknown[] = []) => sqliteWorkspace.query(sql, params),
    run: (sql: string, params: unknown[] = []) => sqliteWorkspace.run(sql, params),
    getSetting: (key: string) => sqliteWorkspace.getSetting(key),
    saveSetting: (key: string, value: string) => sqliteWorkspace.saveSetting(key, value),
    saveDatabase: () => sqliteWorkspace.saveDatabase(),
};

export const DBService = {
    getEmployees: () => sqliteWorkspace.getEmployees(),
    addEmployee: (emp: EmployeeRecord) => sqliteWorkspace.addEmployee(emp),
    updateEmployee: (emp: EmployeeRecord) => sqliteWorkspace.updateEmployee(emp),
    deleteEmployee: (empId: string) => sqliteWorkspace.deleteEmployee(empId),
    importEmployees: (list: Partial<EmployeeRecord>[]) => sqliteWorkspace.importEmployees(list),
    savePayrollHistory: (record: Parameters<typeof sqliteWorkspace.savePayrollHistory>[0]) =>
        sqliteWorkspace.savePayrollHistory(record),
    getPayrollHistory: (empId: string) => sqliteWorkspace.getPayrollHistory(empId),
};
