import { ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { NAV_ITEMS } from '../../lib/navigation';
import { me } from '../../api/auth';
import styles from './AppLayout.module.css';

interface AppLayoutProps {
    children: ReactNode;
}

function usePageTitle(): string {
    const { pathname } = useLocation();
    const exact = NAV_ITEMS.find((i) => i.to === pathname);
    if (exact) return exact.label;
    const byPrefix = NAV_ITEMS.filter((i) => i.to !== '/' && pathname.startsWith(i.to)).sort(
        (a, b) => b.to.length - a.to.length
    )[0];
    return byPrefix?.label ?? 'Payroll';
}

export function AppLayout({ children }: AppLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [user, setUser] = useState<{ username: string; role: string } | null>(null);
    const title = usePageTitle();

    const { pathname } = useLocation();
    useEffect(() => {
        setSidebarOpen(false);
    }, [pathname]);

    useEffect(() => {
        let cancelled = false;
        me()
            .then((u) => {
                if (!cancelled) setUser({ username: u.username, role: u.role });
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <div className={styles.layout}>
            <Sidebar
                role={user?.role ?? null}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />
            <div className={styles.main}>
                <Header
                    title={title}
                    username={user?.username ?? null}
                    role={user?.role ?? null}
                    onOpenSidebar={() => setSidebarOpen(true)}
                />
                <main className={styles.content}>{children}</main>
            </div>
        </div>
    );
}
