import { Fragment, useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { navItemsForRole, NavItem } from '../../lib/navigation';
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
                    {items.map((item) =>
                        item.children && item.children.length > 0 ? (
                            <SidebarGroup key={item.to} item={item} onClose={onClose} />
                        ) : (
                            <SidebarLink key={item.to} item={item} onClose={onClose} />
                        )
                    )}
                </nav>

                <div className={styles.sidebarFooter}>v0.1.0</div>
            </aside>
        </>
    );
}

function SidebarLink({ item, onClose }: { item: NavItem; onClose: () => void }) {
    return (
        <NavLink
            to={item.to}
            end={item.end}
            onClick={onClose}
            className={({ isActive }) =>
                [styles.navItem, isActive && styles.navItemActive].filter(Boolean).join(' ')
            }
        >
            <span className={styles.navIcon}>{item.icon}</span>
            <span>{item.label}</span>
        </NavLink>
    );
}

function SidebarGroup({ item, onClose }: { item: NavItem; onClose: () => void }) {
    const { pathname } = useLocation();
    const children = item.children ?? [];

    const isGroupActive = children.some((c) =>
        c.end ? pathname === c.to : pathname === c.to || pathname.startsWith(c.to + '/')
    );

    const [expanded, setExpanded] = useState<boolean>(() => isGroupActive);

    return (
        <div className={styles.navGroup}>
            <button
                type="button"
                className={[
                    styles.navItem,
                    styles.navGroupToggle,
                    isGroupActive && styles.navItemActive,
                ]
                    .filter(Boolean)
                    .join(' ')}
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                aria-haspopup="menu"
            >
                <span className={styles.navIcon}>{item.icon}</span>
                <span className={styles.navLabel}>{item.label}</span>
                <svg
                    className={[styles.chevron, expanded && styles.chevronOpen]
                        .filter(Boolean)
                        .join(' ')}
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                >
                    <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {expanded && (
                <div className={styles.navSubItems} role="menu">
                    {children.map((child) => (
                        <NavLink
                            key={child.to}
                            to={child.to}
                            end={child.end}
                            onClick={onClose}
                            className={({ isActive }) =>
                                [styles.navSubItem, isActive && styles.navSubItemActive]
                                    .filter(Boolean)
                                    .join(' ')
                            }
                        >
                            {child.label}
                        </NavLink>
                    ))}
                </div>
            )}
        </div>
    );
}
