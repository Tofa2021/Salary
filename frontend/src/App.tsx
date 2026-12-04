import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import { AppLayout } from './components/layout';
import { LoginPage } from './pages/login';
import { SettingsPage } from './pages/settings';
import { NotFoundPage } from './pages/notFound';
import ProtectedRoute from './components/ProtectedRoute';
import { EmployeesPage } from './pages/employees/EmployeesPage';
import { DepartmentsPage } from './pages/departments/DepartmentsPage';
import { useEffect } from 'react';
import { useAuthStore } from './store/auth';
import { tokenStorage } from './lib/token';
import { me } from './api/auth';
import { PositionsPage } from './pages/positions/PositionsPage';
import { ContractsPage } from './pages/contracts/ContractsPage';
import { TimesheetsPage } from './pages/timesheets/TimesheetsPage';
import { PayrollPage } from './pages/payroll/PayrollPage';
import { BonusRulesPage } from './pages/payroll/bonus-rules/BonusRulesPage';
import { DeductionsPage } from './pages/payroll/deductions/DeductionsPage';
import { EmployerContributionsPage } from './pages/payroll/employer-contributions/EmployerContributionsPage';
import { WorkNormsPage } from './pages/payroll/work-norms/WorkNormsPage';
import { StatutoryRatesPage } from './pages/payroll/statutory-rates/StatutoryRatesPage';
import { AnalyticsPage } from './pages/analytics/AnalyticsPage';
import { UsersPage } from './pages/users/UsersPage';
import { navItemsForRole } from './lib/navigation';

function RootRedirect() {
    const role = useAuthStore((s) => s.role);
    const first = navItemsForRole(role)[0];
    return <Navigate to={first ? first.to : '/login'} replace />;
}

export function App() {
    const setAuth = useAuthStore((s) => s.setAuth);
    const setInitialized = useAuthStore((s) => s.setInitialized);
    const clear = useAuthStore((s) => s.clear);

    useEffect(() => {
        let cancelled = false;

        async function restoreSession() {
            const token = await tokenStorage.getAccess();
            if (!token) {
                if (!cancelled) setInitialized();
                return;
            }

            try {
                const user = await me();
                if (!cancelled) {
                    setAuth(user.username, user.role);
                }
            } catch {
                if (!cancelled) {
                    clear();
                }
            } finally {
                if (!cancelled) {
                    setInitialized();
                }
            }
        }

        restoreSession();

        return () => {
            cancelled = true;
        };
    }, [setAuth, setInitialized, clear]);

    return (
        <ToastProvider>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route element={<ProtectedRoute />}>
                    <Route
                        element={
                            <AppLayout>
                                <Outlet />
                            </AppLayout>
                        }
                    >
                        <Route path="/" element={<RootRedirect />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/employees" element={<EmployeesPage />} />
                        <Route path="/departments" element={<DepartmentsPage />} />
                        <Route path="/positions" element={<PositionsPage />} />
                        <Route path="/contracts" element={<ContractsPage />} />
                        <Route path="/timesheets" element={<TimesheetsPage />} />
                        <Route path="/payrolls" element={<PayrollPage />} />
                        <Route path="/payrolls/bonus-rules" element={<BonusRulesPage />} />
                        <Route path="/payrolls/deductions" element={<DeductionsPage />} />
                        <Route
                            path="/payrolls/employer-contributions"
                            element={<EmployerContributionsPage />}
                        />
                        <Route path="/payrolls/work-norms" element={<WorkNormsPage />} />
                        <Route path="/payrolls/statutory-rates" element={<StatutoryRatesPage />} />
                        <Route path="/analytics" element={<AnalyticsPage />} />
                        <Route path="/users" element={<UsersPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                </Route>
            </Routes>
        </ToastProvider>
    );
}
