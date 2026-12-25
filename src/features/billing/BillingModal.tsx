import React, { useState } from 'react';
import { Button, ExternalLink, Notice, TextControl } from '@wordpress/components';
import { Modal } from '../../components/Modal';
import { FOSSBILLING_ORDER_URL } from '../../config/billing';
import { useBilling } from './BillingContext';

interface BillingModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const BillingModal: React.FC<BillingModalProps> = ({ isOpen, onClose }) => {
    const { license, isLicensed, isTrial, isVerifying, verifyAndActivate, clearLicense } = useBilling();
    const [licenseKeyInput, setLicenseKeyInput] = useState(license.licenseKey || '');
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        const result = await verifyAndActivate(licenseKeyInput);
        setFeedback({
            type: result.valid ? 'success' : 'error',
            text: result.message,
        });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="License & FOSSBilling Subscription">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: '400px' }}>
                <Notice status={isLicensed ? 'success' : 'warning'} isDismissible={false}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div>
                            <strong>{isLicensed ? 'Active License' : isTrial ? 'Trial Mode' : 'Unlicensed'}</strong>
                            <div style={{ fontSize: '0.82rem', marginTop: '0.15rem' }}>
                                {isLicensed && license.licenseKey
                                    ? `Key: ${license.licenseKey}${license.licensedTo ? ` · ${license.licensedTo}` : ''}${license.expiresAt ? ` (Expires: ${license.expiresAt})` : ''}`
                                    : 'Purchase a plan via FOSSBilling to unlock full licensed access.'}
                            </div>
                        </div>
                        <ExternalLink href={FOSSBILLING_ORDER_URL}>
                            {isLicensed ? 'Manage Billing' : 'Buy License'}
                        </ExternalLink>
                    </div>
                </Notice>

                <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <TextControl
                        label="FOSSBilling License Key"
                        placeholder="Enter your license key..."
                        value={licenseKeyInput}
                        onChange={setLicenseKeyInput}
                        help="Verified directly via FOSSBilling."
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <Button type="submit" variant="primary" isBusy={isVerifying} disabled={isVerifying || !licenseKeyInput.trim()}>
                        Verify License Key
                    </Button>
                </form>

                {feedback && (
                    <Notice status={feedback.type === 'success' ? 'success' : 'error'} isDismissible={false}>
                        {feedback.text}
                    </Notice>
                )}

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid var(--wpds-color-border-subtle)',
                    }}
                >
                    {isLicensed ? (
                        <Button
                            variant="secondary"
                            isDestructive
                            onClick={() => {
                                clearLicense();
                                setLicenseKeyInput('');
                                setFeedback(null);
                            }}
                        >
                            Deactivate License
                        </Button>
                    ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--wpds-color-fg-muted)' }}>
                            Billing handled by Sahajanand Digital FOSSBilling
                        </span>
                    )}
                    <Button variant="secondary" onClick={onClose}>
                        Close
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
