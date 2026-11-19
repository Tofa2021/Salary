import api from './client';
import { PageQuery, PageResult } from '../types/common';

export interface DepartmentResult {
    id: number;
    name: string;
    code: string;
    parentId: number | null;
}

export interface CreateDepartmentCommand {
    name: string;
    code: string;
    parentId?: number | null;
}

export interface UpdateDepartmentCommand {
    name: string;
    code: string;
    parentId?: number | null;
}

const BASE = '/departments';

export async function createDepartment(body: CreateDepartmentCommand): Promise<DepartmentResult> {
    const { data } = await api.post<DepartmentResult>(BASE, body);
    return data;
}

export async function getDepartment(id: number): Promise<DepartmentResult> {
    const { data } = await api.get<DepartmentResult>(`${BASE}/${id}`);
    return data;
}

export async function listDepartments(params?: PageQuery): Promise<PageResult<DepartmentResult>> {
    const { data } = await api.get<PageResult<DepartmentResult>>(BASE, { params });
    return data;
}

export async function updateDepartment(
    id: number,
    body: UpdateDepartmentCommand
): Promise<DepartmentResult> {
    const { data } = await api.patch<DepartmentResult>(`${BASE}/${id}`, body);
    return data;
}

export async function deleteDepartment(id: number): Promise<void> {
    await api.delete(`${BASE}/${id}`);
}
