import { Role } from './common';

export interface LoginRequest {
    username: string;
    password: string;
}
export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    username: string;
    role: Role;
}
export interface RefreshRequest {
    refreshToken: string;
}

export interface CurrentUser {
    id: number;
    username: string;
    role: Role;
}
