import { useEffect, useState } from 'react';
import {
    ThemeChoice,
    ResolvedTheme,
    applyTheme,
    getThemeChoice,
    getThemeChoiceSync,
    resolveTheme,
    setThemeChoice,
    watchSystemTheme,
} from '../lib/theme';

const NEXT: Record<ThemeChoice, ThemeChoice> = {
    light: 'dark',
    dark: 'system',
    system: 'light',
};

const LABEL: Record<ThemeChoice, string> = {
    light: 'Светлая',
    dark: 'Тёмная',
    system: 'Системная',
};

export function ThemeToggle() {
    const [choice, setChoice] = useState<ThemeChoice>(() => getThemeChoiceSync());
    const [resolved, setResolved] = useState<ResolvedTheme>(() =>
        resolveTheme(getThemeChoiceSync())
    );

    useEffect(() => {
        let cancelled = false;
        void getThemeChoice().then((c) => {
            if (cancelled) return;
            setChoice(c);
            setResolved(applyTheme(c));
        });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (choice !== 'system') return;
        return watchSystemTheme((system) => {
            document.documentElement.dataset.theme = system;
            setResolved(system);
        });
    }, [choice]);

    async function handleClick() {
        const next = NEXT[choice];
        setChoice(next);
        const r = await setThemeChoice(next);
        setResolved(r);
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            aria-label={`Тема: ${LABEL[choice]}. Нажмите, чтобы переключить.`}
            title={`Тема: ${LABEL[choice]}`}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: 'var(--text-sm)',
                transition: 'background-color var(--duration-fast) var(--ease-in-out)',
            }}
        >
            <span aria-hidden="true">{resolved === 'dark' ? '☾' : '☀'}</span>
            <span>{LABEL[choice]}</span>
        </button>
    );
}
