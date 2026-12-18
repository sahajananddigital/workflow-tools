import React, { useState } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    type ColumnDef,
} from '@tanstack/react-table';
import { Button, CheckboxControl, Spinner } from '@wordpress/components';
import { ChevronDown, ChevronRight, Settings } from 'lucide-react';
import { useProductVariations, useUpdateVariation } from '../../../hooks/useVariations';
import type { Product } from '../../../types/product';
import { EditableCell } from './EditableCell';
import { BulkActionToolbar } from './BulkActionToolbar';
import { MetaEditor } from '../../products/components/MetaEditor';
import { DescriptionEditor } from '../../products/components/DescriptionEditor';
import { ImageManagerModal } from '../../products/components/ImageManagerModal';
import { VariationsModal } from '../../products/components/VariationsModal';
import '../Spreadsheet.css';

interface ProductTableProps {
    data: Product[];
    isLoading: boolean;
}

interface VariationRowsProps {
    product: Product;
    colSpan: number;
    onManage: () => void;
}

const VariationRows: React.FC<VariationRowsProps> = ({ product, colSpan, onManage }) => {
    const { data: variations = [], isLoading } = useProductVariations(product.id, true);
    const updateVariation = useUpdateVariation(product.id);

    if (isLoading) {
        return (
            <tr className="variation-subrow">
                <td colSpan={colSpan} style={{ padding: '0.75rem 1.5rem', color: 'var(--wpds-color-fg-muted)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Spinner /> Loading variations for {product.name}...
                    </span>
                </td>
            </tr>
        );
    }

    if (variations.length === 0) {
        return (
            <tr className="variation-subrow">
                <td colSpan={colSpan} style={{ padding: '0.75rem 1.5rem', color: 'var(--wpds-color-fg-muted)' }}>
                    <span style={{ marginRight: '0.75rem' }}>No variations yet.</span>
                    <Button variant="secondary" size="compact" onClick={onManage}>
                        Add Variation
                    </Button>
                </td>
            </tr>
        );
    }

    return (
        <>
            {variations.map((v) => {
                const attrLabel =
                    v.attributes.length > 0
                        ? v.attributes.map((a) => `${a.name}: ${a.option}`).join(' · ')
                        : `Variation #${v.id}`;
                return (
                    <tr key={`var-${product.id}-${v.id}`} className="variation-subrow">
                        <td />
                        <td style={{ color: 'var(--wpds-color-fg-muted)' }}>↳ #{v.id}</td>
                        <td>
                            {v.image?.src ? (
                                <img
                                    src={v.image.src}
                                    alt={attrLabel}
                                    style={{ width: '32px', height: '32px', objectFit: 'cover', borderRadius: '4px' }}
                                />
                            ) : (
                                <span style={{ fontSize: '11px', color: 'var(--wpds-color-fg-muted)' }}>var</span>
                            )}
                        </td>
                        <td>
                            <span className="variation-attr-pill">{attrLabel}</span>
                        </td>
                        <td>
                            <span className="type-badge type-variation">variation</span>
                        </td>
                        <td>
                            <div style={{ minWidth: '115px' }}>
                                <EditableCell
                                    id={v.id}
                                    value={v.sku}
                                    field="sku"
                                    onCommit={(val) => updateVariation.mutate({ variationId: v.id, sku: String(val) })}
                                />
                            </div>
                        </td>
                        <td>
                            <div style={{ minWidth: '75px' }}>
                                <EditableCell
                                    id={v.id}
                                    value={v.regular_price}
                                    field="regular_price"
                                    onCommit={(val) =>
                                        updateVariation.mutate({ variationId: v.id, regular_price: String(val) })
                                    }
                                />
                            </div>
                        </td>
                        <td>
                            <div style={{ minWidth: '75px' }}>
                                <EditableCell
                                    id={v.id}
                                    value={v.sale_price}
                                    field="sale_price"
                                    onCommit={(val) =>
                                        updateVariation.mutate({ variationId: v.id, sale_price: String(val) })
                                    }
                                />
                            </div>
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
                        <td />
                        <td>
                            <Button variant="tertiary" size="compact" onClick={onManage}>
                                Bulk
                            </Button>
                        </td>
                    </tr>
                );
            })}
        </>
    );
};

export const ProductTable: React.FC<ProductTableProps> = ({ data, isLoading }) => {
    const [rowSelection, setRowSelection] = useState({});
    const [expandedProductIds, setExpandedProductIds] = useState<Record<number, boolean>>({});
    const [editingMetaProduct, setEditingMetaProduct] = useState<Product | null>(null);
    const [editingDescProduct, setEditingDescProduct] = useState<Product | null>(null);
    const [managingVariationsProduct, setManagingVariationsProduct] = useState<Product | null>(null);
    const [editImages, setEditImages] = useState<{
        productId: number;
        currentImages: { id: number; src: string }[];
        isOpen: boolean;
    }>({
        productId: 0,
        currentImages: [],
        isOpen: false,
    });

    const toggleExpand = (productId: number) => {
        setExpandedProductIds((prev) => ({
            ...prev,
            [productId]: !prev[productId],
        }));
    };

    const onEditImages = (productId: number, images: { id: number; src: string }[]) => {
        setEditImages({
            productId,
            currentImages: images || [],
            isOpen: true,
        });
    };

    const columns = React.useMemo<ColumnDef<Product>[]>(
        () => [
            {
                id: 'select',
                header: ({ table }) => (
                    <CheckboxControl
                        aria-label="Select all products"
                        checked={table.getIsAllPageRowsSelected()}
                        indeterminate={table.getIsSomePageRowsSelected()}
                        onChange={(checked) => table.toggleAllPageRowsSelected(checked)}
                        __nextHasNoMarginBottom
                    />
                ),
                cell: ({ row }) => (
                    <CheckboxControl
                        aria-label={`Select product ${row.original.name}`}
                        checked={row.getIsSelected()}
                        disabled={!row.getCanSelect()}
                        onChange={(checked) => row.toggleSelected(checked)}
                        __nextHasNoMarginBottom
                    />
                ),
                size: 44,
            },
            {
                accessorKey: 'id',
                header: 'ID',
                size: 60,
            },
            {
                accessorKey: 'images',
                header: 'Image',
                cell: (info) => {
                    const images = info.getValue() as Product['images'];
                    const src = images && images.length > 0 ? images[0].src : null;
                    return (
                        <Button
                            variant="tertiary"
                            onClick={() => onEditImages(info.row.original.id, images || [])}
                            title="Manage product images"
                            style={{ padding: 0, height: '40px', width: '40px', minWidth: '40px', overflow: 'hidden' }}
                        >
                            {src ? (
                                <img
                                    src={src}
                                    alt="Product"
                                    style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }}
                                />
                            ) : (
                                <span style={{ fontSize: '11px', color: 'var(--wpds-color-fg-muted)' }}>img</span>
                            )}
                        </Button>
                    );
                },
                size: 64,
                enableSorting: false,
            },
            {
                accessorKey: 'name',
                header: 'Name',
                size: 250,
                cell: (info) => {
                    const product = info.row.original;
                    const isVariable = product.type === 'variable';
                    const isExpanded = Boolean(expandedProductIds[product.id]);

                    return (
                        <div style={{ minWidth: '220px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            {isVariable && (
                                <Button
                                    variant="tertiary"
                                    size="compact"
                                    onClick={() => toggleExpand(product.id)}
                                    label={isExpanded ? 'Collapse variations' : 'Expand variations'}
                                    style={{ padding: '2px', minWidth: '24px' }}
                                >
                                    {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                </Button>
                            )}
                            <EditableCell
                                id={product.id}
                                value={info.getValue() as string}
                                field="name"
                            />
                        </div>
                    );
                },
            },
            {
                accessorKey: 'type',
                header: 'Type',
                size: 135,
                cell: ({ row }) => {
                    const product = row.original;
                    const isVariable = product.type === 'variable';
                    const varCount = product.variations?.length;
                    return isVariable ? (
                        <Button
                            variant="secondary"
                            size="compact"
                            onClick={() => setManagingVariationsProduct(product)}
                            title="Manage variations"
                        >
                            variable{typeof varCount === 'number' ? ` (${varCount})` : ''}
                        </Button>
                    ) : (
                        <span className={`type-badge type-${product.type}`}>{product.type}</span>
                    );
                },
            },
            {
                accessorKey: 'sku',
                header: 'SKU',
                size: 130,
                cell: (info) => (
                    <div style={{ minWidth: '115px' }}>
                        <EditableCell
                            id={info.row.original.id}
                            value={info.getValue() as string}
                            field="sku"
                        />
                    </div>
                ),
            },
            {
                accessorKey: 'regular_price',
                header: 'Reg. Price',
                size: 95,
                cell: (info) => (
                    <div style={{ minWidth: '75px' }}>
                        <EditableCell
                            id={info.row.original.id}
                            value={info.getValue() as string}
                            field="regular_price"
                            disabled={info.row.original.type === 'variable'}
                            placeholder={info.row.original.type === 'variable' ? 'Per var' : undefined}
                        />
                    </div>
                ),
            },
            {
                accessorKey: 'sale_price',
                header: 'Sale Price',
                size: 95,
                cell: (info) => (
                    <div style={{ minWidth: '75px' }}>
                        <EditableCell
                            id={info.row.original.id}
                            value={info.getValue() as string}
                            field="sale_price"
                            disabled={info.row.original.type === 'variable'}
                            placeholder={info.row.original.type === 'variable' ? 'Per var' : undefined}
                        />
                    </div>
                ),
            },
            {
                accessorKey: 'stock_quantity',
                header: 'Stock',
                cell: (info) => (
                    <EditableCell
                        id={info.row.original.id}
                        value={info.getValue() as number}
                        field="stock_quantity"
                        type="number"
                        disabled={info.row.original.type === 'variable'}
                        placeholder={info.row.original.type === 'variable' ? 'Per var' : undefined}
                    />
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: (info) => {
                    const status = info.getValue() as string;
                    return <span className={`status-badge status-${status}`}>{status}</span>;
                },
            },
            {
                id: 'meta',
                header: 'Meta',
                cell: ({ row }) => (
                    <Button
                        variant="tertiary"
                        size="compact"
                        icon={<Settings size={16} />}
                        label="Edit Meta Fields"
                        onClick={() => setEditingMetaProduct(row.original)}
                    />
                ),
                size: 56,
            },
            {
                id: 'content',
                header: 'Content',
                cell: ({ row }) => (
                    <Button
                        variant="secondary"
                        size="compact"
                        onClick={() => setEditingDescProduct(row.original)}
                    >
                        Edit
                    </Button>
                ),
                size: 76,
            },
        ],
        [expandedProductIds]
    );

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        enableRowSelection: true,
        state: {
            rowSelection,
        },
        onRowSelectionChange: setRowSelection,
        getRowId: (row) => row.id.toString(),
    });

    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '2.5rem' }}>
                <Spinner />
                <span>Loading products...</span>
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--wpds-color-fg-muted)' }}>
                No matching products found.
            </div>
        );
    }

    const selectedIds = Object.keys(rowSelection).map((id) => parseInt(id, 10));

    return (
        <div className="spreadsheet-container">
            <BulkActionToolbar
                selectedIds={selectedIds}
                onClearSelection={() => setRowSelection({})}
            />

            <table className="spreadsheet-table">
                <thead>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                                <th key={header.id} style={{ width: header.getSize() }}>
                                    {header.isPlaceholder
                                        ? null
                                        : flexRender(
                                              header.column.columnDef.header,
                                              header.getContext()
                                          )}
                                </th>
                            ))}
                        </tr>
                    ))}
                </thead>
                <tbody>
                    {table.getRowModel().rows.map((row) => {
                        const product = row.original;
                        const isExpanded = product.type === 'variable' && Boolean(expandedProductIds[product.id]);
                        return (
                            <React.Fragment key={row.id}>
                                <tr>
                                    {row.getVisibleCells().map((cell) => (
                                        <td key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </td>
                                    ))}
                                </tr>
                                {isExpanded && (
                                    <VariationRows
                                        product={product}
                                        colSpan={columns.length}
                                        onManage={() => setManagingVariationsProduct(product)}
                                    />
                                )}
                            </React.Fragment>
                        );
                    })}
                </tbody>
            </table>

            {editingMetaProduct && (
                <MetaEditor
                    key={editingMetaProduct.id}
                    productId={editingMetaProduct.id}
                    initialMeta={editingMetaProduct.meta_data}
                    isOpen={true}
                    onClose={() => setEditingMetaProduct(null)}
                />
            )}

            {editingDescProduct && (
                <DescriptionEditor
                    key={editingDescProduct.id}
                    productId={editingDescProduct.id}
                    initialDescription={editingDescProduct.description}
                    initialShortDescription={editingDescProduct.short_description}
                    isOpen={true}
                    onClose={() => setEditingDescProduct(null)}
                />
            )}

            {managingVariationsProduct && (
                <VariationsModal
                    key={managingVariationsProduct.id}
                    product={managingVariationsProduct}
                    isOpen={true}
                    onClose={() => setManagingVariationsProduct(null)}
                />
            )}

            {editImages.isOpen && (
                <ImageManagerModal
                    productId={editImages.productId}
                    currentImages={editImages.currentImages}
                    isOpen={editImages.isOpen}
                    onClose={() => setEditImages({ ...editImages, isOpen: false })}
                />
            )}
        </div>
    );
};
