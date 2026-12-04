import api from './client';
import { ContractType } from '../types/contracts';

export interface EmploymentContractResult {
    id: number;
    employeeId: number;
    departmentId: number;
    positionId: number;
    contractNumber: string;
    startDate: string;
    endDate: string | null;
    terminationDate: string;
    contractType: string;
    employmentType: string;
    paymentSystem: string;
    rateAmount: number;
    workHoursPerWeek: number;
    mainJob: boolean;
    active: boolean;
}

export interface CreateEmploymentContractCommand {
    employeeId: number;
    departmentId: number;
    positionId: number;
    contractNumber: string;
    startDate: string;
    endDate: string | null;
    contractType: ContractType;
    employmentType: string;
    paymentSystem: string;
    rateAmount: number;
    workHoursPerWeek: number;
    mainJob: boolean;
}

export interface UpdateEmploymentContractCommand {
    paymentSystem?: string;
    rateAmount?: number;
    workHoursPerWeek?: number;
    employmentType?: string;
}

export interface PromoteToMainJobRequest {
    effectiveDate: string;
}

export interface ExtendContractRequest {
    newEndDate: string;
}

export interface TerminateContractRequest {
    terminationDate: string;
}

export interface TransferRequest {
    newDepartmentId: number;
    newPositionId: number;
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

    transfer: (id: number, body: TransferRequest) =>
        api.post<EmploymentContractResult>(`${BASE}/${id}/transfer`, body).then((r) => r.data),

    extend: (id: number, body: ExtendContractRequest) =>
        api.post<EmploymentContractResult>(`${BASE}/${id}/extend`, body).then((r) => r.data),

    terminate: (id: number, body: TerminateContractRequest) =>
        api.post<EmploymentContractResult>(`${BASE}/${id}/terminate`, body).then((r) => r.data),

    promoteToMainJob: (id: number, body: PromoteToMainJobRequest) =>
        api
            .post<EmploymentContractResult>(`${BASE}/${id}/promote-to-main-job`, body)
            .then((r) => r.data),

    getExpiring: (days: number) =>
        api
            .get<EmploymentContractResult[]>(`${BASE}/expiring`, { params: { days } })
            .then((r) => r.data),

    getActiveMain: (employeeId: number, date: string) =>
        api
            .get<EmploymentContractResult>(BASE, { params: { employeeId, date } })
            .then((r) => r.data),

    update: (id: number, body: UpdateEmploymentContractCommand) =>
        api.patch<EmploymentContractResult>(`${BASE}/${id}`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
