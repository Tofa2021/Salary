import { forwardRef, HTMLAttributes, ReactNode } from 'react';
import styles from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    padding?: 'none' | 'sm' | 'md' | 'lg';
    interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
    { padding = 'md', interactive, className, ...rest },
    ref
) {
    const classes = [
        styles.card,
        styles[`padding-${padding}`],
        interactive && styles.interactive,
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return <div ref={ref} className={classes} {...rest} />;
});

export interface CardHeaderProps {
    title: ReactNode;
    actions?: ReactNode;
    className?: string;
}

export function CardHeader({ title, actions, className }: CardHeaderProps) {
    return (
        <div className={[styles.header, className].filter(Boolean).join(' ')}>
            <h3 className={styles.headerTitle}>{title}</h3>
            {actions && <div className={styles.headerActions}>{actions}</div>}
        </div>
    );
}

export interface CardBodyProps {
    children: ReactNode;
    className?: string;
}

export function CardBody({ children, className }: CardBodyProps) {
    return <div className={[styles.body, className].filter(Boolean).join(' ')}>{children}</div>;
}

export interface CardFooterProps {
    children: ReactNode;
    className?: string;
}

export function CardFooter({ children, className }: CardFooterProps) {
    return <div className={[styles.footer, className].filter(Boolean).join(' ')}>{children}</div>;
}
