import { describe, it, expect } from 'vitest';
import { formatHtml, maskApiKey } from './formatting';

describe('formatHtml', () => {
    it('returns empty string for empty input', () => {
        expect(formatHtml('')).toBe('');
    });

    it('adds readable line breaks around block-level HTML tags', () => {
        const input = '<p>First line</p><ul><li>One</li><li>Two</li></ul>';
        const output = formatHtml(input);

        expect(output).toContain('<p>First line</p>');
        expect(output).toContain('<ul>\n<li>One</li>\n<li>Two</li>\n</ul>');
    });
});

describe('maskApiKey', () => {
    it('masks long API keys while keeping prefix and suffix visible', () => {
        expect(maskApiKey('ck_fe3e27260494caf1113d17a147cbee179ba368a5')).toBe('ck_fe3e••••68a5');
        expect(maskApiKey('shortkey')).toBe('shortkey');
    });
});
