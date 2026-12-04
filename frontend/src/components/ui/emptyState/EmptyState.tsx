import { ReactNode } from 'react';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    className?: string;
}

export function EmptyState({ icon, title, description, actions, className }: EmptyStateProps) {
    return (
        <div className={[styles.wrapper, className].filter(Boolean).join(' ')}>
            {icon && <div className={styles.icon}>{icon}</div>}
            <div className={styles.title}>{title}</div>
            {description && <div className={styles.description}>{description}</div>}
            {actions && <div className={styles.actions}>{actions}</div>}
        </div>
    );
}
