import { Role } from '../types/common';

export interface RoutePermission {
    view: Role[];
    edit: Role[];
}

export const PERMISSIONS: Record<string, RoutePermission> = {
    '/': {
        view: ['ADMIN', 'HR', 'ACCOUNTANT', 'ANALYST', 'TIMEKEEPER', 'VIEWER'],
        edit: ['ANALYST', 'ACCOUNTANT', 'ADMIN'],
    },
    '/analytics': {
        view: ['ANALYST', 'ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ANALYST', 'ACCOUNTANT'],
    },
    '/users': {
        view: ['ADMIN'],
        edit: ['ADMIN'],
    },
    '/employees': {
        view: ['HR', 'ADMIN', 'VIEWER'],
        edit: ['HR', 'ADMIN'],
    },
    '/departments': {
        view: ['HR', 'ADMIN', 'VIEWER'],
        edit: ['HR', 'ADMIN'],
    },
    '/positions': {
        view: ['HR', 'ADMIN', 'VIEWER'],
        edit: ['HR', 'ADMIN'],
    },
    '/contracts': {
        view: ['HR', 'ADMIN', 'VIEWER'],
        edit: ['HR', 'ADMIN'],
    },
    '/timesheets': {
        view: ['TIMEKEEPER', 'HR', 'ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['TIMEKEEPER', 'ADMIN'],
    },
    '/payrolls': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/payrolls/bonus-rules': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/payrolls/deductions': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/payrolls/tariff-rates': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/payrolls/employer-contributions': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/payrolls/work-norms': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/payrolls/statutory-rates': {
        view: ['ACCOUNTANT', 'ADMIN', 'VIEWER'],
        edit: ['ACCOUNTANT', 'ADMIN'],
    },
    '/settings': {
        view: ['ADMIN', 'HR', 'ACCOUNTANT', 'ANALYST', 'TIMEKEEPER', 'VIEWER'],
        edit: ['ADMIN', 'HR', 'ACCOUNTANT', 'ANALYST', 'TIMEKEEPER', 'VIEWER'],
    },
};
