import { Card, CardBody, CardHeader, FormField } from '../../components/ui';
import { ThemeToggle } from '../../components/ThemeToggle';

export function SettingsPage() {
    return (
        <div style={{ display: 'grid', gap: 'var(--space-4)', maxWidth: 720 }}>
            <Card>
                <CardHeader title="Внешний вид" />
                <CardBody>
                    <FormField
                        label="Тема"
                        hint="Светлая, тёмная или как в системе. Сохраняется в приложении."
                    >
                        {(p) => (
                            <div id={p.id} aria-describedby={p['aria-describedby']}>
                                <ThemeToggle />
                            </div>
                        )}
                    </FormField>
                </CardBody>
            </Card>

            <Card>
                <CardHeader title="Профиль" />
                <CardBody>
                    <p
                        style={{
                            color: 'var(--color-text-secondary)',
                            fontSize: 'var(--text-sm)',
                        }}
                    >
                        Управление профилем и паролем появится позже. Смена пароля доступна
                        администратору в разделе «Сотрудники» → пользователь.
                    </p>
                </CardBody>
            </Card>
        </div>
    );
}
