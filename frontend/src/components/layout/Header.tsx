import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../ThemeToggle';
import { logout } from '../../api/auth';
import { useToast } from '../ui';
import styles from './Header.module.css';
import { useAuthStore } from '../../store/auth';

interface HeaderProps {
    title?: string;
    username: string | null;
    role: string | null;
    onOpenSidebar: () => void;
}

export function Header({ title, username, role, onOpenSidebar }: HeaderProps) {
    const navigate = useNavigate();
    const toast = useToast();
    const clearAuth = useAuthStore((s) => s.clear);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!menuOpen) return;
        function onDocClick(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        }
        function onEsc(e: KeyboardEvent) {
            if (e.key === 'Escape') setMenuOpen(false);
        }
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('keydown', onEsc);
        };
    }, [menuOpen]);

    async function handleLogout() {
        setMenuOpen(false);
        try {
            await logout();
        } catch {
            // TODO clear session server is unavailable
        }
        clearAuth();
        toast.show({ title: 'Вы вышли из аккаунта', variant: 'info' });
        navigate('/login', { replace: true });
    }

    const initials = (username ?? '?').slice(0, 2);

    return (
        <header className={styles.header}>
            <div className={styles.left}>
                <button
                    type="button"
                    className={styles.menuButton}
                    onClick={onOpenSidebar}
                    aria-label="Открыть меню"
                >
                    <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                    >
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                {title && <h1 className={styles.title}>{title}</h1>}
            </div>

            <div className={styles.right}>
                <ThemeToggle />

                <div className={styles.userMenu} ref={menuRef}>
                    <button
                        type="button"
                        className={styles.userButton}
                        onClick={() => setMenuOpen((v) => !v)}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                    >
                        <span className={styles.avatar}>{initials}</span>
                        <span className={styles.userName}>
                            {username ?? 'Гость'}
                            {role === 'ADMIN' && ' · ADMIN'}
                        </span>
                        <svg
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

                    {menuOpen && (
                        <div className={styles.dropdown} role="menu">
                            <Link
                                to="/settings"
                                className={styles.dropdownItem}
                                onClick={() => setMenuOpen(false)}
                                role="menuitem"
                            >
                                Настройки
                            </Link>
                            <div className={styles.dropdownDivider} />
                            <button
                                type="button"
                                className={[styles.dropdownItem, styles.dropdownDanger]
                                    .filter(Boolean)
                                    .join(' ')}
                                onClick={handleLogout}
                                role="menuitem"
                            >
                                Выйти
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
