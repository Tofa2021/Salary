import { NavLink } from 'react-router-dom';
import { navItemsForRole } from '../../lib/navigation';
import styles from './Sidebar.module.css';

interface SidebarProps {
    role: string | null;
    open: boolean;
    onClose: () => void;
}

export function Sidebar({ role, open, onClose }: SidebarProps) {
    const items = navItemsForRole(role);

    return (
        <>
            {open && <div className={styles.backdrop} onClick={onClose} />}
            <aside
                className={[styles.sidebar, open && styles.sidebarOpen].filter(Boolean).join(' ')}
            >
                <div className={styles.brand}>
                    <span className={styles.brandIcon}>
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M3 7l9-4 9 4-9 4-9-4z" />
                            <path d="M3 12l9 4 9-4" />
                            <path d="M3 17l9 4 9-4" />
                        </svg>
                    </span>
                    <span>Payroll</span>
                </div>

                <nav className={styles.nav} aria-label="Основная навигация">
                    {items.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={onClose}
                            className={({ isActive }) =>
                                [styles.navItem, isActive && styles.navItemActive]
                                    .filter(Boolean)
                                    .join(' ')
                            }
                        >
                            <span className={styles.navIcon}>{item.icon}</span>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className={styles.sidebarFooter}>v0.1.0</div>
            </aside>
        </>
    );
}
