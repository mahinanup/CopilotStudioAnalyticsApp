import type {
  Bot,
  ConversationTranscript,
  BotComponent,
  AiPluginOperation,
  AiEvent,
  AiModel,
  DashboardSummary,
} from "./types";
import { getConnection } from "./connectionStore";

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

export const api = {
  getDashboardSummary: () =>
    fetchJson<DashboardSummary>(`${API_BASE}/dashboard/summary`),

  getBots: (top = 50) =>
    fetchJson<Bot[]>(`${API_BASE}/bots?top=${top}`),

  getConversations: (top = 100, botId?: string) => {
    const params = new URLSearchParams({ top: top.toString() });
    if (botId) params.set("botId", botId);
    return fetchJson<ConversationTranscript[]>(`${API_BASE}/conversations?${params}`);
  },

  getBotComponents: (top = 100, botId?: string) => {
    const params = new URLSearchParams({ top: top.toString() });
    if (botId) params.set("botId", botId);
    return fetchJson<BotComponent[]>(`${API_BASE}/botcomponents?${params}`);
  },

  getAiPluginOperations: (top = 100) =>
    fetchJson<AiPluginOperation[]>(`${API_BASE}/aipluginoperations?top=${top}`),

  getAiEvents: (top = 100, botId?: string) => {
    const params = new URLSearchParams({ top: top.toString() });
    if (botId) params.set("botId", botId);
    return fetchJson<AiEvent[]>(`${API_BASE}/aievents?${params}`);
  },

  getAiModels: (top = 50) =>
    fetchJson<AiModel[]>(`${API_BASE}/aimodels?top=${top}`),
};
