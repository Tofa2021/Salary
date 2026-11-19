import api from './client';
import { RateType } from '../types/common';
import { Money } from '../types/moneys';
import { Percentage } from '../types/percentage';

export interface EmploymentContractResult {
    id: number;
    employeeId: number;
    contractNumber: string;
    startDate: string;
    endDate: string | null;
    contractType: string;
    baseSalary: Money;
    hourlyRate: Money;
    bonusPercent: Percentage;
    workHoursPerWeek: number;
    mainJob: boolean;
    status?: string;
}

export interface CreateEmploymentContractCommand {
    employeeId: number;
    contractNumber: string;
    startDate: string;
    endDate: string;
    contractType: RateType;
    baseSalary: Money;
    hourlyRate: Money;
    bonusPercent: Percentage;
    workHoursPerWeek: number;
    mainJob: boolean;
}

export interface UpdateEmploymentContractCommand {
    baseSalary?: Money;
    hourlyRate?: Money;
    bonusPercent?: Percentage;
    workHoursPerWeek?: number;
}

export interface ExtendContractRequest {
    newEndDate: string;
}

export interface TerminateContractRequest {
    terminationDate: string;
}

export interface GetExpiringContractRequest {
    days: number;
}

const BASE = '/employee-contracts';

export const contractsApi = {
    create: (body: CreateEmploymentContractCommand) =>
        api.post<EmploymentContractResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<EmploymentContractResult>(`${BASE}/${id}`).then((r) => r.data),

    listByEmployee: (employeeId: number) =>
        api
            .get<EmploymentContractResult[]>(`${BASE}/by-employee/${employeeId}`)
            .then((r) => r.data),

    extend: (id: number, body: ExtendContractRequest) =>
        api.post<EmploymentContractResult>(`${BASE}/${id}/extend`, body).then((r) => r.data),

    terminate: (id: number, body: TerminateContractRequest) =>
        api.post<EmploymentContractResult>(`${BASE}/${id}/terminate`, body).then((r) => r.data),

    getExpiring: (days: number) =>
        api.get<EmploymentContractResult[]>(`${BASE}/expiring?days=${days}`).then((r) => r.data),

    getActiveMain: (employeeId: number, date: string) =>
        api
            .get<EmploymentContractResult>(BASE, { params: { employeeId, date } })
            .then((r) => r.data),

    update: (id: number, body: UpdateEmploymentContractCommand) =>
        api.patch<EmploymentContractResult>(`${BASE}/${id}`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
