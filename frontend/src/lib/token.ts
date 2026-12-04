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

let tauriSessionMode = false;
let tauriMemAccess: string | null = null;
let tauriMemRefresh: string | null = null;

export const tokenStorage = {
    async setRememberMe(remember: boolean): Promise<void> {
        localStorage.setItem(MODE_KEY, remember ? 'local' : 'session');
        if (!isTauri()) {
            return;
        }
        tauriSessionMode = !remember;
        tauriMemAccess = null;
        tauriMemRefresh = null;
        if (!remember) {
            await invoke('delete_tokens');
        }
    },
    async getAccess(): Promise<string | null> {
        if (isTauri()) {
            return tauriSessionMode ? tauriMemAccess : invoke<string | null>('get_access_token');
        }
        return activeStorage().getItem(ACCESS_KEY);
    },
    async setAccess(token: string): Promise<void> {
        if (isTauri()) {
            if (tauriSessionMode) {
                tauriMemAccess = token;
                return;
            }
            await invoke('save_access_token', { token });
            return;
        }
        const storage = activeStorage();
        storage.setItem(ACCESS_KEY, token);
        otherStorage(storage).removeItem(ACCESS_KEY);
    },

    async getRefresh(): Promise<string | null> {
        if (isTauri()) {
            return tauriSessionMode ? tauriMemRefresh : invoke<string | null>('get_refresh_token');
        }
        return activeStorage().getItem(REFRESH_KEY);
    },
    async setRefresh(token: string): Promise<void> {
        if (isTauri()) {
            if (tauriSessionMode) {
                tauriMemRefresh = token;
                return;
            }
            await invoke('save_refresh_token', { token });
            return;
        }
        const storage = activeStorage();
        storage.setItem(REFRESH_KEY, token);
        otherStorage(storage).removeItem(REFRESH_KEY);
    },

    async clear(): Promise<void> {
        tauriMemAccess = null;
        tauriMemRefresh = null;
        tauriSessionMode = false;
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
