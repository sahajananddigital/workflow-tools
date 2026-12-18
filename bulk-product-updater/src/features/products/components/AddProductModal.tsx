import React, { useState } from 'react';
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { Modal } from '../../../components/Modal';
import { useCreateProduct } from '../../../hooks/useCreateProduct';
import type { Product } from '../../../types/product';

interface AddProductModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({ isOpen, onClose }) => {
    const [name, setName] = useState('');
    const [type, setType] = useState<'simple' | 'variable'>('simple');
    const [regularPrice, setRegularPrice] = useState('');
    const [sku, setSku] = useState('');
    const [attributeName, setAttributeName] = useState('Size');
    const [attributeOptions, setAttributeOptions] = useState('S, M, L');

    const createProductMutation = useCreateProduct();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = attributeOptions
            .split(',')
            .map((opt) => opt.trim())
            .filter(Boolean);

        const newProduct: Partial<Product> = {
            name,
            type,
            regular_price: type === 'simple' ? regularPrice : undefined,
            sku,
            ...(type === 'variable' && options.length > 0
                ? {
                      attributes: [
                          {
                              name: attributeName.trim() || 'Size',
                              visible: true,
                              variation: true,
                              options,
                          },
                      ],
                  }
                : {}),
        };

        createProductMutation.mutate(newProduct, {
            onSuccess: () => {
                onClose();
                setName('');
                setRegularPrice('');
                setSku('');
            },
        });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Add New Product">
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: '420px' }}>
                <TextControl
                    label="Product Name"
                    placeholder="e.g. Blue T-Shirt"
                    value={name}
                    onChange={setName}
                    required
                    __next40pxDefaultSize
                    __nextHasNoMarginBottom
                />

                <SelectControl<'simple' | 'variable'>
                    label="Product Type"
                    value={type}
                    options={[
                        { label: 'Simple Product', value: 'simple' },
                        { label: 'Variable Product', value: 'variable' },
                    ]}
                    onChange={setType}
                    __next40pxDefaultSize
                    __nextHasNoMarginBottom
                />

                <div style={{ display: 'flex', gap: '1rem' }}>
                    {type === 'simple' && (
                        <div style={{ flex: 1 }}>
                            <TextControl
                                label="Regular Price"
                                placeholder="0.00"
                                value={regularPrice}
                                onChange={setRegularPrice}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                    )}
                    <div style={{ flex: 1 }}>
                        <TextControl
                            label="SKU"
                            placeholder="Optional"
                            value={sku}
                            onChange={setSku}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                    </div>
                </div>

                {type === 'variable' && (
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <div style={{ width: '140px' }}>
                            <TextControl
                                label="Attribute Name"
                                placeholder="Size"
                                value={attributeName}
                                onChange={setAttributeName}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                        <div style={{ flex: 1 }}>
                            <TextControl
                                label="Attribute Options"
                                placeholder="S, M, L"
                                help="Comma-separated values for product variations."
                                value={attributeOptions}
                                onChange={setAttributeOptions}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                    </div>
                )}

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
                        type="submit"
                        variant="primary"
                        isBusy={createProductMutation.isPending}
                        disabled={createProductMutation.isPending || !name.trim()}
                    >
                        {createProductMutation.isPending ? 'Creating...' : 'Create Product'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};
