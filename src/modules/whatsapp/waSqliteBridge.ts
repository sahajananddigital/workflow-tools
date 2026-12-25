import { sqliteWorkspace } from '../../db/sqliteWorkspace';

const CAMPAIGN_SETTING_KEY = 'wa_campaign_state';

export const getContacts = (): Record<string, string>[] => {
    if (!sqliteWorkspace.isReady()) return [];
    return sqliteWorkspace.getWaContacts();
};

export const saveContacts = (contacts: Record<string, string>[]): void => {
    if (!sqliteWorkspace.isReady()) return;
    sqliteWorkspace.saveWaContacts(contacts);
};

export const clearContacts = (): void => {
    if (!sqliteWorkspace.isReady()) return;
    sqliteWorkspace.clearWaContacts();
};

export const saveCampaignState = (state: Record<string, unknown>): void => {
    if (!sqliteWorkspace.isReady()) return;
    sqliteWorkspace.saveSetting(CAMPAIGN_SETTING_KEY, JSON.stringify(state));
};

export const getCampaignState = (): Record<string, unknown> | null => {
    if (!sqliteWorkspace.isReady()) return null;
    const raw = sqliteWorkspace.getSetting(CAMPAIGN_SETTING_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as Record<string, unknown>;
    } catch {
        return null;
    }
};
