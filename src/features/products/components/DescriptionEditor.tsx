import React, { useState } from 'react';
import { Button } from '@wordpress/components';
import { useUpdateProduct } from '../../../hooks/useUpdateProduct';
import { Modal } from '../../../components/Modal';
import { RichTextEditor } from '../../../components/RichTextEditor';
import { sanitizeHtml } from '../../../utils/sanitize';

interface DescriptionEditorProps {
    productId: number;
    initialDescription: string;
    initialShortDescription: string;
    isOpen: boolean;
    onClose: () => void;
}

export const DescriptionEditor: React.FC<DescriptionEditorProps> = ({
    productId,
    initialDescription,
    initialShortDescription,
    isOpen,
    onClose,
}) => {
    const [description, setDescription] = useState(initialDescription || '');
    const [shortDescription, setShortDescription] = useState(initialShortDescription || '');
    const updateProduct = useUpdateProduct();

    const handleSave = () => {
        updateProduct.mutate(
            {
                id: productId,
                description: sanitizeHtml(description),
                short_description: sanitizeHtml(shortDescription),
            },
            {
                onSuccess: () => {
                    onClose();
                },
            }
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Edit Content (ID: ${productId})`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '70vh', overflowY: 'auto', paddingRight: '6px' }}>
                <RichTextEditor
                    label="Short Description"
                    value={shortDescription}
                    onChange={setShortDescription}
                    height="150px"
                />

                <RichTextEditor
                    label="Main Description"
                    value={description}
                    onChange={setDescription}
                    height="250px"
                />

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: '0.75rem',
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
                        {updateProduct.isPending ? 'Saving...' : 'Save Content'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
