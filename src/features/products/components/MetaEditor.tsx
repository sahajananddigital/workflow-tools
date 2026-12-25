import React, { useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { Trash2, Plus } from 'lucide-react';
import { useUpdateProduct } from '../../../hooks/useUpdateProduct';
import { Modal } from '../../../components/Modal';
import { sanitizeText, sanitizeHtml } from '../../../utils/sanitize';

interface MetaData {
    id?: number;
    key: string;
    value: unknown;
}

interface MetaEditorProps {
    productId: number;
    initialMeta: MetaData[];
    isOpen: boolean;
    onClose: () => void;
}

export const MetaEditor: React.FC<MetaEditorProps> = ({ productId, initialMeta, isOpen, onClose }) => {
    const [meta, setMeta] = useState<MetaData[]>(() => initialMeta || []);
    const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
    const updateProduct = useUpdateProduct();

    if (isOpen !== prevIsOpen) {
        setPrevIsOpen(isOpen);
        if (isOpen) {
            setMeta(initialMeta || []);
        }
    }

    const handleChange = (index: number, field: 'key' | 'value', value: string) => {
        const newMeta = [...meta];
        newMeta[index] = { ...newMeta[index], [field]: value };
        setMeta(newMeta);
    };

    const handleAdd = () => {
        setMeta([...meta, { key: '', value: '' }]);
    };

    const handleRemove = (index: number) => {
        setMeta(meta.filter((_, i) => i !== index));
    };

    const handleSave = () => {
        const validMeta = meta
            .filter((m) => m.key.trim() !== '')
            .map((m) => ({
                ...m,
                key: sanitizeText(m.key),
                value: typeof m.value === 'string' ? sanitizeHtml(m.value) : m.value,
            }));

        updateProduct.mutate(
            { id: productId, meta_data: validMeta },
            {
                onSuccess: () => {
                    onClose();
                },
            }
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Edit Meta Data (ID: ${productId})`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: '420px' }}>
                {meta.map((m, index) => (
                    <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                            <TextControl
                                aria-label="Meta key"
                                placeholder="Key"
                                value={m.key}
                                onChange={(val) => handleChange(index, 'key', val)}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                        <div style={{ flex: 2 }}>
                            <TextControl
                                aria-label="Meta value"
                                placeholder="Value"
                                value={typeof m.value === 'string' ? m.value : JSON.stringify(m.value)}
                                onChange={(val) => handleChange(index, 'value', val)}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                        <Button
                            variant="tertiary"
                            isDestructive
                            icon={<Trash2 size={16} />}
                            label="Remove meta field"
                            onClick={() => handleRemove(index)}
                        />
                    </div>
                ))}

                <div>
                    <Button variant="secondary" onClick={handleAdd}>
                        <Plus size={15} /> Add Meta Field
                    </Button>
                </div>

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: '0.75rem',
                        marginTop: '0.5rem',
                        paddingTop: '1rem',
                        borderTop: '1px solid var(--wpds-color-border-subtle)',
                    }}
                >
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        isBusy={updateProduct.isPending}
                        disabled={updateProduct.isPending}
                    >
                        {updateProduct.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
