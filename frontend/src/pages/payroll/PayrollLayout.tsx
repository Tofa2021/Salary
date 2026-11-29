import { NavLink, Outlet } from 'react-router-dom';
import styles from './PayrollLayout.module.css';

const TABS = [
    { to: '/payrolls', label: 'Расчёты', end: true },
    { to: '/payrolls/bonus-rules', label: 'Бонусные правила' },
    { to: '/payrolls/deductions', label: 'Удержания' },
    { to: '/payrolls/employer-contributions', label: 'Взносы работодателя' },
    { to: '/payrolls/tariff-rates', label: 'Тарифные ставки' },
    { to: '/payrolls/work-norms', label: 'Нормы времени' },
    { to: '/payrolls/statutory-rates', label: 'Законодательные ставки' },
];

export function PayrollLayout() {
    return (
        <>
            <nav className={styles.tabs} role="tablist">
                {TABS.map((t) => (
                    <NavLink
                        key={t.to}
                        to={t.to}
                        end={t.end}
                        className={({ isActive }) =>
                            `${styles.tabBtn} ${isActive ? styles.tabBtnActive : ''}`
                        }
                    >
                        {t.label}
                    </NavLink>
                ))}
            </nav>
            <Outlet />
        </>
    );
}
