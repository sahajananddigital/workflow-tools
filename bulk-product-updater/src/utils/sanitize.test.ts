import { describe, it, expect } from 'vitest';
import { sanitizeHtml, sanitizeText } from './sanitize';

describe('sanitize utilities', () => {
    it('strips dangerous script/iframe tags while preserving safe formatting tags', () => {
        const dirty = '<p>Hello <strong>World</strong></p><script>alert(1)</script><iframe src="https://evil.test"></iframe>';
        const clean = sanitizeHtml(dirty);

        expect(clean).toContain('<p>Hello <strong>World</strong></p>');
        expect(clean).not.toContain('<script>');
        expect(clean).not.toContain('<iframe');
    });

    it('trims and strips all HTML tags from plain text fields', () => {
        expect(sanitizeText('  <b>Blue T-Shirt</b>  ')).toBe('Blue T-Shirt');
        expect(sanitizeText('SKU-001<img src=x onerror=alert(1)>')).toBe('SKU-001');
    });
});
