import React, { useMemo } from 'react';
import { Button } from '@wordpress/components';
import { Modal } from '../../components/Modal';
import { DBService } from './hrSqliteBridge';

export default function PayrollHistoryModal({ employee, onClose }) {
    const history = useMemo(() => {
        if (!employee) return [];
        return DBService.getPayrollHistory(employee.ID);
    }, [employee]);

    if (!employee) return null;

    return (
        <Modal
            isOpen={Boolean(employee)}
            onClose={onClose}
            title={`Payroll History — ${employee.Name}`}
            size="large"
        >
            <div className="wpds-table-wrap">
                <table className="wpds-table">
                    <thead>
                        <tr>
                            <th>Month</th>
                            <th>Basic</th>
                            <th>HRA</th>
                            <th>Special</th>
                            <th>Deductions</th>
                            <th>Net Pay</th>
                            <th>Generated</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.length === 0 ? (
                            <tr>
                                <td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem' }}>
                                    No payroll history found.
                                </td>
                            </tr>
                        ) : (
                            history.map((record) => (
                                <tr key={record.id}>
                                    <td>{record.month}</td>
                                    <td>{record.basic}</td>
                                    <td>{record.hra}</td>
                                    <td>{record.special}</td>
                                    <td style={{ color: '#b91c1c' }}>
                                        -{(record.pf + record.pt + record.tds).toFixed(2)}
                                    </td>
                                    <td style={{ fontWeight: 600, color: '#047857' }}>
                                        {record.net_pay}
                                    </td>
                                    <td>
                                        {new Date(record.generated_at.replace(' ', 'T')).toLocaleString()}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <Button variant="secondary" onClick={onClose}>
                    Close
                </Button>
            </div>
        </Modal>
    );
}
