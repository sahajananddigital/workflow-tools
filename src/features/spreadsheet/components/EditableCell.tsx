import React, { useState } from 'react';
import { useUpdateProduct } from '../../../hooks/useUpdateProduct';
import '../Spreadsheet.css';
import { sanitizeText } from '../../../utils/sanitize';

interface EditableCellProps {
    id: number;
    value: string | number | null | undefined;
    field: string;
    type?: 'text' | 'number';
    onCommit?: (value: string | number) => void;
    disabled?: boolean;
    placeholder?: string;
}

export const EditableCell: React.FC<EditableCellProps> = ({
    id,
    value: initialValue,
    field,
    type = 'text',
    onCommit,
    disabled = false,
    placeholder,
}) => {
    const [prevInitial, setPrevInitial] = useState(initialValue);
    const [value, setValue] = useState(initialValue ?? '');
    const updateProduct = useUpdateProduct();

    if (initialValue !== prevInitial) {
        setPrevInitial(initialValue);
        setValue(initialValue ?? '');
    }

    const onBlur = () => {
        const normalizedInitial = initialValue ?? '';
        if (value !== normalizedInitial) {
            let cleanValue: string | number = value;
            if (typeof value === 'string' && field !== 'description' && field !== 'short_description') {
                cleanValue = sanitizeText(value);
            }
            if (type === 'number' && typeof cleanValue === 'string') {
                cleanValue = cleanValue === '' ? 0 : Number(cleanValue);
            }

            if (onCommit) {
                onCommit(cleanValue);
            } else {
                updateProduct.mutate({ id, [field]: cleanValue });
            }
        }
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            (e.target as HTMLInputElement).blur();
        }
    };

    return (
        <input
            className="cell-input"
            type={type}
            value={value ?? ''}
            placeholder={placeholder}
            disabled={disabled}
            onChange={(e) => setValue(e.target.value)}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
        />
    );
};
