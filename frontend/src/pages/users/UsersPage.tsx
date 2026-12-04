import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Button,
    DataTable,
    DataTableColumn,
    FormField,
    Input,
    Modal,
    Select,
    useToast,
} from '../../components/ui';
import { useAuthStore } from '../../store/auth';
import {
    changeUserPassword,
    createUser,
    deleteUser,
    listUsers,
    updateUserRole,
} from '../../api/users';
import type { Role } from '../../types/common';
import type { UserResult } from '../../types/user';
import styles from './UsersPage.module.css';
import listStyles from '../../styles/list-page.module.css';

const ROLES: Array<{ value: Role; label: string }> = [
    { value: 'ADMIN', label: 'Администратор' },
    { value: 'HR', label: 'Отдел кадров' },
    { value: 'ACCOUNTANT', label: 'Бухгалтер' },
    { value: 'ANALYST', label: 'Аналитик' },
    { value: 'TIMEKEEPER', label: 'Табельщик' },
    { value: 'VIEWER', label: 'Наблюдатель' },
];

function roleLabel(role: string): string {
    return ROLES.find((r) => r.value === role)?.label ?? role;
}

interface UserFormModalProps {
    open: boolean;
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: { username: string; password: string; role: Role }) => void;
}

function UserFormModal({ open, loading, onClose, onSubmit }: UserFormModalProps) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<Role>('VIEWER');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!username.trim()) next.username = 'Введите логин';
        if (!password || password.length < 6)
            next.password = 'Пароль должен быть не короче 6 символов';
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title="Новый пользователь"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button type="submit" form="user-form" loading={loading} disabled={loading}>
                        Создать
                    </Button>
                </>
            }
        >
            <form
                id="user-form"
                className={listStyles.formBody}
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!validate()) return;
                    onSubmit({ username: username.trim(), password, role });
                }}
            >
                <FormField label="Логин" error={errors.username}>
                    {(field) => (
                        <Input
                            {...field}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="ivanov"
                            autoComplete="off"
                        />
                    )}
                </FormField>
                <FormField label="Пароль" error={errors.password}>
                    {(field) => (
                        <Input
                            {...field}
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Минимум 6 символов"
                            autoComplete="new-password"
                        />
                    )}
                </FormField>
                <FormField label="Роль">
                    {(field) => (
                        <Select
                            {...field}
                            value={role}
                            onChange={(e) => setRole(e.target.value as Role)}
                        >
                            {ROLES.map((r) => (
                                <option key={r.value} value={r.value}>
                                    {r.label}
                                </option>
                            ))}
                        </Select>
                    )}
                </FormField>
                <p className={listStyles.formHint}>
                    Роль можно будет изменить позже, пароль — сбросить.
                </p>
            </form>
        </Modal>
    );
}

interface RoleModalProps {
    user: UserResult | null;
    selfId: number | null;
    loading: boolean;
    onClose: () => void;
    onSubmit: (role: Role) => void;
}

function RoleModal({ user, selfId, loading, onClose, onSubmit }: RoleModalProps) {
    const isSelf = Boolean(user && selfId !== null && user.id === selfId);
    const [role, setRole] = useState<Role>((user?.role ?? 'VIEWER') as Role);

    return (
        <Modal
            open={Boolean(user)}
            onClose={onClose}
            size="sm"
            title={`Роль: ${user?.username ?? ''}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        onClick={() => onSubmit(role)}
                        loading={loading}
                        disabled={loading || isSelf || role === user?.role}
                    >
                        Сохранить
                    </Button>
                </>
            }
        >
            <div className={listStyles.formBody}>
                <FormField label="Новая роль">
                    {(field) => (
                        <Select
                            {...field}
                            value={role}
                            disabled={isSelf}
                            onChange={(e) => setRole(e.target.value as Role)}
                        >
                            {ROLES.map((r) => (
                                <option key={r.value} value={r.value}>
                                    {r.label}
                                </option>
                            ))}
                        </Select>
                    )}
                </FormField>
                {isSelf && (
                    <p className={listStyles.formHint}>
                        Нельзя изменить собственную роль, чтобы не потерять доступ к системе.
                    </p>
                )}
            </div>
        </Modal>
    );
}

interface PasswordModalProps {
    user: UserResult | null;
    loading: boolean;
    onClose: () => void;
    onSubmit: (password: string) => void;
}

function PasswordModal({ user, loading, onClose, onSubmit }: PasswordModalProps) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    return (
        <Modal
            open={Boolean(user)}
            onClose={onClose}
            size="sm"
            title={`Сброс пароля: ${user?.username ?? ''}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        onClick={() => {
                            if (!password || password.length < 6) {
                                setError('Пароль должен быть не короче 6 символов');
                                return;
                            }
                            setError('');
                            onSubmit(password);
                        }}
                        loading={loading}
                        disabled={loading}
                    >
                        Сбросить
                    </Button>
                </>
            }
        >
            <div className={listStyles.formBody}>
                <FormField label="Новый пароль" error={error}>
                    {(field) => (
                        <Input
                            {...field}
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Минимум 6 символов"
                            autoComplete="new-password"
                        />
                    )}
                </FormField>
                <p className={listStyles.formHint}>
                    Пользователь должен войти заново с новым паролем.
                </p>
            </div>
        </Modal>
    );
}

