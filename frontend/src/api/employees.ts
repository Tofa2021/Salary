import api from './client';
import { PageQuery, PageResult } from '../types/common';

export type Gender = 'MALE' | 'FEMALE';

export interface EmployeeResult {
    id: number;
    personnelNumber: string;
    surname: string;
    name: string;
    middleName: string;
    gender: Gender;
    birthDate: string;
    hireDate: string;
    dismissalDate: string;
    employmentType: string;
    disabled: boolean;
    childrenCount: number;
}

export interface CreateEmployeeCommand {
    personnelNumber: string;
    surname: string;
    name: string;
    middleName: string;
    gender: Gender;
    birthDate: string;
    hireDate: string;
    disabled: boolean;
    childrenCount: number;
}

export type UpdateEmployeeCommand = Partial<CreateEmployeeCommand>;

export interface DismissCommand {
    dismissalDate: string;
}

export interface RehireRequest {
    newHireDate: string;
}

const BASE = '/employees';

export const employeesApi = {
    create: (body: CreateEmployeeCommand) =>
        api.post<EmployeeResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<EmployeeResult>(`${BASE}/${id}`).then((r) => r.data),

    getByPersonnelNumber: (number: string) =>
        api.get<EmployeeResult>(`${BASE}/by-personnel-number/${number}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<EmployeeResult>>(BASE, { params }).then((r) => r.data),

    update: (id: number, body: UpdateEmployeeCommand) =>
        api.patch<EmployeeResult>(`${BASE}/${id}`, body).then((r) => r.data),

    dismiss: (id: number, body: DismissCommand) =>
        api.post<EmployeeResult>(`${BASE}/${id}/dismiss`, body).then((r) => r.data),

    rehire: (id: number, body: RehireRequest) =>
        api.post<EmployeeResult>(`${BASE}/${id}/rehire`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
