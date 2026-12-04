import api from './client';

export interface WorkNormResult {
    year: number;
    month: number;
    normHours: number;
}

export interface UpsertWorkNormCommand {
    year: number;
    month: number;
    normHours: number;
}

const BASE = '/work-norms';

export const workNormsApi = {
    listByYear: (year: number) => api.get<WorkNormResult[]>(`${BASE}/${year}`).then((r) => r.data),

    upsertYear: (year: number, body: UpsertWorkNormCommand[]) =>
        api.put<WorkNormResult[]>(`${BASE}/${year}`, body).then((r) => r.data),

    upsert: (year: number, month: number, body: UpsertWorkNormCommand) =>
        api.put<WorkNormResult>(`${BASE}/${year}/${month}`, body).then((r) => r.data),

    get: (year: number, month: number) =>
        api.get<WorkNormResult>(`${BASE}/${year}/${month}`).then((r) => r.data),

    remove: (year: number, month: number) =>
        api.delete(`${BASE}/${year}/${month}`).then(() => undefined),
};
