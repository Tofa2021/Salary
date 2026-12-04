import { ReactNode, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { NAV_ITEMS } from '../../lib/navigation';
import styles from './AppLayout.module.css';
import { useAuthStore } from '../../store/auth';

interface AppLayoutProps {
    children: ReactNode;
}

function usePageTitle(): string {
    const { pathname } = useLocation();
    const allItems = NAV_ITEMS.flatMap((i) => [i, ...(i.children ?? [])]);
    const exact = allItems.find((i) => i.to === pathname);
    if (exact) return exact.label;
    const byPrefix = allItems
        .filter((i) => i.to !== '/' && pathname.startsWith(i.to))
        .sort((a, b) => b.to.length - a.to.length)[0];
    return byPrefix?.label ?? 'Payroll';
}

export function AppLayout({ children }: AppLayoutProps) {
    const title = usePageTitle();
    const { pathname } = useLocation();

    const username = useAuthStore((s) => s.username);
    const role = useAuthStore((s) => s.role);

    const [openedOnPath, setOpenedOnPath] = useState<string | null>(null);
    const sidebarOpen = openedOnPath === pathname;

    return (
        <div className={styles.layout}>
            <Sidebar role={role} open={sidebarOpen} onClose={() => setOpenedOnPath(null)} />
            <div className={styles.main}>
                <Header
                    title={title}
                    username={username}
                    role={role}
                    onOpenSidebar={() => setOpenedOnPath(pathname)}
                />
                <main className={styles.content}>{children}</main>
            </div>
        </div>
    );
}
