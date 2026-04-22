import { clearApiCache } from "./apiCache";

const STORAGE_KEY = "copilot-obs-connection";

export interface ConnectionSettings {
  environmentUrl: string;
  tenantId: string;
  clientId: string;
  clientSecret: string;
}

export function getConnection(): ConnectionSettings | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed.environmentUrl && parsed.tenantId && parsed.clientId && parsed.clientSecret) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveConnection(settings: ConnectionSettings): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function clearConnection(): void {
  sessionStorage.removeItem(STORAGE_KEY);
  clearApiCache();
}

export function isConnected(): boolean {
  return getConnection() !== null;
}
