namespace CopilotObservability.Api.Models;

public class DashboardSummary
{
    public int TotalBots { get; set; }
    public int TotalConversations { get; set; }
    public int TotalAiModels { get; set; }
    public int TotalAiEvents { get; set; }
    public int TotalBotComponents { get; set; }
    public int TotalAiPluginOperations { get; set; }
    public List<ConversationTrend> ConversationTrends { get; set; } = [];
    public List<BotConversationCount> BotConversationCounts { get; set; } = [];
}

public class ConversationTrend
{
    public string Date { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class BotConversationCount
{
    public string BotName { get; set; } = string.Empty;
    public int Count { get; set; }
}
