import { Card, CardBody, CardHeader, EmptyState } from '../../components/ui';

export function DashboardPage() {
    return (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
            <Card>
                <CardHeader title="Добро пожаловать" />
                <CardBody>
                    <p style={{ color: 'var(--color-text-secondary)' }}>
                        Это главный экран. Здесь появятся сводки: сотрудники, табели, ближайшие
                        расчёты зарплаты.
                    </p>
                </CardBody>
            </Card>

            <Card>
                <EmptyState
                    title="Пока нет данных"
                    description="Данные появятся, когда будут созданы сотрудники и табели."
                />
            </Card>
        </div>
    );
}
