import React, { useState } from 'react';
import { Button, TextareaControl } from '@wordpress/components';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Code, Eye } from 'lucide-react';
import { formatHtml } from '../utils/formatting';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    label: string;
    height?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, label, height = '200px' }) => {
    const [isCodeView, setIsCodeView] = useState(false);
    const [codeContent, setCodeContent] = useState('');

    const modules = {
        toolbar: [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{ list: 'ordered' }, { list: 'bullet' }, { indent: '-1' }, { indent: '+1' }],
            ['link', 'image'],
            ['clean'],
        ],
    };

    const formats = [
        'header',
        'bold',
        'italic',
        'underline',
        'strike',
        'blockquote',
        'list',
        'indent',
        'link',
        'image',
    ];

    const toggleCodeView = () => {
        if (!isCodeView) {
            setCodeContent(formatHtml(value));
        } else {
            onChange(codeContent);
        }
        setIsCodeView(!isCodeView);
    };

    const handleCodeChange = (newVal: string) => {
        setCodeContent(newVal);
        onChange(newVal);
    };

    return (
        <div className="rich-text-editor-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--wpds-color-fg-primary)' }}>{label}</span>
                <Button variant="tertiary" size="compact" onClick={toggleCodeView}>
                    {isCodeView ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <Eye size={14} /> Visual Editor
                        </span>
                    ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <Code size={14} /> Edit HTML
                        </span>
                    )}
                </Button>
            </div>

            {isCodeView ? (
                <TextareaControl
                    aria-label={`${label} HTML`}
                    value={codeContent}
                    onChange={handleCodeChange}
                    rows={8}
                    style={{ fontFamily: 'monospace' }}
                    __nextHasNoMarginBottom
                />
            ) : (
                <ReactQuill
                    theme="snow"
                    value={value}
                    onChange={(content) => {
                        const cleanContent = content.replace(/&nbsp;/g, ' ');
                        onChange(cleanContent);
                    }}
                    modules={modules}
                    formats={formats}
                    style={{ height, marginBottom: '40px' }}
                />
            )}
        </div>
    );
};
