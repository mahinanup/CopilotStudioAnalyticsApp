export interface Bot {
  id: string;
  name: string;
  description?: string;
  schemaName?: string;
  language?: string;
  status?: string;
  createdOn?: string;
  modifiedOn?: string;
  owner?: string;
  isManaged?: boolean;
}

export interface ConversationTranscript {
  id: string;
  botId?: string;
  botName?: string;
  channel?: string;
  conversationId?: string;
  content?: string;
  conversationStartTime?: string;
  createdOn?: string;
  schemaName?: string;
  metadata?: string;
}

export interface BotComponent {
  id: string;
  name?: string;
  schemaName?: string;
  componentType?: string;
  botId?: string;
  description?: string;
  createdOn?: string;
  modifiedOn?: string;
  data?: string;
}

export interface AiPluginOperation {
  id: string;
  name?: string;
  operationType?: string;
  description?: string;
  aiPluginId?: string;
  entity?: string;
  createdOn?: string;
  modifiedOn?: string;
  status?: number;
}

export interface AiEvent {
  id: string;
  name?: string;
  eventType?: string;
  botId?: string;
  conversationId?: string;
  data?: string;
  createdOn?: string;
  statusCode?: number;
}

export interface AiModel {
  id: string;
  name?: string;
  modelType?: string;
  description?: string;
  createdOn?: string;
  modifiedOn?: string;
  status?: number;
  owner?: string;
  isManaged?: boolean;
  templateId?: string;
}

export interface ConversationTrend {
  date: string;
  count: number;
}

export interface BotConversationCount {
  botName: string;
  count: number;
}

export interface DashboardSummary {
  totalBots: number;
  totalConversations: number;
  totalAiModels: number;
  totalAiEvents: number;
  totalBotComponents: number;
  totalAiPluginOperations: number;
  conversationTrends: ConversationTrend[];
  botConversationCounts: BotConversationCount[];
}
