import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    EmptyState,
    Select,
    useToast,
} from '../../components/ui';
import { AnalyticsQuery, Breakdown, TrendPoint, getAnalyticsOverview } from '../../api/analytics';
import { listDepartments } from '../../api/departments';
import { positionsApi } from '../../api/positions';
import styles from './AnalyticsPage.module.css';
import listStyles from '../../styles/list-page.module.css';

const PIE_COLORS = [
    '#2563eb',
    '#16a34a',
    '#f59e0b',
    '#dc2626',
    '#7c3aed',
    '#0891b2',
    '#db2777',
    '#65a30d',
    '#ea580c',
    '#475569',
];

const MONTH_NAMES = [
    'Янв',
    'Фев',
    'Мар',
    'Апр',
    'Май',
    'Июн',
    'Июл',
    'Авг',
    'Сен',
    'Окт',
    'Ноя',
    'Дек',
];

function monthValue(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
}

function formatMoney(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value);
}

function formatMoneyFull(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

function currentYearRange(): { from: string; to: string } {
    const now = new Date();
    return { from: `${now.getFullYear()}-01`, to: monthValue(now) };
}

function formatDelta(pct: number | null): string {
    if (pct === null) return 'нет данных за предыдущий период';
    const sign = pct > 0 ? '' : '';
    return `${sign}${formatMoneyFull(pct)}% к предыдущему периоду`;
}

interface KpiCardProps {
    label: string;
    value: string;
    deltaPct?: number | null;
}

function KpiCard({ label, value, deltaPct }: KpiCardProps) {
    const deltaClass =
        deltaPct === null || deltaPct === undefined
            ? styles.kpiDelta
            : deltaPct >= 0
              ? `${styles.kpiDelta} ${styles.deltaUp}`
              : `${styles.kpiDelta} ${styles.deltaDown}`;
    return (
        <Card className={styles.kpiCard}>
            <span className={styles.kpiLabel}>{label}</span>
            <span className={styles.kpiValue}>{value}</span>
            {deltaPct !== undefined && <span className={deltaClass}>{formatDelta(deltaPct)}</span>}
        </Card>
    );
}

interface PieCardProps {
    title: string;
    data: Breakdown[];
    metric: 'net' | 'gross';
    metricLabel: string;
}

function PieCard({ title, data, metric, metricLabel }: PieCardProps) {
    const hasData = data.some((item) => item[metric] > 0);
    return (
        <Card>
            <CardHeader title={title} />
            <CardBody>
                {hasData ? (
                    <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey={metric}
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={95}
                                innerRadius={45}
                                paddingAngle={1.5}
                            >
                                {data.map((entry, index) => (
                                    <Cell
                                        key={`${title}-${entry.id ?? entry.name}-${index}`}
                                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                                    />
                                ))}
                            </Pie>
                            <Tooltip
                                formatter={(value: unknown) => formatMoneyFull(Number(value))}
                                labelFormatter={(label: unknown) => String(label)}
                            />
                            <Legend
                                formatter={(value: unknown) => (
                                    <span
                                        style={{
                                            fontSize: 12,
                                            color: 'var(--color-text-secondary)',
                                        }}
                                    >
                                        {String(value)}
                                    </span>
                                )}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className={styles.emptyChart}>Нет данных за выбранный период</div>
                )}
                <p
                    style={{
                        margin: '0.5rem 0 0',
                        fontSize: '0.8rem',
                        color: 'var(--color-text-muted)',
                        textAlign: 'center',
                    }}
                >
                    {metricLabel} за выбранный период
                </p>
            </CardBody>
        </Card>
    );
}

function trendChartData(trend: TrendPoint[]) {
    const singleYear = trend.length > 0 && trend.every((p) => p.year === trend[0].year);
    return trend.map((point) => ({
        ...point,
        label: singleYear
            ? MONTH_NAMES[point.month - 1]
            : `${MONTH_NAMES[point.month - 1]} ${String(point.year).slice(2)}`,
    }));
}

function TrendTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: Array<{ name?: string; value?: number | string; color?: string }>;
    label?: string;
}) {
    if (!active || !payload?.length) return null;
    return (
        <div
            style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                padding: '8px 10px',
                fontSize: 12,
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            }}
        >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
            {payload.map((entry, index) => (
                <div key={index} style={{ color: entry.color }}>
                    {entry.name}: {formatMoneyFull(Number(entry.value))}
                </div>
            ))}
        </div>
    );
}

function HeadcountTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: Array<{ name?: string; value?: number | string; color?: string }>;
    label?: string;
}) {
    if (!active || !payload?.length) return null;
    return (
        <div
            style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                padding: '8px 10px',
                fontSize: 12,
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            }}
        >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
            {payload.map((entry, index) => (
                <div key={index} style={{ color: entry.color }}>
                    {entry.name}: {formatMoneyFull(Number(entry.value))}
                </div>
            ))}
        </div>
    );
}

export function AnalyticsPage() {
    const toast = useToast();
    const initial = useMemo(() => currentYearRange(), []);
    const [from, setFrom] = useState(initial.from);
    const [to, setTo] = useState(initial.to);
    const [departmentId, setDepartmentId] = useState<number | null>(null);
    const [positionId, setPositionId] = useState<number | null>(null);

    const { data: departments } = useQuery({
        queryKey: ['departments', 'analytics'],
        queryFn: () => listDepartments({ page: 0, size: 1000 }),
    });

    const { data: positions } = useQuery({
        queryKey: ['positions', 'analytics'],
        queryFn: () => positionsApi.list({ page: 0, size: 1000 }),
    });

    const query = useMemo<AnalyticsQuery>(
        () => ({
            from,
            to,
            departmentId: departmentId ?? undefined,
            positionId: positionId ?? undefined,
        }),
        [from, to, departmentId, positionId]
    );

    const { data, isLoading, isError, isFetching } = useQuery({
        queryKey: ['analytics', 'overview', query],
        queryFn: () => getAnalyticsOverview(query),
    });

    useEffect(() => {
        if (isError) {
            toast.show({ title: 'Не удалось загрузить аналитику', variant: 'error' });
        }
    }, [isError, toast]);

    const trendData = useMemo(() => (data ? trendChartData(data.trend) : []), [data]);

    function resetFilters() {
        setFrom(initial.from);
        setTo(initial.to);
        setDepartmentId(null);
        setPositionId(null);
    }

    const hasFilters =
        from !== initial.from || to !== initial.to || departmentId !== null || positionId !== null;

    const departmentData = data?.byDepartment ?? [];
    const positionData = data?.byPosition ?? [];
    const kpi = data?.kpi;
    const costPerEmployee = kpi && kpi.headcount > 0 ? kpi.totalEmployerCost / kpi.headcount : null;
    const withholdPct =
        kpi && kpi.totalGross > 0 ? (kpi.totalWithholdings / kpi.totalGross) * 100 : null;

    return (
        <div className={styles.page}>
            <div className={listStyles.toolbar}>
                <div className={listStyles.controls}>
                    <input
                        type="month"
                        className={styles.periodInput}
                        aria-label="Период с"
                        value={from}
                        max={to}
                        onChange={(e) => setFrom(e.target.value)}
                    />
                    <span className={listStyles.rangeSep}>—</span>
                    <input
                        type="month"
                        className={styles.periodInput}
                        aria-label="Период по"
                        value={to}
                        min={from}
                        onChange={(e) => setTo(e.target.value)}
                    />

                    <div className={listStyles.filterSelectWrap}>
                        <Select
                            aria-label="Подразделение"
                            value={departmentId === null ? '' : String(departmentId)}
                            onChange={(e) =>
                                setDepartmentId(e.target.value ? Number(e.target.value) : null)
                            }
                        >
                            <option value="">Все подразделения</option>
                            {(departments?.items ?? []).map((dept) => (
                                <option key={dept.id} value={String(dept.id)}>
                                    {dept.name}
                                </option>
                            ))}
                        </Select>
                    </div>

                    <div className={listStyles.filterSelectWrap}>
                        <Select
                            aria-label="Должность"
                            value={positionId === null ? '' : String(positionId)}
                            onChange={(e) =>
                                setPositionId(e.target.value ? Number(e.target.value) : null)
                            }
                        >
                            <option value="">Все должности</option>
                            {(positions?.content ?? []).map((pos) => (
                                <option key={pos.id} value={String(pos.id)}>
                                    {pos.name}
                                </option>
                            ))}
                        </Select>
                    </div>

                    {hasFilters && (
                        <Button variant="secondary" onClick={resetFilters}>
                            Сбросить
                        </Button>
                    )}
                </div>
            </div>

            {isError && (
                <Card>
                    <EmptyState
                        title="Не удалось загрузить аналитику"
                        description="Проверьте соединение с сервером и попробуйте ещё раз."
                    />
                </Card>
            )}

            {!isError && !data && isLoading && (
                <Card>
                    <EmptyState title="Загрузка аналитики..." />
                </Card>
            )}

            {!isError && data && (
                <>
                    <div className={styles.kpiGrid}>
                        <KpiCard
                            label="Начислено (gross)"
                            value={formatMoney(kpi?.totalGross)}
                            deltaPct={kpi?.grossChangePct}
                        />
                        <KpiCard
                            label="Выплачено на руки (net)"
                            value={formatMoney(kpi?.totalNet)}
                            deltaPct={kpi?.netChangePct}
                        />
                        <KpiCard
                            label="Средняя зарплата (net)"
                            value={formatMoney(kpi?.averageNetSalary)}
                        />
                        <KpiCard
                            label="Затраты работодателя на сотрудника"
                            value={costPerEmployee !== null ? formatMoney(costPerEmployee) : '—'}
                        />
                        <KpiCard label="Удержано" value={formatMoney(kpi?.totalWithholdings)} />
                        <KpiCard
                            label="Доля удержаний"
                            value={withholdPct !== null ? `${withholdPct.toFixed(1)} %` : '—'}
                        />
                        <KpiCard
                            label="Взносы работодателя"
                            value={formatMoney(kpi?.totalEmployerCost)}
                        />
                        <KpiCard
                            label="Сотрудников в расчётах"
                            value={String(kpi?.headcount ?? 0)}
                        />
                    </div>

                    <Card>
                        <CardHeader
                            title="Динамика начислений и выплат по месяцам"
                            actions={
                                isFetching ? (
                                    <span
                                        style={{ fontSize: 12, color: 'var(--color-text-muted)' }}
                                    >
                                        Обновление...
                                    </span>
                                ) : undefined
                            }
                        />
                        <CardBody>
                            {trendData.some((point) => point.gross > 0 || point.net > 0) ? (
                                <>
                                    <div className={styles.legend}>
                                        <span>
                                            <span
                                                className={styles.legendDot}
                                                style={{ background: '#2563eb' }}
                                            />
                                            Начислено
                                        </span>
                                        <span>
                                            <span
                                                className={styles.legendDot}
                                                style={{ background: '#16a34a' }}
                                            />
                                            На руки
                                        </span>
                                    </div>
                                    <div style={{ height: 320, marginTop: '0.75rem' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={trendData}>
                                                <defs>
                                                    <linearGradient
                                                        id="grossFill"
                                                        x1="0"
                                                        y1="0"
                                                        x2="0"
                                                        y2="1"
                                                    >
                                                        <stop
                                                            offset="0%"
                                                            stopColor="#2563eb"
                                                            stopOpacity={0.25}
                                                        />
                                                        <stop
                                                            offset="100%"
                                                            stopColor="#2563eb"
                                                            stopOpacity={0}
                                                        />
                                                    </linearGradient>
                                                    <linearGradient
                                                        id="netFill"
                                                        x1="0"
                                                        y1="0"
                                                        x2="0"
                                                        y2="1"
                                                    >
                                                        <stop
                                                            offset="0%"
                                                            stopColor="#16a34a"
                                                            stopOpacity={0.25}
                                                        />
                                                        <stop
                                                            offset="100%"
                                                            stopColor="#16a34a"
                                                            stopOpacity={0}
                                                        />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    stroke="var(--color-border)"
                                                />
                                                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                                <YAxis
                                                    tickFormatter={(v) => formatMoney(Number(v))}
                                                    tick={{ fontSize: 12 }}
                                                    width={90}
                                                />
                                                <Tooltip content={<TrendTooltip />} />
                                                <Area
                                                    type="monotone"
                                                    dataKey="gross"
                                                    name="Начислено"
                                                    stroke="#2563eb"
                                                    strokeWidth={2}
                                                    fill="url(#grossFill)"
                                                />
                                                <Area
                                                    type="monotone"
                                                    dataKey="net"
                                                    name="На руки"
                                                    stroke="#16a34a"
                                                    strokeWidth={2}
                                                    fill="url(#netFill)"
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </>
                            ) : (
                                <div className={styles.emptyChart}>
                                    Нет расчётов за выбранный период
                                </div>
                            )}
                        </CardBody>
                    </Card>

                    <div className={styles.chartGrid}>
                        <PieCard
                            title="Доля подразделений"
                            data={departmentData}
                            metric="net"
                            metricLabel="К выплате (net)"
                        />
                        <PieCard
                            title="Доля должностей"
                            data={positionData}
                            metric="net"
                            metricLabel="К выплате (net)"
                        />
                    </div>

                    <Card>
                        <CardHeader title="Численность и фонд оплаты по месяцам" />
                        <CardBody>
                            {trendData.some((point) => point.headcount > 0) ? (
                                <div style={{ height: 280 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={trendData}>
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                stroke="var(--color-border)"
                                            />
                                            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                            <YAxis
                                                yAxisId="headcount"
                                                allowDecimals={false}
                                                tick={{ fontSize: 12 }}
                                                width={50}
                                            />
                                            <YAxis
                                                yAxisId="money"
                                                orientation="right"
                                                tickFormatter={(v) => formatMoney(Number(v))}
                                                tick={{ fontSize: 12 }}
                                                width={90}
                                            />
                                            <Tooltip content={<HeadcountTooltip />} />
                                            <Line
                                                yAxisId="headcount"
                                                type="monotone"
                                                dataKey="headcount"
                                                name="Сотрудников"
                                                stroke="#7c3aed"
                                                strokeWidth={2}
                                                dot
                                            />
                                            <Line
                                                yAxisId="money"
                                                type="monotone"
                                                dataKey="employerCost"
                                                name="Затраты работодателя"
                                                stroke="#ea580c"
                                                strokeWidth={2}
                                                strokeDasharray="4 4"
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className={styles.emptyChart}>
                                    Нет данных за выбранный период
                                </div>
                            )}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader title="Топ-10 сотрудников по начислениям" />
                        <CardBody>
                            {data.topEmployees.length > 0 ? (
                                <div style={{ overflowX: 'auto' }}>
                                    <table
                                        style={{
                                            width: '100%',
                                            borderCollapse: 'collapse',
                                            fontSize: '0.9rem',
                                        }}
                                    >
                                        <thead>
                                            <tr>
                                                <th
                                                    style={{
                                                        textAlign: 'left',
                                                        padding: '8px 10px',
                                                        borderBottom:
                                                            '1px solid var(--color-border)',
                                                        color: 'var(--color-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    №
                                                </th>
                                                <th
                                                    style={{
                                                        textAlign: 'left',
                                                        padding: '8px 10px',
                                                        borderBottom:
                                                            '1px solid var(--color-border)',
                                                        color: 'var(--color-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    Сотрудник
                                                </th>
                                                <th
                                                    style={{
                                                        textAlign: 'left',
                                                        padding: '8px 10px',
                                                        borderBottom:
                                                            '1px solid var(--color-border)',
                                                        color: 'var(--color-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    Табельный №
                                                </th>
                                                <th
                                                    style={{
                                                        textAlign: 'left',
                                                        padding: '8px 10px',
                                                        borderBottom:
                                                            '1px solid var(--color-border)',
                                                        color: 'var(--color-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    Подразделение
                                                </th>
                                                <th
                                                    style={{
                                                        textAlign: 'right',
                                                        padding: '8px 10px',
                                                        borderBottom:
                                                            '1px solid var(--color-border)',
                                                        color: 'var(--color-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    Начислено
                                                </th>
                                                <th
                                                    style={{
                                                        textAlign: 'right',
                                                        padding: '8px 10px',
                                                        borderBottom:
                                                            '1px solid var(--color-border)',
                                                        color: 'var(--color-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    На руки
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.topEmployees.map((emp, index) => (
                                                <tr key={emp.employeeId}>
                                                    <td
                                                        style={{
                                                            padding: '8px 10px',
                                                            borderBottom:
                                                                '1px solid var(--color-border)',
                                                        }}
                                                    >
                                                        {index + 1}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding: '8px 10px',
                                                            borderBottom:
                                                                '1px solid var(--color-border)',
                                                        }}
                                                    >
                                                        {emp.fullName}
                                                    </td>
                                                    <td
                                                        className="mono"
                                                        style={{
                                                            padding: '8px 10px',
                                                            borderBottom:
                                                                '1px solid var(--color-border)',
                                                        }}
                                                    >
                                                        {emp.personnelNumber ?? '—'}
                                                    </td>
                                                    <td
                                                        style={{
                                                            padding: '8px 10px',
                                                            borderBottom:
                                                                '1px solid var(--color-border)',
                                                        }}
                                                    >
                                                        {emp.departmentName ?? '—'}
                                                    </td>
                                                    <td
                                                        className="mono"
                                                        style={{
                                                            padding: '8px 10px',
                                                            borderBottom:
                                                                '1px solid var(--color-border)',
                                                            textAlign: 'right',
                                                        }}
                                                    >
                                                        {formatMoneyFull(emp.gross)}
                                                    </td>
                                                    <td
                                                        className="mono"
                                                        style={{
                                                            padding: '8px 10px',
                                                            borderBottom:
                                                                '1px solid var(--color-border)',
                                                            textAlign: 'right',
                                                        }}
                                                    >
                                                        {formatMoneyFull(emp.net)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className={styles.emptyChart}>
                                    Нет данных за выбранный период
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </>
            )}
        </div>
    );
}
