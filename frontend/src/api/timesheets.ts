import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { HoursSummary } from '../types/hours-summary';

export type TimeSheetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
export type TimeSheetEntryType =
    | 'REGULAR'
    | 'OVERTIME'
    | 'NIGHT'
    | 'HOLIDAY'
    | 'VACATION'
    | 'SICK'
    | 'DAY_OFF';

export interface TimeSheetEntry {
    id: number;
    date: string;
    hours: number;
    type: TimeSheetEntryType;
}

export interface TimeSheetResult {
    id: number;
    employeeId: number;
    periodStart: string;
    periodEnd: string;
    status: TimeSheetStatus;
    entries: TimeSheetEntry[];
    totalHours: number;
    hoursByType: HoursSummary;
    approvedAt: string | null;
    approvedBy: number | null;
}

export interface TimeSheetSummaryResult {
    employeeId: number;
    periodStart: string;
    periodEnd: string;
    totalHours: number;
    hoursByType: HoursSummary;
}

export interface CreateTimeSheetCommand {
    periodStart: string;
    periodEnd: string;
    employeeId: number;
}

export interface TimeSheetEntryCommand {
    date: string;
    hours: number;
    type: TimeSheetEntryType;
}

const BASE = '/timesheets';

export const timesheetsApi = {
    create: (body: CreateTimeSheetCommand) =>
        api.post<TimeSheetResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<TimeSheetResult>(`${BASE}/${id}`).then((r) => r.data),

    listByEmployee: (employeeId: number, params?: PageQuery) =>
        api
            .get<PageResult<TimeSheetResult>>(`${BASE}/by-employee/${employeeId}`, { params })
            .then((r) => r.data),

    listByPeriod: (start: string, end: string, params?: PageQuery) =>
        api
            .get<
                PageResult<TimeSheetResult>
            >(`${BASE}/by-period`, { params: { start, end, ...params } })
            .then((r) => r.data),

    summaries: (start: string, end: string) =>
        api
            .get<TimeSheetSummaryResult[]>(`${BASE}/hours-summaries`, { params: { start, end } })
            .then((r) => r.data),

    approve: (id: number) => api.post<TimeSheetResult>(`${BASE}/${id}/approve`).then((r) => r.data),

    reject: (id: number) => api.post<TimeSheetResult>(`${BASE}/${id}/reject`).then((r) => r.data),

    submit: (id: number) => api.post<TimeSheetResult>(`${BASE}/${id}/submit`).then((r) => r.data),

    addEntry: (id: number, body: TimeSheetEntryCommand) =>
        api.post<TimeSheetResult>(`${BASE}/${id}/entries`, body).then((r) => r.data),

    removeEntry: (id: number, entryId: number) =>
        api.delete<TimeSheetResult>(`${BASE}/${id}/entries/${entryId}`).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
