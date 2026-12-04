import { invoke, isTauri } from '@tauri-apps/api/core';

const ACCESS_KEY = 'salary_access_token';
const REFRESH_KEY = 'salary_refresh_token';
const MODE_KEY = 'salary_token_storage_mode';

type StorageMode = 'local' | 'session';

function getMode(): StorageMode {
    return localStorage.getItem(MODE_KEY) === 'session' ? 'session' : 'local';
}

function activeStorage(): Storage {
    return getMode() === 'session' ? sessionStorage : localStorage;
}

function otherStorage(storage: Storage): Storage {
    return storage === sessionStorage ? localStorage : sessionStorage;
}

export const tokenStorage = {
    setRememberMe(remember: boolean): void {
        localStorage.setItem(MODE_KEY, remember ? 'local' : 'session');
    },
    async getAccess(): Promise<string | null> {
        if (isTauri()) {
            return invoke<string | null>('get_access_token');
        }
        return activeStorage().getItem(ACCESS_KEY);
    },
    async setAccess(token: string): Promise<void> {
        if (isTauri()) {
            await invoke('save_access_token', { token });
            return;
        }
        const storage = activeStorage();
        storage.setItem(ACCESS_KEY, token);
        otherStorage(storage).removeItem(ACCESS_KEY);
    },

    async getRefresh(): Promise<string | null> {
        if (isTauri()) {
            return invoke<string | null>('get_refresh_token');
        }
        return activeStorage().getItem(REFRESH_KEY);
    },
    async setRefresh(token: string): Promise<void> {
        if (isTauri()) {
            await invoke('save_refresh_token', { token });
            return;
        }
        const storage = activeStorage();
        storage.setItem(REFRESH_KEY, token);
        otherStorage(storage).removeItem(REFRESH_KEY);
    },

    async clear(): Promise<void> {
        if (isTauri()) {
            await invoke('delete_tokens');
            return;
        }
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
        sessionStorage.removeItem(ACCESS_KEY);
        sessionStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(MODE_KEY);
    },
};
