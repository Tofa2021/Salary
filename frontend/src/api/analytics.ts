import api from './client';

export interface KpiSummary {
    totalGross: number;
    totalNet: number;
    totalWithholdings: number;
    totalEmployerCost: number;
    headcount: number;
    averageNetSalary: number;
    grossChangePct: number | null;
    netChangePct: number | null;
}

export interface TrendPoint {
    year: number;
    month: number;
    gross: number;
    net: number;
    withholdings: number;
    employerCost: number;
    headcount: number;
}

export interface Breakdown {
    id: number | null;
    name: string;
    gross: number;
    net: number;
    withholdings: number;
    headcount: number;
    averageNetSalary: number;
}

export interface TopEmployee {
    employeeId: number;
    fullName: string;
    personnelNumber: string | null;
    departmentName: string | null;
    gross: number;
    net: number;
}

export interface AnalyticsOverview {
    kpi: KpiSummary;
    trend: TrendPoint[];
    byDepartment: Breakdown[];
    byPosition: Breakdown[];
    topEmployees: TopEmployee[];
}

export interface AnalyticsQuery {
    from: string;
    to: string;
    departmentId?: number | null;
    positionId?: number | null;
}

export async function getAnalyticsOverview(params: AnalyticsQuery): Promise<AnalyticsOverview> {
    const { data } = await api.get<AnalyticsOverview>('/analytics/overview', { params });
    return data;
}
