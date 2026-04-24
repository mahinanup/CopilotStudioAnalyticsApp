import type {
  Bot,
  ConversationTranscript,
  BotComponent,
  AiPluginOperation,
  AiEvent,
  AiModel,
  DashboardSummary,
  UsageMetrics,
} from "./types";
import { getConnection } from "./connectionStore";
import { getCached, setCache } from "./apiCache";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5208/api";

function getHeaders(): HeadersInit {
  const conn = getConnection();
  if (!conn) throw new Error("Not connected. Please configure your Dataverse connection.");
  return {
    "X-Dataverse-Url": conn.environmentUrl,
    "X-Dataverse-TenantId": conn.tenantId,
    "X-Dataverse-ClientId": conn.clientId,
    "X-Dataverse-ClientSecret": conn.clientSecret,
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: getHeaders() });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function cachedFetch<T>(cacheKey: string, url: string): Promise<T> {
  const cached = getCached<T>(cacheKey);
  if (cached !== null) return cached;
  const data = await fetchJson<T>(url);
  setCache(cacheKey, data);
  return data;
}

export const api = {
  getDashboardSummary: (days = 30) =>
    cachedFetch<DashboardSummary>(`dashboard:${days}`, `${API_BASE}/dashboard/summary?days=${days}`),

  getUsageMetrics: (days = 7, botId?: string) =>
    fetchJson<UsageMetrics>(`${API_BASE}/dashboard/usage-metrics?days=${days}${botId ? `&botId=${botId}` : ``}`),

  getBots: (top = 50) =>
    cachedFetch<Bot[]>(`bots:${top}`, `${API_BASE}/bots?top=${top}`),

  getConversations: (top = 1000, botId?: string) => {
    const params = new URLSearchParams({ top: top.toString() });
    if (botId) params.set("botId", botId);
    const key = `conversations:${top}:${botId ?? ""}`;
    return cachedFetch<{ items: ConversationTranscript[]; totalCount: number }>(key, `${API_BASE}/conversations?${params}`);
  },

  getConversationById: (id: string) =>
    fetchJson<ConversationTranscript>(`${API_BASE}/conversations/${id}`),

  searchConversationByNamePrefix: (prefix: string) =>
    fetchJson<ConversationTranscript>(`${API_BASE}/conversations/search-by-name?prefix=${encodeURIComponent(prefix)}`),

  getBotComponents: (top = 100, botId?: string) => {
    const params = new URLSearchParams({ top: top.toString() });
    if (botId) params.set("botId", botId);
    const key = `botcomponents:${top}:${botId ?? ""}`;
    return cachedFetch<BotComponent[]>(key, `${API_BASE}/botcomponents?${params}`);
  },

  getAiPluginOperations: (top = 100) =>
    cachedFetch<AiPluginOperation[]>(`aiplugins:${top}`, `${API_BASE}/aipluginoperations?top=${top}`),

  getAiEvents: (top = 100, botId?: string) => {
    const params = new URLSearchParams({ top: top.toString() });
    if (botId) params.set("botId", botId);
    const key = `aievents:${top}:${botId ?? ""}`;
    return cachedFetch<AiEvent[]>(key, `${API_BASE}/aievents?${params}`);
  },

  getAiModels: (top = 50) =>
    cachedFetch<AiModel[]>(`aimodels:${top}`, `${API_BASE}/aimodels?top=${top}`),
};
