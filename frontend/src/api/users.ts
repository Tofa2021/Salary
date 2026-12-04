import api from './client';
import { PageQuery } from '../types/common';
import {
    ChangePasswordCommand,
    CreateUserCommand,
    UpdateRoleCommand,
    UserResult,
} from '../types/user';

const BASE = '/users';

export async function createUser(body: CreateUserCommand): Promise<UserResult> {
    const { data } = await api.post<UserResult>(BASE, body);
    return data;
}

export async function getUser(id: number): Promise<UserResult> {
    const { data } = await api.get<UserResult>(`${BASE}/${id}`);
    return data;
}

export async function listUsers(params?: PageQuery): Promise<UserResult[]> {
    const { data } = await api.get<UserResult[]>(BASE, { params });
    return data;
}

export async function updateUserRole(id: number, body: UpdateRoleCommand): Promise<UserResult> {
    const { data } = await api.patch<UserResult>(`${BASE}/${id}/role`, body);
    return data;
}

export async function changeUserPassword(id: number, body: ChangePasswordCommand): Promise<void> {
    await api.patch(`${BASE}/${id}/password`, body);
}

export async function deleteUser(id: number): Promise<void> {
    await api.delete(`${BASE}/${id}`);
}
