import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { Button, CheckboxControl, Notice, TextControl } from '@wordpress/components';
import { DatabaseService, DBService } from './hrSqliteBridge';
import { EmailService } from './EmailService';
import PayrollHistoryModal from './PayrollHistoryModal';
import { Mail, FileText, History } from 'lucide-react';

export default function EmployeeTable({ employees, mode = 'view', onEdit, onDelete }) {
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [processing, setProcessing] = useState(false);
    const [statusMessage, setStatusMessage] = useState(null);
    const [viewingHistoryEmployee, setViewingHistoryEmployee] = useState(null);

    const toggleSelection = (id) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const [payrollMonth, setPayrollMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

    // Helper to format currency
    const formatCurrency = (amount) => {
        const value = new Intl.NumberFormat('en-IN', {
            maximumFractionDigits: 0
        }).format(amount);
        return `Rs. ${value}`;
    };

    const calculateSalaryComponents = (employee) => {
        const gross = parseFloat(employee['Payment Amount']) || 0;
        const basic = Math.round(gross * 0.50);
        const hra = Math.round(basic * 0.40);
        const special = gross - basic - hra;
        const pt = 0; // standard deviation/logic can be added
        const pf = 0;
        const totalDeductions = pt + pf;
        const netPay = gross - totalDeductions;
        return { gross, basic, hra, special, pt, pf, totalDeductions, netPay };
    };

    const generatePayslipPDF = (employee, salaryDetails = null) => {
        const doc = new jsPDF();

        // Use provided details or calculate
        const details = salaryDetails || calculateSalaryComponents(employee);
        const { gross, basic, hra, special, pt, pf, totalDeductions, netPay } = details;

        // Fetch Settings
        const companyName = DatabaseService.getSetting('companyName') || 'Your Company Name';
        const companyAddress = DatabaseService.getSetting('companyAddress') || 'Company Address';
        const logoBase64 = DatabaseService.getSetting('logoBase64');

        // Color Palette
        const primaryColor = [41, 128, 185]; // Blue
        const textColor = [50, 50, 50];

        // --- Header Section ---
        // Logo
        if (logoBase64) {
            try {
                doc.addImage(logoBase64, 'PNG', 15, 10, 25, 25, undefined, 'FAST');
            } catch (e) { console.error("Logo error", e); }
        }

        // Company Details (Centered if no logo, or right/next to logo)
        doc.setTextColor(...primaryColor);
        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text(companyName.toUpperCase(), 105, 18, null, null, "center");

        doc.setTextColor(...textColor);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const addressLines = doc.splitTextToSize(companyAddress, 100);
        doc.text(addressLines, 105, 25, null, null, "center");

        // Title
        doc.setDrawColor(200, 200, 200);
        doc.line(10, 40, 200, 40);

        const [year, month] = payrollMonth.split('-');
        const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(`PAYSLIP FOR ${monthName.toUpperCase()} ${year}`, 105, 48, null, null, "center");

        // --- Employee Details Box ---
        doc.setDrawColor(0);
        doc.rect(10, 55, 190, 35);

        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");

        // Left Column
        doc.text("Employee Name:", 15, 62);
        doc.text("Designation:", 15, 70);
        doc.text("Date of Joining:", 15, 78);
        doc.text("Bank Account:", 15, 86);

        // Right Column
        doc.text("Employee ID:", 110, 62);
        doc.text("PAN Number:", 110, 70);
        doc.text("UAN / PF No:", 110, 78);
        doc.text("Bank IFSC:", 110, 86);

        // Values
        doc.setFont("helvetica", "normal");
        doc.text(employee.Name || '-', 50, 62);
        doc.text(employee.Which || '-', 50, 70);
        doc.text(employee['Start Date'] || '-', 50, 78);
        doc.text(employee['Account Number'] || '-', 50, 86);

        doc.text(employee.ID || '-', 150, 62);
        doc.text(employee.PAN || 'XXXXXXXXXX', 150, 70); // Placeholder
        doc.text(employee.UAN || 'NA', 150, 78);
        doc.text(employee.IFSC || '-', 150, 86);

        // --- Salary Table ---
        const startY = 100;
        doc.setFillColor(240, 240, 240);
        doc.rect(10, startY, 190, 10, 'F'); // Header bg
        doc.rect(10, startY, 190, 80); // Main Box border
        doc.line(105, startY, 105, startY + 80); // Vertical separator

        // Table Headers
        doc.setFont("helvetica", "bold");
        doc.text("EARNINGS", 15, startY + 7);
        doc.text("AMOUNT", 80, startY + 7);
        doc.text("DEDUCTIONS", 110, startY + 7);
        doc.text("AMOUNT", 175, startY + 7);
        doc.line(10, startY + 10, 200, startY + 10); // Header line

        // Rows
        doc.setFont("helvetica", "normal");
        let rowY = startY + 18;
        const lineHeight = 8;

        // Earnings Side
        doc.text("Basic Salary", 15, rowY);
        doc.text(formatCurrency(basic), 95, rowY, null, null, "right");

        rowY += lineHeight;
        doc.text("House Rent Allowance", 15, rowY);
        doc.text(formatCurrency(hra), 95, rowY, null, null, "right");

        rowY += lineHeight;
        doc.text("Special Allowance", 15, rowY);
        doc.text(formatCurrency(special), 95, rowY, null, null, "right");

        // Deductions Side (Reset Y)
        rowY = startY + 18;
        doc.text("Provident Fund", 110, rowY);
        doc.text(formatCurrency(pf), 190, rowY, null, null, "right");

        rowY += lineHeight;
        doc.text("Professional Tax", 110, rowY);
        doc.text(formatCurrency(pt), 190, rowY, null, null, "right");

        rowY += lineHeight;
        doc.text("TDS / Income Tax", 110, rowY);
        doc.text(formatCurrency(0), 190, rowY, null, null, "right");

        // Totals Line
        const totalY = startY + 70;
        doc.line(10, totalY, 200, totalY);
        doc.setFont("helvetica", "bold");

        doc.text("Total Earnings", 15, totalY + 7);
        doc.text(formatCurrency(gross), 95, totalY + 7, null, null, "right");

        doc.text("Total Deductions", 110, totalY + 7);
        doc.text(formatCurrency(totalDeductions), 190, totalY + 7, null, null, "right");

        // Net Pay Box
        doc.setFillColor(...primaryColor);
        doc.rect(10, startY + 85, 190, 15, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.text("NET PAYABLE", 15, startY + 95);
        doc.setFontSize(14);
        doc.text(formatCurrency(netPay), 190, startY + 95, null, null, "right");

        // Amount in Words
        doc.setTextColor(...textColor);
        doc.setFontSize(10);
        doc.text(`Amount in Words: ${employee['Amount In Text'] || '-'}`, 15, startY + 110);

        // Footer
        doc.text("For " + companyName, 190, 270, null, null, "right");
        doc.text("Authorised Signatory", 190, 280, null, null, "right");

        doc.setFontSize(8);
        doc.text("This is a computer generated document.", 105, 290, null, null, "center");

        return doc;
    };

    const handleEmailPayslip = (employee) => {
        if (!employee.Email) {
            alert("Employee email is missing.");
            return;
        }
        const details = calculateSalaryComponents(employee);
        const subject = `Payslip for ${payrollMonth} - ${employee.Name}`;
        const body = `Dear ${employee.Name},

Please find your payslip details for ${payrollMonth} below:

Basic Salary: ${details.basic}
HRA: ${details.hra}
Special Allowance: ${details.special}

Total Earnings: ${details.gross}
Total Deductions: ${details.totalDeductions}

Net Pay: ${details.netPay}

Regards,
HR Team`;

        const htmlBody = `
            <div style="font-family: Arial, sans-serif; color: #333;">
                <h2>Payslip for ${payrollMonth}</h2>
                <p>Dear <strong>${employee.Name}</strong>,</p>
                <p>Please find your payslip details below:</p>
                
                <table style="border-collapse: collapse; width: 100%; max-width: 500px; margin-top: 20px;">
                    <tr style="background-color: #f8f9fa;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Basic Salary</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">${formatCurrency(details.basic)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>HRA</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">${formatCurrency(details.hra)}</td>
                    </tr>
                    <tr style="background-color: #f8f9fa;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Special Allowance</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">${formatCurrency(details.special)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Total Earnings</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;"><strong>${formatCurrency(details.gross)}</strong></td>
                    </tr>
                    <tr style="background-color: #f8f9fa;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Net Payable</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right; color: #2980b9;"><strong>${formatCurrency(details.netPay)}</strong></td>
                    </tr>
                </table>

                <p style="margin-top: 30px;">Regards,<br/>HR Team</p>
                <p style="font-size: 12px; color: #777;">This is a system generated email.</p>
            </div>
        `;

        EmailService.sendEmail(employee.Email, subject, body, [], htmlBody);
    };

    const handleRunPayroll = async () => {
        if (selectedIds.size === 0) return;
        setProcessing(true);
        setStatusMessage({ type: 'info', text: 'Generating payslips...' });

        try {
            const selectedEmployees = employees.filter(e => selectedIds.has(e.ID));

            // Process sequential downloads
            for (const emp of selectedEmployees) {
                const salaryDetails = calculateSalaryComponents(emp);

                // Save to History
                DBService.savePayrollHistory({
                    emp_id: emp.ID,
                    month: payrollMonth,
                    ...salaryDetails,
                    tds: 0 // Explicitly setting TDS to 0 as in logic
                });

                const doc = generatePayslipPDF(emp, salaryDetails);
                doc.save(`Payslip_${emp.Name.replace(/ /g, '_')}.pdf`);
                await new Promise(r => setTimeout(r, 500)); // Small delay between downloads
            }

            setStatusMessage({ type: 'success', text: `Generated & Saved ${selectedEmployees.length} payslips!` });
            setSelectedIds(new Set());
        } catch (error) {
            console.error("Payroll Error:", error);
            const msg = error?.message || (typeof error === 'string' ? error : JSON.stringify(error));
            setStatusMessage({ type: 'error', text: 'Failed to run payroll: ' + msg });
        } finally {
            setProcessing(false);
            setTimeout(() => setStatusMessage(null), 3000);
        }
    };

    const handleGenerateOffer = (employee) => {
        setProcessing(true);
        try {
            const doc = new jsPDF();

            // Fetch Settings
            const companyName = DatabaseService.getSetting('companyName') || 'Your Company Name';
            const logoBase64 = DatabaseService.getSetting('logoBase64');

            // 1. Fetch Template
            let template = DatabaseService.getSetting('offerTemplate');

            // Default Template Fallback
            if (!template) {
                template = `Date: {{Date}}

To,
{{Name}}

Subject: Offer of Employment - {{Role}}

Dear {{Name}},

We are pleased to offer you the position of {{Role}} at {{CompanyName}}. We were impressed with your qualifications and believe you will be a valuable asset to our team.

**Position Details:**
- Designation: {{Role}}
- Employment Type: {{Type}}
- Start Date: {{StartDate}}
- CTC (Annual): {{Salary}} ({{AmountInWords}})

You will be expected to carry out the duties and responsibilities as described in the job description.

We look forward to welcoming you to {{CompanyName}}.

Sincerely,

Authorized Signatory
{{CompanyName}}`;
            }

            // 2. Prepare Data for Replacement
            const currentDate = new Date().toLocaleDateString('en-IN', {
                year: 'numeric', month: 'long', day: 'numeric'
            });

            const amountInWords = employee['Amount In Text'] || '';
            const salary = employee['Payment Amount'] ? formatCurrency(employee['Payment Amount']) : '-';

            const replacements = {
                '{{Date}}': currentDate,
                '{{Name}}': employee.Name || '',
                '{{Role}}': employee.Which || '',
                '{{Type}}': employee.Type || '',
                '{{CompanyName}}': companyName,
                '{{StartDate}}': employee['Start Date'] || 'TBD',
                '{{Salary}}': salary,
                '{{AmountInWords}}': amountInWords
            };

            // 3. Replace Placeholders
            let finalContent = template;
            Object.keys(replacements).forEach(key => {
                const val = replacements[key];
                const regex = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
                finalContent = finalContent.replace(regex, val);
            });

            // 4. Generate PDF

            // Add Logo with format detection
            if (logoBase64) {
                try {
                    const format = logoBase64.split(';')[0].split('/')[1].toUpperCase();
                    doc.addImage(logoBase64, format === 'SVG+XML' ? 'PNG' : format, 15, 10, 30, 30, undefined, 'FAST');
                } catch (e) {
                    console.error("Logo error", e);
                    // Fallback to PNG if detection fails
                    try {
                        doc.addImage(logoBase64, 'PNG', 15, 10, 30, 30, undefined, 'FAST');
                    } catch {
                        // Ignore unreadable logo data
                    }
                }
            }

            // Header - Date
            doc.setFontSize(11);
            doc.setFont("helvetica", "normal");
            doc.text(currentDate, 190, 50, null, null, "right");

            // Title
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.text("OFFER LETTER", 105, 65, null, null, "center");
            doc.line(70, 67, 140, 67);

            // Body Content
            doc.setFontSize(11);
            doc.setFont("helvetica", "normal");

            const pageHeight = doc.internal.pageSize.height;
            const margin = 20;
            const lineHeight = 7;
            let cursorY = 80;

            // Simple Markdown Parser & Renderer with Text Wrapping
            const lines = finalContent.split('\n');
            const maxWidth = 170;
            const startX = 20;

            lines.forEach(originalLine => {
                let line = originalLine;
                
                // Extra spacing for paragraphs
                if (line.trim() === '') {
                    cursorY += lineHeight;
                    return;
                }

                let indent = 0;
                // Handle Bullets
                if (line.trim().startsWith('- ')) {
                    line = '• ' + line.trim().substring(2);
                    indent = 5;
                }

                const parts = line.split(/(\*\*.*?\*\*)/g);
                let cursorX = startX + indent;

                // Word-level text wrapping for mixed styles
                parts.forEach(part => {
                    if (!part) return;

                    let isBold = false;
                    let text = part;
                    if (part.startsWith('**') && part.endsWith('**')) {
                        isBold = true;
                        text = part.substring(2, part.length - 2);
                    }

                    doc.setFont("helvetica", isBold ? "bold" : "normal");

                    // Split by spaces but preserve them to calculate correct width
                    const words = text.match(/(\S+|\s+)/g) || [];

                    words.forEach(word => {
                        const wordWidth = doc.getTextWidth(word);
                        
                        // If word exceeds max width, wrap to next line
                        // Ignore wrapping if it's just a space at the end of the line
                        if (word.trim() !== '' && cursorX + wordWidth > startX + maxWidth) {
                            cursorY += lineHeight;
                            cursorX = startX + indent;
                            
                            if (cursorY > pageHeight - margin) {
                                doc.addPage();
                                cursorY = margin;
                            }
                        }

                        // Don't render spaces if it's at the very beginning of a new line
                        if (cursorX === startX + indent && word.trim() === '') {
                            return;
                        }

                        doc.text(word, cursorX, cursorY);
                        cursorX += wordWidth;
                    });
                });

                cursorY += lineHeight;

                // Page break check after a line
                if (cursorY > pageHeight - margin) {
                    doc.addPage();
                    cursorY = margin;
                }
            });

            // Save
            const safeName = (employee.Name || 'Employee').replace(/ /g, '_');
            doc.save(`Offer_Letter_${safeName}.pdf`);

            setStatusMessage({
                type: 'success',
                text: `Offer letter downloaded for ${employee.Name || 'Employee'}`,
            });
        } catch (error) {
            console.error(error);
            setStatusMessage({ type: 'error', text: 'Failed to create offer letter: ' + error.message });
        } finally {
            setProcessing(false);
        }
    };

    const isPayroll = mode === 'payroll';
    const isOffer = mode === 'offer';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                }}
            >
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                    {isPayroll
                        ? 'Select Employees for Payslips'
                        : isOffer
                          ? 'Select Employee for Offer'
                          : 'Directory'}
                </h3>
                {isPayroll && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <TextControl
                            label="Payroll Month"
                            hideLabelFromVision
                            type="month"
                            value={payrollMonth}
                            onChange={setPayrollMonth}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                        <Button
                            variant="primary"
                            onClick={handleRunPayroll}
                            disabled={selectedIds.size === 0 || processing}
                            isBusy={processing}
                        >
                            {processing ? 'Processing...' : `Download Payslips (${selectedIds.size})`}
                        </Button>
                    </div>
                )}
            </div>

            {statusMessage && (
                <Notice
                    status={statusMessage.type === 'error' ? 'error' : statusMessage.type === 'info' ? 'info' : 'success'}
                    onRemove={() => setStatusMessage(null)}
                >
                    {statusMessage.text}
                </Notice>
            )}

            <div className="wpds-table-wrap">
                <table className="wpds-table">
                    <thead>
                        <tr>
                            {isPayroll && (
                                <th scope="col">
                                    <span className="screen-reader-text">Select</span>
                                </th>
                            )}
                            <th scope="col">Name</th>
                            <th scope="col">Role</th>
                            <th scope="col">Email</th>
                            <th scope="col">Start Date</th>
                            <th scope="col">Salary</th>
                            {(isOffer || mode === 'view' || isPayroll) && (
                                <th scope="col" style={{ textAlign: 'right' }}>
                                    Actions
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {employees.length === 0 ? (
                            <tr>
                                <td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem' }}>
                                    No employees found.
                                </td>
                            </tr>
                        ) : (
                            employees.map((employee) => (
                                <tr
                                    key={employee.ID}
                                    style={
                                        selectedIds.has(employee.ID)
                                            ? { background: 'var(--wpds-color-bg-interactive-brand-soft)' }
                                            : undefined
                                    }
                                >
                                    {isPayroll && (
                                        <td>
                                            <CheckboxControl
                                                aria-label={`Select ${employee.Name}`}
                                                checked={selectedIds.has(employee.ID)}
                                                onChange={() => toggleSelection(employee.ID)}
                                                __nextHasNoMarginBottom
                                            />
                                        </td>
                                    )}
                                    <td>
                                        <div style={{ fontWeight: 600, color: 'var(--wpds-color-fg-primary)' }}>
                                            {employee.Name}
                                        </div>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--wpds-color-fg-muted)' }}>
                                            {employee.ID}
                                        </div>
                                    </td>
                                    <td>
                                        <div>{employee.Which}</div>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--wpds-color-fg-muted)' }}>
                                            {employee.Type}
                                        </div>
                                    </td>
                                    <td>{employee.Email}</td>
                                    <td>{employee['Start Date']}</td>
                                    <td>
                                        {employee['Payment Amount']
                                            ? `₹${Number(employee['Payment Amount']).toLocaleString()}`
                                            : '-'}
                                    </td>
                                    {(isOffer || mode === 'view' || isPayroll) && (
                                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                            {isOffer ? (
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => handleGenerateOffer(employee)}
                                                    disabled={processing}
                                                >
                                                    <FileText size={14} style={{ marginRight: '0.35rem' }} aria-hidden="true" />
                                                    Generate
                                                </Button>
                                            ) : isPayroll ? (
                                                <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                                                    <Button
                                                        variant="tertiary"
                                                        onClick={() => setViewingHistoryEmployee(employee)}
                                                        label="View History"
                                                    >
                                                        <History size={15} aria-hidden="true" />
                                                    </Button>
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => handleEmailPayslip(employee)}
                                                    >
                                                        <Mail size={14} style={{ marginRight: '0.35rem' }} aria-hidden="true" />
                                                        Email
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                                                    <Button
                                                        variant="tertiary"
                                                        onClick={() => setViewingHistoryEmployee(employee)}
                                                        label="View History"
                                                    >
                                                        <History size={15} aria-hidden="true" />
                                                    </Button>
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => onEdit && onEdit(employee)}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="tertiary"
                                                        isDestructive
                                                        onClick={() => onDelete && onDelete(employee.ID)}
                                                    >
                                                        Delete
                                                    </Button>
                                                </div>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {viewingHistoryEmployee && (
                <PayrollHistoryModal
                    employee={viewingHistoryEmployee}
                    onClose={() => setViewingHistoryEmployee(null)}
                />
            )}
        </div>
    );
}
