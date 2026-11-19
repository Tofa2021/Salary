import api from './client';
import { Base } from '../types/common';
import { Money } from '../types/moneys';
import { Percentage } from '../types/percentage';
import { DateRange } from '../types/date-range';

export type DeductionType = 'ALIMONY' | 'LOAN';

export interface DeductionResultDto {
    id: number;
    employeeId: number;
    type: DeductionType;
    description: string;
    percentage: Percentage | null;
    fixedAmount: Money | null;
    base: Base;
    validPeriod: DateRange;
}

export interface CreateDeductionCommand {
    employeeId: number;
    type: DeductionType;
    description: string;
    percentage?: Percentage | null;
    fixedAmount?: Money | null;
    base: Base;
    validPeriod: DateRange;
}

export interface ChangeDeductionValueCommand {
    percentage?: Percentage | null;
    fixedAmount?: Money | null;
    base?: Base;
    description?: string;
}

export interface ChangeDeductionPeriodCommand {
    validPeriod: DateRange;
}

const BASE = '/deductions';

export const deductionsApi = {
    create: (body: CreateDeductionCommand) =>
        api.post<DeductionResultDto>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<DeductionResultDto>(`${BASE}/${id}`).then((r) => r.data),

    listForEmployee: (employeeId: number, date: string) =>
        api.get<DeductionResultDto[]>(BASE, { params: { employeeId, date } }).then((r) => r.data),

    changeValue: (id: number, body: ChangeDeductionValueCommand) =>
        api.patch<DeductionResultDto>(`${BASE}/${id}/value`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeDeductionPeriodCommand) =>
        api.patch<DeductionResultDto>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