export function UsersPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const currentUsername = useAuthStore((s) => s.username);

    const [createOpen, setCreateOpen] = useState(false);
    const [roleUser, setRoleUser] = useState<UserResult | null>(null);
    const [passwordUser, setPasswordUser] = useState<UserResult | null>(null);

    const {
        data: users,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['users', 'list'],
        queryFn: () => listUsers(),
    });

    const selfId = useMemo(() => {
        const list = users ?? [];
        return list.find((u) => u.username === currentUsername)?.id ?? null;
    }, [users, currentUsername]);

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: ['users'] });
    };

    const createMutation = useMutation({
        mutationFn: createUser,
        onSuccess: () => {
            toast.show({ title: 'Пользователь создан', variant: 'success' });
            invalidate();
            setCreateOpen(false);
        },
        onError: () => {
            toast.show({
                title: 'Не удалось создать пользователя',
                message: 'Возможно, логин уже занят',
                variant: 'error',
            });
        },
    });

    const roleMutation = useMutation({
        mutationFn: ({ id, role }: { id: number; role: Role }) => updateUserRole(id, { role }),
        onSuccess: () => {
            toast.show({ title: 'Роль изменена', variant: 'success' });
            invalidate();
            setRoleUser(null);
        },
        onError: () => {
            toast.show({
                title: 'Не удалось изменить роль',
                message: 'Нельзя понять роль последнего администратора',
                variant: 'error',
            });
        },
    });

    const passwordMutation = useMutation({
        mutationFn: ({ id, password }: { id: number; password: string }) =>
            changeUserPassword(id, { newPassword: password }),
        onSuccess: () => {
            toast.show({ title: 'Пароль сброшен', variant: 'success' });
            setPasswordUser(null);
        },
        onError: () => {
            toast.show({ title: 'Не удалось сбросить пароль', variant: 'error' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => deleteUser(id),
        onSuccess: () => {
            toast.show({ title: 'Пользователь удалён', variant: 'success' });
            invalidate();
        },
        onError: () => {
            toast.show({
                title: 'Не удалось удалить пользователя',
                message: 'Нельзя удалить последнего администратора',
                variant: 'error',
            });
        },
    });

    function handleDelete(user: UserResult) {
        if (window.confirm(`Удалить пользователя «${user.username}»? Действие необратимо.`)) {
            deleteMutation.mutate(user.id);
        }
    }

    const columns: DataTableColumn<UserResult>[] = [
        {
            key: 'username',
            header: 'Логин',
            render: (user) => user.username,
        },
        {
            key: 'role',
            header: 'Роль',
            render: (user) => (
                <span className={`${styles.roleBadge} ${styles[`role_${user.role}`] ?? ''}`}>
                    {roleLabel(user.role)}
                </span>
            ),
        },
        {
            key: 'actions',
            header: '',
            className: listStyles.actionsCell,
            render: (user) => (
                <>
                    <button
                        type="button"
                        className={listStyles.actionBtn}
                        onClick={() => setRoleUser(user)}
                        title="Изменить роль"
                    >
                        Роль
                    </button>
                    <button
                        type="button"
                        className={listStyles.actionBtn}
                        onClick={() => {
                            setPasswordUser(user);
                        }}
                        title="Сбросить пароль"
                    >
                        Пароль
                    </button>
                    <button
                        type="button"
                        className={`${listStyles.actionBtn} ${listStyles.actionBtnDanger}`}
                        onClick={() => handleDelete(user)}
                        title="Удалить пользователя"
                    >
                        Удалить
                    </button>
                </>
            ),
        },
    ];

    return (
        <div className={styles.page}>
            <div className={listStyles.toolbar}>
                <div className={listStyles.controls}>
                    <div>
                        <h2 className={listStyles.title}>Пользователи системы</h2>
                        <p className={listStyles.subText}>
                            Создание и удаление учётных записей, назначение ролей и сброс паролей.
                        </p>
                    </div>
                </div>
                <Button onClick={() => setCreateOpen(true)}> Добавить пользователя</Button>
            </div>

            <DataTable
                columns={columns}
                data={users ?? []}
                rowKey={(user) => user.id}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка пользователей..."
                emptyText="Пользователей пока нет"
            />

            <UserFormModal
                key={createOpen ? 'create-user' : 'closed-user'}
                open={createOpen}
                loading={createMutation.isPending}
                onClose={() => setCreateOpen(false)}
                onSubmit={(data) => createMutation.mutate(data)}
            />

            <RoleModal
                key={roleUser ? `role-${roleUser.id}` : 'no-role'}
                user={roleUser}
                selfId={selfId}
                loading={roleMutation.isPending}
                onClose={() => setRoleUser(null)}
                onSubmit={(role) => {
                    if (roleUser) {
                        roleMutation.mutate({ id: roleUser.id, role });
                    }
                }}
            />

            <PasswordModal
                key={passwordUser ? `password-${passwordUser.id}` : 'no-password'}
                user={passwordUser}
                loading={passwordMutation.isPending}
                onClose={() => setPasswordUser(null)}
                onSubmit={(password) => {
                    if (passwordUser) {
                        passwordMutation.mutate({ id: passwordUser.id, password });
                    }
                }}
            />
        </div>
    );
}
