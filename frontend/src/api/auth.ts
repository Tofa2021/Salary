import axios from 'axios';
import { tokenStorage } from '../lib/token';
import { AuthResponse, CurrentUser, LoginRequest } from '../types/auth';
import api from './client';

export interface LoginWithRemember extends LoginRequest {
    remember?: boolean;
}

export async function login(request: LoginWithRemember): Promise<AuthResponse> {
    const { remember = true, ...credentials } = request;
    const { data } = await api.post<AuthResponse>('/auth/login', credentials);
    await tokenStorage.setRememberMe(remember);
    await tokenStorage.setAccess(data.accessToken);
    await tokenStorage.setRefresh(data.refreshToken);
    return data;
}

export async function refresh(): Promise<AuthResponse> {
    const refreshToken = await tokenStorage.getRefresh();
    const { data } = await axios.post<AuthResponse>(
        'http://localhost:8080/api/v1/auth/refresh',
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
    );
    await tokenStorage.setAccess(data.accessToken);
    await tokenStorage.setRefresh(data.refreshToken);
    return data;
}

export async function logout(): Promise<void> {
    const refreshToken = await tokenStorage.getRefresh();
    try {
        await api.post('/auth/logout', { refreshToken });
    } finally {
        await tokenStorage.clear();
    }
}

export async function me() {
    const { data } = await api.get<CurrentUser>('/auth/me');
    return data;
}
