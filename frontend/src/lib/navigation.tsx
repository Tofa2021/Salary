import { ReactNode } from 'react';
import { canRoleView } from '../hooks/usePermission';
import { Role } from '../types/common';

export interface NavItem {
    to: string;
    label: string;
    icon: ReactNode;
    end?: boolean;
    adminOnly?: boolean;
    children?: NavItem[];
}

const icon = (path: ReactNode) => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        {path}
    </svg>
);

const noIcon = icon(<></>);

export const NAV_ITEMS: NavItem[] = [
    {
        to: '/employees',
        label: 'Сотрудники',
        icon: icon(
            <>
                <circle cx="9" cy="8" r="3" />
                <path d="M3 21v-2a6 6 0 0 1 12 0v2" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                <path d="M21 21v-2a4 4 0 0 0-3-3.85" />
            </>
        ),
    },
    {
        to: '/departments',
        label: 'Подразделения',
        icon: icon(
            <>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
            </>
        ),
    },
    {
        to: '/positions',
        label: 'Должности',
        icon: icon(
            <>
                <rect x="3" y="7" width="18" height="13" rx="2" />
                <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
            </>
        ),
    },
    {
        to: '/contracts',
        label: 'Договоры',
        icon: icon(
            <>
                <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <path d="M14 3v6h6" />
            </>
        ),
    },
    {
        to: '/timesheets',
        label: 'Табели',
        icon: icon(
            <>
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
            </>
        ),
    },
    {
        to: '/payrolls',
        label: 'Расчёт зарплаты',
        icon: icon(
            <>
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <circle cx="12" cy="12" r="2" />
                <path d="M6 12h.01M18 12h.01" />
            </>
        ),
        children: [
            {
                to: '/payrolls',
                label: 'Расчёты',
                end: true,
                icon: noIcon,
            },
            {
                to: '/payrolls/bonus-rules',
                label: 'Бонусные правила',
                icon: noIcon,
            },
            {
                to: '/payrolls/deductions',
                label: 'Удержания',
                icon: noIcon,
            },
            {
                to: '/payrolls/employer-contributions',
                label: 'Взносы работодателя',
                icon: noIcon,
            },
            {
                to: '/payrolls/work-norms',
                label: 'Нормы времени',
                icon: noIcon,
            },
            {
                to: '/payrolls/statutory-rates',
                label: 'Законодательные ставки',
                icon: noIcon,
            },
        ],
    },
    {
        to: '/analytics',
        label: 'Аналитика',
        icon: icon(
            <>
                <path d="M3 3v18h18" />
                <path d="M7 15l4-5 3 3 5-7" />
            </>
        ),
    },
    {
        to: '/users',
        label: 'Пользователи',
        icon: icon(
            <>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-1a7 7 0 0 1 14 0v1" />
            </>
        ),
    },
];

export function navItemsForRole(role: string | null | undefined): NavItem[] {
    const r = (role ?? null) as Role | null;
    return NAV_ITEMS.filter((i) => canRoleView(r, i.to)).map((i) =>
        i.children ? { ...i, children: i.children.filter((c) => canRoleView(r, c.to)) } : i
    );
}

export function flattenNavItems(items: NavItem[] = NAV_ITEMS): NavItem[] {
    return items.flatMap((item) => [
        item,
        ...(item.children ? flattenNavItems(item.children) : []),
    ]);
}
