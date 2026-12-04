import { useLocation } from 'react-router-dom';
import { PERMISSIONS } from '../config/permissions';
import { useAuthStore } from '../store/auth';
import type { Role } from '../types/common';

export function canRoleView(role: Role | null | undefined, path: string): boolean {
    if (!role) return false;
    const rule = PERMISSIONS[path];
    if (!rule) return true;
    return rule.view.includes(role);
}

export function canRoleEdit(role: Role | null | undefined, path: string): boolean {
    if (!role) return false;
    const rule = PERMISSIONS[path];
    if (!rule) return false;
    return rule.edit.includes(role);
}

export function usePermission(customPath?: string) {
    const role = useAuthStore((s) => s.role);
    const { pathname } = useLocation();
    const targetPath = customPath ?? pathname;

    return {
        role,
        canView: canRoleView(role, targetPath),
        canEdit: canRoleEdit(role, targetPath),
        isReadOnly: canRoleView(role, targetPath) && !canRoleEdit(role, targetPath),
    };
}
