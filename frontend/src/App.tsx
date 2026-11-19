import { Outlet, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import { AppLayout } from './components/layout';
import { LoginPage } from './pages/login';
import { DashboardPage } from './pages/dashboard';
import { SettingsPage } from './pages/settings';
import { NotFoundPage } from './pages/notFound';
import ProtectedRoute from './components/ProtectedRoute';
import { EmployeesPage } from './pages/employees/EmployeesPage';

export function App() {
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
                        <Route path="/" element={<DashboardPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/employees" element={<EmployeesPage />} />
                        <Route
                            path="/departments"
                            element={<Placeholder title="Подразделения" />}
                        />
                        <Route path="/positions" element={<Placeholder title="Должности" />} />
                        <Route path="/contracts" element={<Placeholder title="Договоры" />} />
                        <Route path="/timesheets" element={<Placeholder title="Табели" />} />
                        <Route path="/payrolls" element={<Placeholder title="Расчёт зарплаты" />} />
                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                </Route>
            </Routes>
        </ToastProvider>
    );
}

function Placeholder({ title }: { title: string }) {
    return (
        <div
            style={{
                padding: 'var(--space-8)',
                textAlign: 'center',
                color: 'var(--color-text-muted)',
            }}
        >
            Раздел «{title}» в разработке
        </div>
    );
}
