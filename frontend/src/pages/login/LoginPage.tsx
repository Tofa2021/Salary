import { FormEvent, useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Button, Checkbox, FormField, Input, useToast } from '../../components/ui';
import { login } from '../../api/auth';
import { useAuthStore } from '../../store/auth';
import styles from './LoginPage.module.css';

interface LocationState {
    from?: string;
}

export function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();

    const setAuth = useAuthStore((s) => s.setAuth);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(true);
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<{
        username?: string;
        password?: string;
    }>({});
    const [formError, setFormError] = useState<string | null>(null);

    const redirectTo = (location.state as LocationState | null)?.from ?? '/';

    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const initialized = useAuthStore((s) => s.initialized);

    if (initialized && isAuthenticated) {
        return <Navigate to={redirectTo} replace />;
    }

    function validate(): boolean {
        const errors: typeof fieldErrors = {};
        if (!username.trim()) errors.username = 'Введите логин';
        if (!password) errors.password = 'Введите пароль';
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    }

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        setFormError(null);
        if (!validate()) return;

        setLoading(true);
        try {
            const authData = await login({ username: username.trim(), password });

            setAuth(authData.username, authData.role);

            toast.show({ title: 'Добро пожаловать', variant: 'success' });
            navigate(redirectTo, { replace: true });
        } catch (err: unknown) {
            const status =
                typeof err === 'object' &&
                err !== null &&
                'response' in err &&
                typeof (err as { response?: { status?: number } }).response?.status === 'number'
                    ? (err as { response: { status: number } }).response.status
                    : undefined;

            if (status === 401) {
                setFormError('Неверный логин или пароль');
            } else if (status === 403) {
                setFormError('Доступ запрещён');
            } else {
                setFormError('Не удалось войти. Проверьте подключение и повторите.');
            }
            toast.show({
                title: 'Ошибка входа',
                message: 'Проверьте данные и попробуйте снова',
                variant: 'error',
            });
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className={styles.page}>
            <aside className={styles.brand} aria-hidden="true">
                <div className={styles.brandTop}>
                    <span className={styles.brandLogo}>
                        <LogoIcon />
                    </span>
                    <span>Payroll</span>
                </div>

                <div className={styles.brandMiddle}>
                    <h1 className={styles.brandTitle}>Управление персоналом и расчётом зарплаты</h1>
                    <p className={styles.brandSubtitle}>
                        Сотрудники, подразделения, трудовые договоры, табели, премии и удержания — в
                        одном месте.
                    </p>
                </div>
            </aside>

            <main className={styles.formSide}>
                <div className={styles.formCard}>
                    <div className={styles.mobileBrand}>
                        <span className={styles.mobileBrandIcon}>
                            <LogoIcon />
                        </span>
                        <span>Payroll</span>
                    </div>

                    <header className={styles.formHeader}>
                        <h2 className={styles.formTitle}>Вход в аккаунт</h2>
                        <p className={styles.formSubtitle}>
                            Введите логин и пароль, чтобы продолжить
                        </p>
                    </header>

                    <form className={styles.form} onSubmit={onSubmit} noValidate>
                        <FormField label="Логин" required error={fieldErrors.username}>
                            {(p) => (
                                <Input
                                    {...p}
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    autoComplete="username"
                                    autoFocus
                                    invalid={Boolean(fieldErrors.username)}
                                    placeholder="Введите логин"
                                    disabled={loading}
                                />
                            )}
                        </FormField>

                        <FormField label="Пароль" required error={fieldErrors.password}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    invalid={Boolean(fieldErrors.password)}
                                    placeholder="Введите пароль"
                                    disabled={loading}
                                />
                            )}
                        </FormField>

                        <div className={styles.formOptions}>
                            <Checkbox
                                label="Запомнить меня"
                                checked={remember}
                                onChange={(e) => setRemember(e.target.checked)}
                                disabled={loading}
                            />
                            <a href="#" className={styles.forgotLink}>
                                Забыли пароль?
                            </a>
                        </div>

                        {formError && (
                            <div
                                role="alert"
                                style={{
                                    color: 'var(--color-danger)',
                                    fontSize: 'var(--text-sm)',
                                }}
                            >
                                {formError}
                            </div>
                        )}

                        <div className={styles.submitRow}>
                            <Button
                                type="submit"
                                size="lg"
                                fullWidth
                                loading={loading}
                                disabled={loading}
                            >
                                Войти
                            </Button>
                        </div>
                    </form>

                    <div className={styles.formFooter}>
                        Нет аккаунта? Обратитесь к администратору.
                    </div>
                </div>
            </main>
        </div>
    );
}

function LogoIcon() {
    return (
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
            <path d="M3 7l9-4 9 4-9 4-9-4z" />
            <path d="M3 12l9 4 9-4" />
            <path d="M3 17l9 4 9-4" />
        </svg>
    );
}
