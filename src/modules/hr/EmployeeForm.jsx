import React, { useState } from 'react';
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { Modal } from '../../components/Modal';

/** @param {{ onClose: () => void, onSave: (emp: import('../../db/sqliteWorkspace').EmployeeRecord) => void, initialData?: import('../../db/sqliteWorkspace').EmployeeRecord | null }} props */
export default function EmployeeForm({ onClose, onSave, initialData = null }) {
    const [formData, setFormData] = useState(
        () =>
            initialData || {
                ID: `EMP${Math.floor(Math.random() * 10000)}`,
                Name: '',
                Type: 'Full Time',
                Which: 'Engineering',
                Phone: '',
                Email: '',
                'Start Date': new Date().toISOString().split('T')[0],
                'Payment Amount': '',
                'Amount In Text': '',
                'Account Number': '',
                IFSC: '',
                'Branch Name': '',
                PAN: '',
                UAN: '',
                'Bank Name': '',
            },
    );

    const setField = (key) => (value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={initialData ? 'Edit Employee' : 'Add New Employee'}
            size="large"
        >
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="hr-form-grid">
                    <TextControl
                        label="Employee ID"
                        help="Auto-generated. You can modify if needed."
                        value={formData.ID}
                        onChange={setField('ID')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Name"
                        required
                        value={formData.Name}
                        onChange={setField('Name')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Email"
                        type="email"
                        required
                        value={formData.Email}
                        onChange={setField('Email')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Role (Department)"
                        required
                        value={formData.Which}
                        onChange={setField('Which')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <SelectControl
                        label="Employment Type"
                        value={formData.Type}
                        onChange={setField('Type')}
                        options={[
                            { label: 'Full Time', value: 'Full Time' },
                            { label: 'Part Time', value: 'Part Time' },
                            { label: 'Contract', value: 'Contract' },
                        ]}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Start Date"
                        type="date"
                        value={formData['Start Date']}
                        onChange={setField('Start Date')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Phone"
                        value={formData.Phone || ''}
                        onChange={setField('Phone')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Payment Amount"
                        type="number"
                        value={String(formData['Payment Amount'] || '')}
                        onChange={setField('Payment Amount')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Amount (Words)"
                        value={formData['Amount In Text'] || ''}
                        onChange={setField('Amount In Text')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Account Number"
                        value={formData['Account Number'] || ''}
                        onChange={setField('Account Number')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="IFSC"
                        value={formData.IFSC || ''}
                        onChange={setField('IFSC')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Bank Name"
                        value={formData['Bank Name'] || ''}
                        onChange={setField('Bank Name')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Branch Name"
                        value={formData['Branch Name'] || ''}
                        onChange={setField('Branch Name')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="PAN"
                        value={formData.PAN || ''}
                        onChange={setField('PAN')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="UAN"
                        value={formData.UAN || ''}
                        onChange={setField('UAN')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant="primary" type="submit">
                        {initialData ? 'Update Employee' : 'Save Employee'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
