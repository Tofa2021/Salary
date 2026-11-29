import { applyTheme, getThemeChoice, getThemeChoiceSync } from './theme';

export function initTheme(): void {
    applyTheme(getThemeChoiceSync());

    void getThemeChoice().then((choice) => {
        const current = getThemeChoiceSync();
        if (choice !== current) {
            applyTheme(choice);
        }
    });
}
