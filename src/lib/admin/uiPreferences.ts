export type AdminUiPreferences = {
  sidebarWidth: number;
  sidebarCollapsed: boolean;
};

const STORAGE_KEY = 'admin-ui-preferences';

export const DEFAULT_ADMIN_UI_PREFERENCES: AdminUiPreferences = {
  sidebarWidth: 280,
  sidebarCollapsed: false,
};

export function readAdminUiPreferences(): AdminUiPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_ADMIN_UI_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_ADMIN_UI_PREFERENCES;
    }

    const parsed = JSON.parse(raw) as Partial<AdminUiPreferences>;

    return {
      sidebarWidth:
        typeof parsed.sidebarWidth === 'number'
          ? parsed.sidebarWidth
          : DEFAULT_ADMIN_UI_PREFERENCES.sidebarWidth,
      sidebarCollapsed:
        typeof parsed.sidebarCollapsed === 'boolean'
          ? parsed.sidebarCollapsed
          : DEFAULT_ADMIN_UI_PREFERENCES.sidebarCollapsed,
    };
  } catch {
    return DEFAULT_ADMIN_UI_PREFERENCES;
  }
}

export function writeAdminUiPreferences(preferences: AdminUiPreferences): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Ignore storage write failures (private mode, quota issues).
  }
}
