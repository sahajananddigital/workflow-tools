import '@testing-library/jest-dom';

const createMemoryStorage = (): Storage => {
    let store: Record<string, string> = {};
    return {
        get length() {
            return Object.keys(store).length;
        },
        clear() {
            store = {};
        },
        getItem(key: string) {
            return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
        },
        key(index: number) {
            return Object.keys(store)[index] ?? null;
        },
        removeItem(key: string) {
            delete store[key];
        },
        setItem(key: string, value: string) {
            store[key] = String(value);
        },
    };
};

if (typeof window !== 'undefined') {
    const hasWorkingStorage =
        typeof window.localStorage !== 'undefined' && typeof window.localStorage.clear === 'function';

    if (!hasWorkingStorage) {
        const storage = createMemoryStorage();
        Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
        Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
    }

    if (!window.matchMedia) {
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: (query: string) => ({
                matches: false,
                media: query,
                onchange: null,
                addListener: () => {},
                removeListener: () => {},
                addEventListener: () => {},
                removeEventListener: () => {},
                dispatchEvent: () => false,
            }),
        });
    }

    if (!window.ResizeObserver) {
        window.ResizeObserver = class ResizeObserver {
            observe() {}
            unobserve() {}
            disconnect() {}
        };
    }

    if (!window.CSS) {
        Object.defineProperty(window, 'CSS', {
            writable: true,
            value: { supports: () => false },
        });
    } else if (!window.CSS.supports) {
        window.CSS.supports = () => false;
    }
}
