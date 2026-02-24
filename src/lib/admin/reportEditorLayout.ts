export type ReportEditorLayoutPrefs = {
    leftPaneWidth: number;
};

const STORAGE_KEY = 'admin:report-editor-layout';
const DEFAULT_LEFT_PANE_WIDTH = 360;
const MIN_LEFT_PANE_WIDTH = 280;
const MAX_LEFT_PANE_WIDTH = 620;
const MIN_RIGHT_PANE_WIDTH = 420;

function getDefaultPrefs(): ReportEditorLayoutPrefs {
    return { leftPaneWidth: DEFAULT_LEFT_PANE_WIDTH };
}

export function clampLeftPaneWidth(width: number, containerWidth?: number): number {
    const nextWidth = Number.isFinite(width) ? width : DEFAULT_LEFT_PANE_WIDTH;

    const maxFromContainer =
        typeof containerWidth === 'number' && Number.isFinite(containerWidth)
            ? Math.max(MIN_LEFT_PANE_WIDTH, containerWidth - MIN_RIGHT_PANE_WIDTH)
            : MAX_LEFT_PANE_WIDTH;

    const upperBound = Math.max(MIN_LEFT_PANE_WIDTH, Math.min(MAX_LEFT_PANE_WIDTH, maxFromContainer));

    return Math.min(Math.max(nextWidth, MIN_LEFT_PANE_WIDTH), upperBound);
}

export function readReportEditorLayoutPrefs(): ReportEditorLayoutPrefs {
    if (typeof window === 'undefined') {
        return getDefaultPrefs();
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return getDefaultPrefs();
        }

        const parsed = JSON.parse(raw) as Partial<ReportEditorLayoutPrefs>;
        return {
            leftPaneWidth: clampLeftPaneWidth(Number(parsed.leftPaneWidth)),
        };
    } catch {
        return getDefaultPrefs();
    }
}

export function writeReportEditorLayoutPrefs(prefs: ReportEditorLayoutPrefs): void {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        const nextPrefs: ReportEditorLayoutPrefs = {
            leftPaneWidth: clampLeftPaneWidth(prefs.leftPaneWidth),
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
        // Ignore storage errors (privacy mode/quota/etc.) to keep editor usable.
    }
}
