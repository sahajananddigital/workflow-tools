import React, { useState } from 'react';
import { Button, SelectControl } from '@wordpress/components';
import { useBulkUpdateProducts } from '../../../hooks/useBulkUpdateProducts';
import type { Product } from '../../../types/product';

interface BulkActionToolbarProps {
    selectedIds: number[];
    onClearSelection: () => void;
}

type BulkActionType = '' | 'set_status' | 'set_stock_status';

export const BulkActionToolbar: React.FC<BulkActionToolbarProps> = ({ selectedIds, onClearSelection }) => {
    const bulkUpdate = useBulkUpdateProducts();
    const [action, setAction] = useState<BulkActionType>('');
    const [value, setValue] = useState('');

    if (selectedIds.length === 0) return null;

    const handleApply = () => {
        if (!action || !value) return;

        const updates: (Partial<Product> & { id: number })[] = selectedIds.map((id) => {
            const update: Partial<Product> & { id: number } = { id };
            if (action === 'set_status') {
                update.status = value as Product['status'];
            }
            if (action === 'set_stock_status') {
                update.stock_status = value as Product['stock_status'];
            }
            return update;
        });

        if (updates.length > 0) {
            bulkUpdate.mutate(
                { update: updates },
                {
                    onSuccess: () => {
                        onClearSelection();
                        setAction('');
                        setValue('');
                    },
                }
            );
        }
    };

    return (
        <div className="toolbar">
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600 }}>{selectedIds.length} Selected</span>
                <div style={{ minWidth: '170px' }}>
                    <SelectControl
                        aria-label="Bulk action"
                        value={action}
                        options={[
                            { label: 'Choose Action...', value: '' },
                            { label: 'Set Status', value: 'set_status' },
                            { label: 'Set Stock Status', value: 'set_stock_status' },
                        ]}
                        onChange={(nextAction) => {
                            setAction(nextAction);
                            setValue('');
                        }}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                </div>

                {action === 'set_status' && (
                    <div style={{ minWidth: '150px' }}>
                        <SelectControl<string>
                            aria-label="Status value"
                            value={value}
                            options={[
                                { label: 'Select status...', value: '' },
                                { label: 'Publish', value: 'publish' },
                                { label: 'Draft', value: 'draft' },
                                { label: 'Private', value: 'private' },
                            ]}
                            onChange={(nextVal) => setValue(nextVal)}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                    </div>
                )}

                {action === 'set_stock_status' && (
                    <div style={{ minWidth: '160px' }}>
                        <SelectControl<string>
                            aria-label="Stock status value"
                            value={value}
                            options={[
                                { label: 'Select stock...', value: '' },
                                { label: 'In Stock', value: 'instock' },
                                { label: 'Out of Stock', value: 'outofstock' },
                                { label: 'On Backorder', value: 'onbackorder' },
                            ]}
                            onChange={(nextVal) => setValue(nextVal)}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                    </div>
                )}

                <Button
                    variant="primary"
                    onClick={handleApply}
                    isBusy={bulkUpdate.isPending}
                    disabled={!action || !value || bulkUpdate.isPending}
                >
                    {bulkUpdate.isPending ? 'Applying...' : 'Apply'}
                </Button>
                <Button variant="tertiary" onClick={onClearSelection}>
                    Clear
                </Button>
            </div>
        </div>
    );
};
