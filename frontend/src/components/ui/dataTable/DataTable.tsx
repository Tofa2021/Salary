import { Key, ReactNode } from 'react';
import { Button } from '../button';
import styles from './DataTable.module.css';

export interface DataTableColumn<T> {
    key: string;
    header: ReactNode;
    align?: 'left' | 'center' | 'right';
    width?: string | number;
    className?: string;
    render: (row: T) => ReactNode;
}

export interface DataTablePagination {
    page: number;
    totalPages: number;
    totalElements: number;
    first?: boolean;
    last?: boolean;
    onPageChange: (nextPage: number) => void;
}

export interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    rowKey: (row: T) => Key;
    isLoading?: boolean;
    isError?: boolean;
    loadingText?: string;
    errorText?: string;
    emptyText?: string;
    minWidth?: number | string;
    pagination?: DataTablePagination;
}

export function DataTable<T>({
    columns,
    data,
    rowKey,
    isLoading = false,
    isError = false,
    loadingText = 'Загрузка данных...',
    errorText = 'Ошибка загрузки данных. Проверьте соединение с сервером.',
    emptyText = 'Записи не найдены',
    minWidth,
    pagination,
}: DataTableProps<T>) {
    const getAlignClass = (align?: 'left' | 'center' | 'right') => {
        if (align === 'right') return styles.alignRight;
        if (align === 'center') return styles.alignCenter;
        return undefined;
    };

    const isFirstPage = pagination ? (pagination.first ?? pagination.page <= 0) : true;
    const isLastPage = pagination
        ? (pagination.last ?? pagination.page >= pagination.totalPages - 1)
        : true;

    return (
        <div className={styles.card}>
            <div className={styles.tableWrap}>
                <table className={styles.table} style={minWidth ? { minWidth } : undefined}>
                    <thead>
                        <tr>
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    className={getAlignClass(col.align)}
                                    style={col.width ? { width: col.width } : undefined}
                                >
                                    {col.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={columns.length} className={styles.emptyState}>
                                    {loadingText}
                                </td>
                            </tr>
                        ) : isError ? (
                            <tr>
                                <td colSpan={columns.length} className={styles.emptyState}>
                                    {errorText}
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className={styles.emptyState}>
                                    {emptyText}
                                </td>
                            </tr>
                        ) : (
                            data.map((row) => (
                                <tr key={rowKey(row)}>
                                    {columns.map((col) => (
                                        <td
                                            key={col.key}
                                            className={[getAlignClass(col.align), col.className]
                                                .filter(Boolean)
                                                .join(' ')}
                                        >
                                            {col.render(row)}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {pagination && pagination.totalPages > 1 && (
                <div className={styles.pagination}>
                    <span>
                        Страница {pagination.page + 1} из {pagination.totalPages} (всего:{' '}
                        {pagination.totalElements})
                    </span>
                    <div className={styles.paginationBtns}>
                        <Button
                            size="sm"
                            variant="secondary"
                            disabled={isFirstPage}
                            onClick={() =>
                                pagination.onPageChange(Math.max(0, pagination.page - 1))
                            }
                        >
                            Назад
                        </Button>
                        <Button
                            size="sm"
                            variant="secondary"
                            disabled={isLastPage}
                            onClick={() => pagination.onPageChange(pagination.page + 1)}
                        >
                            Вперёд
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
