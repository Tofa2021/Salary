import api from './client';
import { PageQuery, PageResult } from '../types/common';

export type Gender = 'MALE' | 'FEMALE';

export interface EmployeeResult {
    id: number;
    personnelNumber: string;
    surname: string;
    name: string;
    middleName: string;
    passportSeries: string;
    passportNumber: string;
    identificationNumber: string;
    email: string;
    phone: string;
    gender: Gender;
    birthDate: string;
    hireDate: string;
    dismissalDate: string;
    departmentId: number | null;
    positionId: number | null;
    employmentType: string;
    disable: boolean;
    childrenCount: number;
    [key: string]: unknown;
}

export interface CreateEmployeeCommand {
    personnelNumber: string;
    surname: string;
    name: string;
    middleName: string;
    passportSeries: string;
    passportNumber: string;
    identificationNumber: string;
    email: string;
    phone: string;
    gender: Gender;
    birthDate: string;
    hireDate: string;
    departmentId: number;
    positionId: number;
    employmentType: string;
    disable: boolean;
    childrenCount: number;
}

export type UpdateEmployeeCommand = Partial<CreateEmployeeCommand>;

export interface DismissCommand {
    dismissalDate: string;
}

export interface RehireRequest {
    newHireDate: string;
}

export interface TransferRequest {
    newDepartmentId: number;
}

export interface AddToDepartmentRequest {
    departmentId: number;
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
    listByDepartment: (departmentId: number, params?: PageQuery) =>
        api
            .get<PageResult<EmployeeResult>>(`${BASE}/by-department/${departmentId}`, { params })
            .then((r) => r.data),
    update: (id: number, body: UpdateEmployeeCommand) =>
        api.patch<EmployeeResult>(`${BASE}/${id}`, body).then((r) => r.data),
    dismiss: (id: number, body: DismissCommand) =>
        api.post<EmployeeResult>(`${BASE}/${id}/dismiss`, body).then((r) => r.data),
    rehire: (id: number, body: RehireRequest) =>
        api.post<EmployeeResult>(`${BASE}/${id}/rehire`, body).then((r) => r.data),
    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
    transfer: (id: number, body: TransferRequest) =>
        api.post(`${BASE}/${id}/transfer`, body).then(() => undefined),
    removeFromDepartment: (id: number) =>
        api.delete(`${BASE}/${id}/department`).then(() => undefined),
    addToDepartment: (id: number, body: AddToDepartmentRequest) =>
        api.post(`${BASE}/${id}/department`, body).then(() => undefined),
};
