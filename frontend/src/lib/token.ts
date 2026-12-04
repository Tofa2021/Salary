import { invoke, isTauri } from '@tauri-apps/api/core';

const ACCESS_KEY = 'salary_access_token';
const REFRESH_KEY = 'salary_refresh_token';

export const tokenStorage = {
    async getAccess(): Promise<string | null> {
        if (isTauri()) {
            return invoke<string | null>('get_access_token');
        }
        return localStorage.getItem(ACCESS_KEY);
    },
    async setAccess(token: string): Promise<void> {
        if (isTauri()) {
            await invoke('save_access_token', { token });
            return;
        }
        localStorage.setItem(ACCESS_KEY, token);
    },

    async getRefresh(): Promise<string | null> {
        if (isTauri()) {
            return invoke<string | null>('get_refresh_token');
        }
        return localStorage.getItem(REFRESH_KEY);
    },
    async setRefresh(token: string): Promise<void> {
        if (isTauri()) {
            await invoke('save_refresh_token', { token });
            return;
        }
        localStorage.setItem(REFRESH_KEY, token);
    },

    async clear(): Promise<void> {
        if (isTauri()) {
            await invoke('delete_tokens');
            return;
        }
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
    },
};
