export type ThemeChoice = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'theme';
const TAURI_STORE_FILE = 'settings.json';

export function isTauri(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

interface ThemeStore {
    get(): Promise<ThemeChoice | null>;
    set(choice: ThemeChoice): Promise<void>;
}

class LocalStorageThemeStore implements ThemeStore {
    async get(): Promise<ThemeChoice | null> {
        const v = localStorage.getItem(STORAGE_KEY);
        if (v === 'light' || v === 'dark' || v === 'system') return v;
        return null;
    }
    async set(choice: ThemeChoice): Promise<void> {
        localStorage.setItem(STORAGE_KEY, choice);
    }
}

class TauriThemeStore implements ThemeStore {
    private storePromise: Promise<import('@tauri-apps/plugin-store').Store> | null = null;

    private async store() {
        if (!this.storePromise) {
            const { load } = await import('@tauri-apps/plugin-store');
            this.storePromise = load(TAURI_STORE_FILE, { autoSave: true });
        }
        return this.storePromise;
    }

    async get(): Promise<ThemeChoice | null> {
        try {
            const s = await this.store();
            const v = await s.get<ThemeChoice>(STORAGE_KEY);
            if (v === 'light' || v === 'dark' || v === 'system') return v;
            return null;
        } catch {
            return null;
        }
    }

    async set(choice: ThemeChoice): Promise<void> {
        localStorage.setItem(STORAGE_KEY, choice);
        try {
            const s = await this.store();
            await s.set(STORAGE_KEY, choice);
            await s.save();
        } catch {
            // TODO fallback: тема применится, но не сохранится в app_data
        }
    }
}

const store: ThemeStore = isTauri() ? new TauriThemeStore() : new LocalStorageThemeStore();

export function getSystemTheme(): ResolvedTheme {
    if (typeof window === 'undefined' || !window.matchMedia) return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveTheme(choice: ThemeChoice): ResolvedTheme {
    return choice === 'system' ? getSystemTheme() : choice;
}

export function applyTheme(choice: ThemeChoice): ResolvedTheme {
    const resolved = resolveTheme(choice);
    document.documentElement.dataset.theme = resolved;
    return resolved;
}

export function getThemeChoiceSync(): ThemeChoice {
    if (typeof localStorage === 'undefined') return 'system';
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
    return 'system';
}

export async function getThemeChoice(): Promise<ThemeChoice> {
    const fromStore = await store.get();
    if (fromStore) {
        localStorage.setItem(STORAGE_KEY, fromStore);
        return fromStore;
    }
    return getThemeChoiceSync();
}

export async function setThemeChoice(choice: ThemeChoice): Promise<ResolvedTheme> {
    localStorage.setItem(STORAGE_KEY, choice);
    const resolved = applyTheme(choice);
    await store.set(choice);
    return resolved;
}

export function watchSystemTheme(cb: (theme: ResolvedTheme) => void): () => void {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => cb(e.matches ? 'dark' : 'light');
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
}
