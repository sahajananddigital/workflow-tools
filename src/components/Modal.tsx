import React from 'react';
import { Modal as WPModal } from '@wordpress/components';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    size?: 'small' | 'medium' | 'large';
    children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, size = 'medium', children }) => {
    if (!isOpen) return null;

    return (
        <WPModal title={title} onRequestClose={onClose} size={size}>
            {children}
        </WPModal>
    );
};
