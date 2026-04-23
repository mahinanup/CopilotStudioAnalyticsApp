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
  aiModelId?: string;
  aiModelName?: string;
  consumptionSource?: string;
  dataInfo?: string;
  dataType?: string;
  eventData?: string;
  output?: string;
  dataInfoFile?: string;
  outputFile?: string;
  createdOn?: string;
  processingStatus?: number;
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
  botId: string;
  botName: string;
  count: number;
}

export interface HourlyUsage {
  hour: number;
  count: number;
  byBot: Record<string, number>;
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
  avgConversationsPerDay: number;
  conversationGrowthPercent: number;
  activeBots: number;
  dormantBots: number;
  peakUsageHours: HourlyUsage[];
}

export interface UsageMetrics {
  totalConversations: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  classicAnswers: number;
  generativeAnswers: number;
  agentActions: number;
  classicCredits: number;
  generativeCredits: number;
  agentActionCredits: number;
  totalCredits: number;
}
