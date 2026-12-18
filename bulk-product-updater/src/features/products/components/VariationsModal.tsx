import React, { useState } from 'react';
import { Button, Notice, SelectControl, Spinner, TextControl } from '@wordpress/components';
import { Plus } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import {
    useBatchUpdateVariations,
    useCreateVariation,
    useProductVariations,
    useUpdateVariation,
} from '../../../hooks/useVariations';
import type { Product, ProductVariation } from '../../../types/product';
import { EditableCell } from '../../spreadsheet/components/EditableCell';

interface VariationsModalProps {
    product: Product;
    isOpen: boolean;
    onClose: () => void;
}

type VariationBulkAction = '' | 'set_regular_price' | 'set_sale_price' | 'set_stock_status' | 'set_status';

export const VariationsModal: React.FC<VariationsModalProps> = ({ product, isOpen, onClose }) => {
    const { data: variations = [], isLoading } = useProductVariations(product.id, isOpen);
    const createVariation = useCreateVariation(product.id);
    const updateVariation = useUpdateVariation(product.id);
    const batchUpdateVariations = useBatchUpdateVariations(product.id);

    const [bulkAction, setBulkAction] = useState<VariationBulkAction>('');
    const [bulkValue, setBulkValue] = useState('');

    const productAttributes = product.attributes?.filter((a) => a.variation !== false) || [];
    const [attrSelections, setAttrSelections] = useState<Record<string, string>>(() => {
        const initial: Record<string, string> = {};
        productAttributes.forEach((attr) => {
            if (attr.options[0]) initial[attr.name] = attr.options[0];
        });
        return initial;
    });
    const [customAttrName, setCustomAttrName] = useState('Size');
    const [customAttrOption, setCustomAttrOption] = useState('');
    const [newSku, setNewSku] = useState('');
    const [newRegularPrice, setNewRegularPrice] = useState(product.regular_price || '');
    const [newStock, setNewStock] = useState('10');

    const handleBulkApply = () => {
        if (!bulkAction || !bulkValue || variations.length === 0) return;

        const updates = variations.map((v) => {
            const patch: Partial<ProductVariation> & { id: number } = { id: v.id };
            if (bulkAction === 'set_regular_price') patch.regular_price = bulkValue;
            if (bulkAction === 'set_sale_price') patch.sale_price = bulkValue;
            if (bulkAction === 'set_stock_status') {
                patch.stock_status = bulkValue as ProductVariation['stock_status'];
            }
            if (bulkAction === 'set_status') {
                patch.status = bulkValue as ProductVariation['status'];
            }
            return patch;
        });

        batchUpdateVariations.mutate(
            { update: updates },
            {
                onSuccess: () => {
                    setBulkAction('');
                    setBulkValue('');
                },
            }
        );
    };

    const handleAddVariation = (e: React.FormEvent) => {
        e.preventDefault();
        const attributes =
            productAttributes.length > 0
                ? productAttributes.map((attr) => ({
                      id: attr.id,
                      name: attr.name,
                      option: attrSelections[attr.name] || attr.options[0] || '',
                  }))
                : customAttrOption.trim()
                  ? [{ name: customAttrName.trim() || 'Option', option: customAttrOption.trim() }]
                  : [];

        createVariation.mutate(
            {
                sku: newSku.trim() || undefined,
                regular_price: newRegularPrice.trim() || '0.00',
                manage_stock: true,
                stock_quantity: newStock === '' ? 0 : Number(newStock),
                stock_status: 'instock',
                status: 'publish',
                attributes,
            },
            {
                onSuccess: () => {
                    setNewSku('');
                    setCustomAttrOption('');
                },
            }
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Variations — ${product.name}`} size="large">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Bulk Update All Variations */}
                <div
                    style={{
                        display: 'flex',
                        gap: '0.65rem',
                        alignItems: 'flex-end',
                        flexWrap: 'wrap',
                        padding: '0.85rem',
                        background: 'var(--wpds-color-bg-surface-subtle)',
                        border: '1px solid var(--wpds-color-border-subtle)',
                        borderRadius: '8px',
                    }}
                >
                    <div style={{ minWidth: '175px' }}>
                        <SelectControl<VariationBulkAction>
                            label="Bulk Update Variations"
                            value={bulkAction}
                            options={[
                                { label: 'Choose action...', value: '' },
                                { label: 'Set Regular Price', value: 'set_regular_price' },
                                { label: 'Set Sale Price', value: 'set_sale_price' },
                                { label: 'Set Stock Status', value: 'set_stock_status' },
                                { label: 'Set Status', value: 'set_status' },
                            ]}
                            onChange={(val) => {
                                setBulkAction(val);
                                setBulkValue('');
                            }}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                    </div>

                    {(bulkAction === 'set_regular_price' || bulkAction === 'set_sale_price') && (
                        <div style={{ minWidth: '140px' }}>
                            <TextControl
                                label="Price"
                                placeholder="0.00"
                                value={bulkValue}
                                onChange={setBulkValue}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                    )}

                    {bulkAction === 'set_stock_status' && (
                        <div style={{ minWidth: '160px' }}>
                            <SelectControl<string>
                                label="Stock Status"
                                value={bulkValue}
                                options={[
                                    { label: 'Select...', value: '' },
                                    { label: 'In Stock', value: 'instock' },
                                    { label: 'Out of Stock', value: 'outofstock' },
                                    { label: 'On Backorder', value: 'onbackorder' },
                                ]}
                                onChange={setBulkValue}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                    )}

                    {bulkAction === 'set_status' && (
                        <div style={{ minWidth: '150px' }}>
                            <SelectControl<string>
                                label="Status"
                                value={bulkValue}
                                options={[
                                    { label: 'Select...', value: '' },
                                    { label: 'Publish', value: 'publish' },
                                    { label: 'Private', value: 'private' },
                                    { label: 'Draft', value: 'draft' },
                                ]}
                                onChange={setBulkValue}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                    )}

                    <Button
                        variant="primary"
                        onClick={handleBulkApply}
                        isBusy={batchUpdateVariations.isPending}
                        disabled={!bulkAction || !bulkValue || variations.length === 0 || batchUpdateVariations.isPending}
                    >
                        Apply to All ({variations.length})
                    </Button>
                </div>

                {/* Existing Variations Table */}
                {isLoading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem' }}>
                        <Spinner />
                        <span>Loading variations...</span>
                    </div>
                ) : variations.length === 0 ? (
                    <Notice status="info" isDismissible={false}>
                        No variations found yet for this variable product. Add one below.
                    </Notice>
                ) : (
                    <div style={{ overflowX: 'auto', border: '1px solid var(--wpds-color-border-subtle)', borderRadius: '8px' }}>
                        <table className="spreadsheet-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Attributes</th>
                                    <th>SKU</th>
                                    <th>Reg. Price</th>
                                    <th>Sale Price</th>
                                    <th>Stock</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {variations.map((v) => (
                                    <tr key={v.id}>
                                        <td>#{v.id}</td>
                                        <td>
                                            {v.attributes.length > 0
                                                ? v.attributes.map((a) => `${a.name}: ${a.option}`).join(' · ')
                                                : 'Default'}
                                        </td>
                                        <td>
                                            <EditableCell
                                                id={v.id}
                                                value={v.sku}
                                                field="sku"
                                                onCommit={(val) =>
                                                    updateVariation.mutate({ variationId: v.id, sku: String(val) })
                                                }
                                            />
                                        </td>
                                        <td>
                                            <EditableCell
                                                id={v.id}
                                                value={v.regular_price}
                                                field="regular_price"
                                                onCommit={(val) =>
                                                    updateVariation.mutate({
                                                        variationId: v.id,
                                                        regular_price: String(val),
                                                    })
                                                }
                                            />
                                        </td>
                                        <td>
                                            <EditableCell
                                                id={v.id}
                                                value={v.sale_price}
                                                field="sale_price"
                                                onCommit={(val) =>
                                                    updateVariation.mutate({
                                                        variationId: v.id,
                                                        sale_price: String(val),
                                                    })
                                                }
                                            />
                                        </td>
                                        <td>
                                            <EditableCell
                                                id={v.id}
                                                value={v.stock_quantity}
                                                field="stock_quantity"
                                                type="number"
                                                onCommit={(val) =>
                                                    updateVariation.mutate({
                                                        variationId: v.id,
                                                        manage_stock: true,
                                                        stock_quantity: Number(val),
                                                    })
                                                }
                                            />
                                        </td>
                                        <td>
                                            <span className={`status-badge status-${v.status}`}>{v.status}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Add New Variation */}
                <form
                    onSubmit={handleAddVariation}
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid var(--wpds-color-border-subtle)',
                    }}
                >
                    <strong style={{ fontSize: '0.9rem' }}>Add New Variation</strong>
                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        {productAttributes.length > 0 ? (
                            productAttributes.map((attr) => (
                                <div key={attr.name} style={{ minWidth: '130px' }}>
                                    <SelectControl<string>
                                        label={attr.name}
                                        value={attrSelections[attr.name] || attr.options[0] || ''}
                                        options={attr.options.map((opt) => ({ label: opt, value: opt }))}
                                        onChange={(val) =>
                                            setAttrSelections((prev) => ({ ...prev, [attr.name]: val }))
                                        }
                                        __next40pxDefaultSize
                                        __nextHasNoMarginBottom
                                    />
                                </div>
                            ))
                        ) : (
                            <>
                                <div style={{ width: '120px' }}>
                                    <TextControl
                                        label="Attribute"
                                        value={customAttrName}
                                        onChange={setCustomAttrName}
                                        __next40pxDefaultSize
                                        __nextHasNoMarginBottom
                                    />
                                </div>
                                <div style={{ width: '120px' }}>
                                    <TextControl
                                        label="Option"
                                        placeholder="e.g. XL"
                                        value={customAttrOption}
                                        onChange={setCustomAttrOption}
                                        __next40pxDefaultSize
                                        __nextHasNoMarginBottom
                                    />
                                </div>
                            </>
                        )}
                        <div style={{ width: '130px' }}>
                            <TextControl
                                label="SKU"
                                placeholder="Optional"
                                value={newSku}
                                onChange={setNewSku}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                        <div style={{ width: '100px' }}>
                            <TextControl
                                label="Reg. Price"
                                placeholder="0.00"
                                value={newRegularPrice}
                                onChange={setNewRegularPrice}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                        <div style={{ width: '90px' }}>
                            <TextControl
                                label="Stock"
                                type="number"
                                value={newStock}
                                onChange={setNewStock}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        </div>
                        <Button type="submit" variant="secondary" isBusy={createVariation.isPending}>
                            <Plus size={14} /> Add Variation
                        </Button>
                    </div>
                </form>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button variant="secondary" onClick={onClose}>
                        Done
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
