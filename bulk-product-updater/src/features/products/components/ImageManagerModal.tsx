import React, { useState } from 'react';
import { Button, Spinner, TabPanel, TextControl } from '@wordpress/components';
import { Check, Upload } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { Modal } from '../../../components/Modal';
import { useMedia, useUploadMedia } from '../../../hooks/useMedia';
import { useUpdateProduct } from '../../../hooks/useUpdateProduct';
import type { MediaItem } from '../../../types/media';
import type { Product } from '../../../types/product';
import './ImageManagerModal.css';

interface ImageManagerModalProps {
    productId: number;
    currentImages: { id: number; src: string }[];
    isOpen: boolean;
    onClose: () => void;
}

export const ImageManagerModal: React.FC<ImageManagerModalProps> = ({ productId, currentImages, isOpen, onClose }) => {
    const [selectedImages, setSelectedImages] = useState<number[]>(currentImages.map((img) => img.id));
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');

    const { data: mediaData, isLoading } = useMedia(page, search);
    const uploadMutation = useUploadMedia();
    const updateProduct = useUpdateProduct();

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: {
            'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'],
        },
        multiple: true,
        onDrop: (acceptedFiles) => {
            acceptedFiles.forEach((file) => {
                uploadMutation.mutate(file, {
                    onSuccess: (data: MediaItem) => {
                        setSelectedImages((prev) => [...prev, data.id]);
                    },
                });
            });
        },
    });

    const toggleSelection = (id: number) => {
        if (selectedImages.includes(id)) {
            setSelectedImages(selectedImages.filter((imgId) => imgId !== id));
        } else {
            setSelectedImages([...selectedImages, id]);
        }
    };

    const handleSave = () => {
        const imagesPayload = selectedImages.map((id) => ({ id })) as unknown as Product['images'];
        updateProduct.mutate(
            { id: productId, images: imagesPayload },
            {
                onSuccess: () => {
                    onClose();
                },
            }
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Manage Product Images">
            <div className="image-manager-modal">
                <TabPanel
                    tabs={[
                        { name: 'library', title: 'Media Library' },
                        { name: 'upload', title: 'Upload Files' },
                    ]}
                >
                    {(tab) => (
                        <div className="image-manager-content" style={{ paddingTop: '1rem' }}>
                            {tab.name === 'upload' ? (
                                <div {...getRootProps()} className={`upload-area ${isDragActive ? 'dragging' : ''}`}>
                                    <input {...getInputProps()} />
                                    <Upload size={40} />
                                    {isDragActive ? (
                                        <p>Drop the files here...</p>
                                    ) : (
                                        <p>Drag &apos;n&apos; drop image files here, or click to select files</p>
                                    )}
                                    {uploadMutation.isPending && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                                            <Spinner />
                                            <span>Uploading...</span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    <div style={{ marginBottom: '1rem' }}>
                                        <TextControl
                                            aria-label="Search media"
                                            placeholder="Search media..."
                                            value={search}
                                            onChange={setSearch}
                                            __next40pxDefaultSize
                                            __nextHasNoMarginBottom
                                        />
                                    </div>

                                    {isLoading ? (
                                        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                                            <Spinner />
                                        </div>
                                    ) : (
                                        <div className="media-grid">
                                            {mediaData?.data.map((item: MediaItem) => (
                                                <div
                                                    key={item.id}
                                                    className={`media-item ${selectedImages.includes(item.id) ? 'selected' : ''}`}
                                                    onClick={() => toggleSelection(item.id)}
                                                >
                                                    <img
                                                        src={item.media_details?.sizes?.thumbnail?.source_url || item.source_url}
                                                        alt={item.alt_text}
                                                    />
                                                    {selectedImages.includes(item.id) && (
                                                        <div className="media-check">
                                                            <Check size={12} />
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            paddingTop: '1rem',
                                            marginTop: '1rem',
                                            borderTop: '1px solid var(--wpds-color-border-subtle)',
                                        }}
                                    >
                                        <Button
                                            variant="secondary"
                                            size="compact"
                                            disabled={page === 1}
                                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        >
                                            Previous
                                        </Button>
                                        <span>
                                            Page {page} of {mediaData?.totalPages || 1}
                                        </span>
                                        <Button
                                            variant="secondary"
                                            size="compact"
                                            disabled={page >= (mediaData?.totalPages || 1)}
                                            onClick={() => setPage((p) => p + 1)}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </TabPanel>

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        marginTop: '1rem',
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
                        {updateProduct.isPending ? 'Saving...' : `Set Product Images (${selectedImages.length})`}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
