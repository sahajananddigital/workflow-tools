import React, { useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Button, Card, CardBody, CardHeader, Notice } from '@wordpress/components';
import { PageHeader } from '../../components/PageHeader';
import { Upload, Trash2 } from 'lucide-react';
import { formatOpenWaChatId } from './openwaClient';
import { saveContacts, getContacts, clearContacts } from './waSqliteBridge';

export default function ContactManager() {
    const [contacts, setContacts] = useState(() => getContacts());
    const [notice, setNotice] = useState(null);

    const updateContacts = (newContacts) => {
        setContacts(newContacts);
        saveContacts(newContacts);
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.name.endsWith('.csv')) {
            Papa.parse(file, {
                header: true,
                complete: (results) => {
                    const validContacts = results.data.filter((row) => row.Phone || row.phone);
                    const normalized = validContacts.map((c) => ({
                        ...c,
                        name: c.Name || c.name || '',
                        phone: c.Phone || c.phone || '',
                    }));
                    updateContacts([...contacts, ...normalized]);
                    setNotice({ status: 'success', message: `Imported ${normalized.length} CSV contacts.` });
                },
            });
        } else if (file.name.endsWith('.xlsx')) {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);
                const normalized = data.map((c) => ({
                    ...c,
                    name: c.Name || c.name || '',
                    phone: c.Phone || c.phone || '',
                }));
                updateContacts([...contacts, ...normalized]);
                setNotice({ status: 'success', message: `Imported ${normalized.length} Excel contacts.` });
            };
            reader.readAsBinaryString(file);
        } else {
            setNotice({ status: 'warning', message: 'Please upload a .csv or .xlsx file.' });
        }
    };

    const handleClear = () => {
        if (window.confirm('Are you sure you want to delete all contacts?')) {
            clearContacts();
            setContacts([]);
            setNotice({ status: 'info', message: 'All contacts cleared.' });
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <PageHeader
                title="Contact Management"
                description="Upload CSV or Excel files containing Name and Phone columns."
                badge={`${contacts.length} contacts`}
                actions={
                    <Button
                        variant="secondary"
                        isDestructive
                        onClick={handleClear}
                        disabled={contacts.length === 0}
                    >
                        <Trash2 size={15} style={{ marginRight: '0.35rem' }} aria-hidden="true" />
                        Clear All
                    </Button>
                }
            />

            {notice ? (
                <Notice status={notice.status} onRemove={() => setNotice(null)}>
                    {notice.message}
                </Notice>
            ) : null}

            <div className="wa-contacts-grid">
                <Card>
                    <CardHeader>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Import Contacts</h2>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                        <p style={{ color: 'var(--wpds-color-fg-secondary)', fontSize: '0.88rem' }}>
                            Supported formats: <code>.csv</code> and <code>.xlsx</code>. Include{' '}
                            <code>Name</code> and <code>Phone</code> columns.
                        </p>
                        <label className="wpds-dropzone">
                            <input
                                type="file"
                                accept=".csv, .xlsx"
                                onChange={handleFileUpload}
                                aria-label="Import contacts file"
                            />
                            <Upload size={26} color="#2563eb" aria-hidden="true" />
                            <span style={{ fontWeight: 600 }}>Click or drop CSV / Excel</span>
                        </label>
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>
                            Contact List ({contacts.length})
                        </h2>
                    </CardHeader>
                    <div className="wpds-table-wrap" style={{ maxHeight: '500px' }}>
                        <table className="wpds-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Phone</th>
                                    <th>OpenWA Chat ID</th>
                                    <th>Additional Data</th>
                                </tr>
                            </thead>
                            <tbody>
                                {contacts.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} style={{ textAlign: 'center', padding: '1.5rem' }}>
                                            No contacts found. Upload a file to get started.
                                        </td>
                                    </tr>
                                ) : (
                                    contacts.map((contact, index) => (
                                        <tr key={index}>
                                            <td style={{ fontWeight: 600, color: 'var(--wpds-color-fg-primary)' }}>
                                                {contact.name || 'N/A'}
                                            </td>
                                            <td style={{ fontFamily: 'monospace' }}>{contact.phone}</td>
                                            <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                                {formatOpenWaChatId(contact.phone || '')}
                                            </td>
                                            <td style={{ fontSize: '0.8rem' }}>
                                                {Object.keys(contact)
                                                    .filter((k) => k !== 'name' && k !== 'phone')
                                                    .map((k) => `${k}: ${contact[k]}`)
                                                    .join(', ') || '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </div>
    );
}
