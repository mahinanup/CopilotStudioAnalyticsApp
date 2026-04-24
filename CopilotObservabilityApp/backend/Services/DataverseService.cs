using System.Net.Http.Headers;
using System.Text.Json;
using CopilotObservability.Api.Configuration;
using CopilotObservability.Api.Models;
using Microsoft.Identity.Client;

namespace CopilotObservability.Api.Services;

public interface IDataverseService
{
    Task<List<Bot>> GetBotsAsync(DataverseSettings creds, int top = 50);
    Task<(List<ConversationTranscript> Items, int TotalCount)> GetConversationTranscriptsAsync(DataverseSettings creds, int top = 1000, string? botId = null);
    Task<ConversationTranscript?> GetConversationByIdAsync(DataverseSettings creds, string id);
    Task<List<BotComponent>> GetBotComponentsAsync(DataverseSettings creds, int top = 100, string? botId = null);
    Task<List<AiPluginOperation>> GetAiPluginOperationsAsync(DataverseSettings creds, int top = 100);
    Task<List<AiEvent>> GetAiEventsAsync(DataverseSettings creds, int top = 100, string? botId = null);
    Task<List<AiModel>> GetAiModelsAsync(DataverseSettings creds, int top = 50);
    Task<DashboardSummary> GetDashboardSummaryAsync(DataverseSettings creds, int trendDays = 30);
    Task<UsageMetrics> GetUsageMetricsAsync(DataverseSettings creds, int days = 7, string? botId = null);
    Task<ConversationTranscript?> FindConversationByNamePrefixAsync(DataverseSettings creds, string namePrefix);
}

public class DataverseService(IHttpClientFactory httpClientFactory, ILogger<DataverseService> logger) : IDataverseService
{
    private async Task<string> GetAccessTokenAsync(DataverseSettings creds)
    {
        var msalClient = ConfidentialClientApplicationBuilder
            .Create(creds.ClientId)
            .WithClientSecret(creds.ClientSecret)
            .WithAuthority(new Uri($"https://login.microsoftonline.com/{creds.TenantId}"))
            .Build();

        var scope = $"{creds.EnvironmentUrl.TrimEnd('/')}/.default";
        var result = await msalClient.AcquireTokenForClient(new[] { scope }).ExecuteAsync();
        return result.AccessToken;
    }

    private async Task<JsonElement> QueryDataverseAsync(DataverseSettings creds, string query, string? token = null)
    {
        token ??= await GetAccessTokenAsync(creds);
        var client = httpClientFactory.CreateClient();
        client.BaseAddress = new Uri($"{creds.EnvironmentUrl.TrimEnd('/')}/api/data/v9.2/");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        client.DefaultRequestHeaders.Accept.Clear();
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.Add("OData-MaxVersion", "4.0");
        client.DefaultRequestHeaders.Add("OData-Version", "4.0");
        client.DefaultRequestHeaders.Add("Prefer", "odata.include-annotations=\"*\"");

        var response = await client.GetAsync(query);
        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync();
            logger.LogWarning("Dataverse query failed: {StatusCode} — {Query}\n{Body}", response.StatusCode, query, errorBody);
        }
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json);
    }

    private static int GetODataCount(JsonElement data)
    {
        if (data.ValueKind == JsonValueKind.Undefined || data.ValueKind == JsonValueKind.Null)
            return 0;
        if (data.TryGetProperty("@odata.count", out var countProp) && countProp.ValueKind == JsonValueKind.Number)
            return countProp.GetInt32();
        if (data.TryGetProperty("value", out var vals))
            return vals.GetArrayLength();
        return 0;
    }

    public async Task<List<Bot>> GetBotsAsync(DataverseSettings creds, int top = 50)
    {
        try
        {
            var data = await QueryDataverseAsync(creds,
                $"bots?$select=botid,name,schemaname,statuscode,ismanaged,_ownerid_value,createdon,modifiedon" +
                $"&$top={top}&$orderby=createdon desc");

            return ParseBots(data);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching bots from Dataverse");
            return [];
        }
    }

    public async Task<(List<ConversationTranscript> Items, int TotalCount)> GetConversationTranscriptsAsync(DataverseSettings creds, int top = 1000, string? botId = null)
    {
        try
        {
            var filter = string.IsNullOrEmpty(botId) ? "" : $"&$filter=_bot_conversationtranscriptid_value eq '{botId}'";
            var data = await QueryDataverseAsync(creds,
                $"conversationtranscripts?$count=true&$select=conversationtranscriptid,_bot_conversationtranscriptid_value,schematype,name,conversationstarttime,createdon" +
                $"&$top={top}&$orderby=createdon desc{filter}");

            var items = ParseConversationTranscripts(data);
            var totalCount = GetODataCount(data);
            return (items, totalCount);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching conversation transcripts from Dataverse");
            return ([], 0);
        }
    }

    public async Task<ConversationTranscript?> GetConversationByIdAsync(DataverseSettings creds, string id)
    {
        try
        {
            var data = await QueryDataverseAsync(creds,
                $"conversationtranscripts({id})");

            var botId = data.GetStringOrDefault("_bot_conversationtranscriptid_value");
            var botName = data.GetFormattedValue("_bot_conversationtranscriptid_value");
            var channel = data.GetFormattedValue("schematype")
                ?? data.GetStringOrDefault("schematype");

            return new ConversationTranscript
            {
                Id = data.GetStringOrDefault("conversationtranscriptid"),
                BotId = botId,
                BotName = botName,
                Channel = channel,
                ConversationId = data.GetStringOrDefault("conversationid"),
                Content = data.GetStringOrDefault("content"),
                SchemaName = data.GetStringOrDefault("name"),
                ConversationStartTime = data.GetDateTimeOrDefault("conversationstarttime"),
                CreatedOn = data.GetDateTimeOrDefault("createdon"),
            };
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching conversation {Id} from Dataverse", id);
            return null;
        }
    }

    public async Task<ConversationTranscript?> FindConversationByNamePrefixAsync(DataverseSettings creds, string namePrefix)
    {
        try
        {
            // Escape single quotes for OData string literal, then URL-encode only the value
            var odataValue = Uri.EscapeDataString(namePrefix.Replace("'", "''"));

            var data = await QueryDataverseAsync(creds,
                $"conversationtranscripts?$filter=startswith(name,'{odataValue}')" +
                $"&$select=conversationtranscriptid,name,_bot_conversationtranscriptid_value,conversationstarttime,createdon" +
                $"&$top=1&$orderby=createdon desc");

            var items = ParseConversationTranscripts(data);
            if (items.Count > 0)
                return items[0];

            // Fallback: try contains in case name format differs
            logger.LogInformation("startswith found 0 results for prefix '{Prefix}', trying contains", namePrefix);
            data = await QueryDataverseAsync(creds,
                $"conversationtranscripts?$filter=contains(name,'{odataValue}')" +
                $"&$select=conversationtranscriptid,name,_bot_conversationtranscriptid_value,conversationstarttime,createdon" +
                $"&$top=1&$orderby=createdon desc");

            items = ParseConversationTranscripts(data);
            return items.FirstOrDefault();
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error finding conversation by name prefix {Prefix}", namePrefix);
            return null;
        }
    }

    public async Task<List<BotComponent>> GetBotComponentsAsync(DataverseSettings creds, int top = 100, string? botId = null)
    {
        try
        {
            var filter = string.IsNullOrEmpty(botId) ? "" : $"&$filter=_parentbotid_value eq '{botId}'";
            var data = await QueryDataverseAsync(creds,
                $"botcomponents?$select=botcomponentid,name,schemaname,componenttype,description,createdon,modifiedon" +
                $"&$top={top}&$orderby=createdon desc{filter}");

            return ParseBotComponents(data);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching bot components from Dataverse");
            return [];
        }
    }

    public async Task<List<AiPluginOperation>> GetAiPluginOperationsAsync(DataverseSettings creds, int top = 100)
    {
        try
        {
            var data = await QueryDataverseAsync(creds,
                $"aipluginoperations?$select=aipluginoperationid,name,operationid,description,entity,createdon,modifiedon,statuscode" +
                $"&$top={top}&$orderby=createdon desc");

            return ParseAiPluginOperations(data);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching AI plugin operations from Dataverse");
            return [];
        }
    }

    public async Task<List<AiEvent>> GetAiEventsAsync(DataverseSettings creds, int top = 100, string? botId = null)
    {
        try
        {
            var data = await QueryDataverseAsync(creds,
                $"msdyn_aievents?$select=msdyn_aieventid,_msdyn_aimodelid_value,msdyn_consumptionsource,msdyn_datainfo,msdyn_datatype,msdyn_eventdata,msdyn_output,msdyn_datainfofile,msdyn_outputfile,createdon,msdyn_processingstatus" +
                $"&$top={top}&$orderby=createdon desc");

            return ParseAiEvents(data);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching AI events from Dataverse");
            return [];
        }
    }

    public async Task<List<AiModel>> GetAiModelsAsync(DataverseSettings creds, int top = 50)
    {
        try
        {
            var data = await QueryDataverseAsync(creds,
                $"msdyn_aimodels?$select=msdyn_aimodelid,msdyn_name,ismanaged,_ownerid_value,_msdyn_templateid_value,createdon,modifiedon" +
                $"&$top={top}&$orderby=createdon desc");

            return ParseAiModels(data);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error fetching AI models from Dataverse");
            return [];
        }
    }

    public async Task<DashboardSummary> GetDashboardSummaryAsync(DataverseSettings creds, int trendDays = 30)
    {
        // Get one token and reuse across all queries
        var token = await GetAccessTokenAsync(creds);

        // Safe query helper: returns default JsonElement on failure (table may not exist)
        async Task<JsonElement> SafeQueryAsync(string query)
        {
            try { return await QueryDataverseAsync(creds, query, token); }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Dashboard query failed: {Query}", query);
                return default;
            }
        }

        // Fetch bots with names (for bot conversation counts mapping) + count
        var botsTask = SafeQueryAsync("bots?$count=true&$select=botid,name&$top=500");
        var modelsCountTask = SafeQueryAsync("msdyn_aimodels?$count=true&$top=1&$select=msdyn_aimodelid");
        var eventsCountTask = SafeQueryAsync("msdyn_aievents?$count=true&$top=1&$select=msdyn_aieventid");
        var componentsCountTask = SafeQueryAsync("botcomponents?$count=true&$top=1&$select=botcomponentid");
        var pluginsCountTask = SafeQueryAsync("aipluginoperations?$count=true&$top=1&$select=aipluginoperationid");

        // Dashboard needs dates + bot lookup GUID — use $select to exclude heavy content/metadata blobs
        var fetchTop = trendDays <= 30 ? 1000 : trendDays <= 60 ? 3000 : 5000;
        var transcriptsTask = SafeQueryAsync(
            $"conversationtranscripts?$select=conversationtranscriptid,createdon,name,conversationstarttime,schematype,_bot_conversationtranscriptid_value&$top={fetchTop}&$orderby=createdon desc");

        await Task.WhenAll(botsTask, modelsCountTask, eventsCountTask, componentsCountTask, pluginsCountTask, transcriptsTask);

        // Build bot ID → name lookup from bots data
        var botsData = await botsTask;
        var botNameMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        if (botsData.ValueKind != JsonValueKind.Undefined && botsData.TryGetProperty("value", out var botValues))
        {
            foreach (var bot in botValues.EnumerateArray())
            {
                var id = bot.GetStringOrDefault("botid");
                var name = bot.GetStringOrDefault("name");
                if (!string.IsNullOrEmpty(id) && !string.IsNullOrEmpty(name))
                    botNameMap[id] = name;
            }
        }

        var transcriptsData = await transcriptsTask;
        var transcripts = transcriptsData.ValueKind != JsonValueKind.Undefined
            ? ParseConversationTranscripts(transcriptsData)
            : new List<ConversationTranscript>();

        // Map bot names from the lookup (since $select strips FormattedValue annotations)
        foreach (var t in transcripts)
        {
            if (string.IsNullOrEmpty(t.BotName) && !string.IsNullOrEmpty(t.BotId) && botNameMap.TryGetValue(t.BotId, out var name))
                t.BotName = name;
        }

        // Build conversation trends (based on requested period)
        var trends = transcripts
            .Where(t => t.CreatedOn.HasValue && t.CreatedOn.Value >= DateTime.UtcNow.AddDays(-trendDays))
            .GroupBy(t => t.CreatedOn!.Value.ToString("yyyy-MM-dd"))
            .Select(g => new ConversationTrend { Date = g.Key, Count = g.Count() })
            .OrderBy(t => t.Date)
            .ToList();

        // Build bot conversation counts
        var botCounts = transcripts
            .Where(t => !string.IsNullOrEmpty(t.BotName))
            .GroupBy(t => new { t.BotId, t.BotName })
            .Select(g => new BotConversationCount { BotId = g.Key.BotId ?? "", BotName = g.Key.BotName!, Count = g.Count() })
            .OrderByDescending(b => b.Count)
            .Take(10)
            .ToList();

        // --- New business metrics ---

        // Avg conversations per day (last 30 days)
        var last30 = transcripts
            .Where(t => t.CreatedOn.HasValue && t.CreatedOn.Value >= DateTime.UtcNow.AddDays(-30))
            .ToList();
        var daysWithData = last30
            .GroupBy(t => t.CreatedOn!.Value.Date)
            .Count();
        var avgPerDay = daysWithData > 0 ? Math.Round((double)last30.Count / 30, 1) : 0;

        // Conversation volume growth: this week vs last week
        var now = DateTime.UtcNow;
        var thisWeekStart = now.AddDays(-7);
        var lastWeekStart = now.AddDays(-14);
        var thisWeekCount = transcripts.Count(t => t.CreatedOn.HasValue && t.CreatedOn.Value >= thisWeekStart);
        var lastWeekCount = transcripts.Count(t => t.CreatedOn.HasValue && t.CreatedOn.Value >= lastWeekStart && t.CreatedOn.Value < thisWeekStart);
        var growthPercent = lastWeekCount > 0
            ? Math.Round((double)(thisWeekCount - lastWeekCount) / lastWeekCount * 100, 1)
            : (thisWeekCount > 0 ? 100.0 : 0.0);

        // Bot activity status: active (had conversations in last 7 days) vs dormant
        var activeBotIds = transcripts
            .Where(t => t.CreatedOn.HasValue && t.CreatedOn.Value >= DateTime.UtcNow.AddDays(-7) && !string.IsNullOrEmpty(t.BotId))
            .Select(t => t.BotId!)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var totalBotCount = botNameMap.Count;
        var activeBots = activeBotIds.Count;
        var dormantBots = Math.Max(0, totalBotCount - activeBots);

        // Peak usage hours (last 30 days) — conversations by hour of day, with per-bot breakdown
        var hourlyUsage = Enumerable.Range(0, 24)
            .Select(h =>
            {
                var hourTranscripts = last30.Where(t => t.CreatedOn!.Value.Hour == h).ToList();
                return new HourlyUsage
                {
                    Hour = h,
                    Count = hourTranscripts.Count,
                    ByBot = hourTranscripts
                        .Where(t => !string.IsNullOrEmpty(t.BotName))
                        .GroupBy(t => t.BotName!)
                        .ToDictionary(g => g.Key, g => g.Count())
                };
            })
            .ToList();

        return new DashboardSummary
        {
            TotalBots = GetODataCount(await botsTask),
            TotalConversations = transcripts.Count > 0 ? transcripts.Count : GetODataCount(transcriptsData),
            TotalAiModels = GetODataCount(await modelsCountTask),
            TotalAiEvents = GetODataCount(await eventsCountTask),
            TotalBotComponents = GetODataCount(await componentsCountTask),
            TotalAiPluginOperations = GetODataCount(await pluginsCountTask),
            ConversationTrends = trends,
            BotConversationCounts = botCounts,
            AvgConversationsPerDay = avgPerDay,
            ConversationGrowthPercent = growthPercent,
            ActiveBots = activeBots,
            DormantBots = dormantBots,
            PeakUsageHours = hourlyUsage
        };
    }

    public async Task<UsageMetrics> GetUsageMetricsAsync(DataverseSettings creds, int days = 7, string? botId = null)
    {
        try
        {
            var token = await GetAccessTokenAsync(creds);
            var top = days <= 7 ? 500 : days <= 30 ? 1500 : 3000;
            var cutoff = DateTime.UtcNow.AddDays(-days).ToString("yyyy-MM-ddTHH:mm:ssZ");
            var selectFields = "conversationtranscriptid,content,createdon,_bot_conversationtranscriptid_value";
            var data = await QueryDataverseAsync(creds,
                $"conversationtranscripts?$select={selectFields}&$filter=createdon ge {cutoff}&$top={top}&$orderby=createdon desc",
                token);

            var metrics = new UsageMetrics();
            if (data.ValueKind == JsonValueKind.Undefined || !data.TryGetProperty("value", out var values))
                return metrics;

            foreach (var item in values.EnumerateArray())
            {
                // Filter by bot if specified
                if (!string.IsNullOrEmpty(botId))
                {
                    var itemBotId = item.GetStringOrDefault("_bot_conversationtranscriptid_value");
                    if (!string.Equals(itemBotId, botId, StringComparison.OrdinalIgnoreCase))
                        continue;
                }

                var content = item.GetStringOrDefault("content");
                if (string.IsNullOrEmpty(content)) continue;

                JsonElement parsed;
                try { parsed = JsonSerializer.Deserialize<JsonElement>(content); }
                catch { continue; }

                if (!parsed.TryGetProperty("activities", out var activities)) continue;

                metrics.TotalConversations++;

                var hasOrchestration = false;
                var botMessageCount = 0;
                var agentActionCount = 0;

                foreach (var activity in activities.EnumerateArray())
                {
                    var type = activity.GetStringOrDefault("type");
                    var name = activity.GetStringOrDefault("name");

                    if (type == "message")
                    {
                        var text = activity.GetStringOrDefault("text");
                        var textLen = text?.Length ?? 0;
                        var tokenEstimate = (int)Math.Ceiling(textLen / 4.0);

                        // Check if bot (role == 0) or user
                        var isBotMessage = false;
                        if (activity.TryGetProperty("from", out var from) &&
                            from.TryGetProperty("role", out var role) &&
                            role.ValueKind == JsonValueKind.Number && role.GetInt32() == 0)
                        {
                            isBotMessage = true;
                        }

                        if (isBotMessage)
                        {
                            metrics.OutputTokens += tokenEstimate;
                            botMessageCount++;
                        }
                        else
                        {
                            metrics.InputTokens += tokenEstimate;
                        }
                    }
                    else if (type == "event")
                    {
                        if (name == "DynamicPlanStepTriggered" || name == "ConnectedAgentInitializeTraceData")
                        {
                            hasOrchestration = true;
                            agentActionCount++;
                        }
                        else if ((name ?? "").Contains("generative", StringComparison.OrdinalIgnoreCase))
                        {
                            hasOrchestration = true;
                        }
                    }
                }

                // Credit calculation (same logic as frontend)
                if (hasOrchestration)
                    metrics.GenerativeAnswers += botMessageCount;
                else
                    metrics.ClassicAnswers += botMessageCount;

                metrics.AgentActions += agentActionCount;
            }

            metrics.TotalTokens = metrics.InputTokens + metrics.OutputTokens;
            metrics.ClassicCredits = metrics.ClassicAnswers * 1;
            metrics.GenerativeCredits = metrics.GenerativeAnswers * 2;
            metrics.AgentActionCredits = metrics.AgentActions * 5;
            metrics.TotalCredits = metrics.ClassicCredits + metrics.GenerativeCredits + metrics.AgentActionCredits;

            return metrics;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Error computing usage metrics");
            return new UsageMetrics();
        }
    }

    #region Parsers

    private static List<Bot> ParseBots(JsonElement data)
    {
        var results = new List<Bot>();
        if (data.TryGetProperty("value", out var values))
        {
            foreach (var item in values.EnumerateArray())
            {
                results.Add(new Bot
                {
                    Id = item.GetStringOrDefault("botid"),
                    Name = item.GetStringOrDefault("name"),
                    SchemaName = item.GetStringOrDefault("schemaname"),
                    Language = item.GetStringOrDefault("language"),
                    Status = item.GetFormattedValue("statuscode"),
                    CreatedOn = item.GetDateTimeOrDefault("createdon"),
                    ModifiedOn = item.GetDateTimeOrDefault("modifiedon"),
                    Owner = item.GetFormattedValue("_ownerid_value")
                        ?? item.GetStringOrDefault("_ownerid_value"),
                    IsManaged = item.TryGetProperty("ismanaged", out var mgd) && mgd.ValueKind == JsonValueKind.True
                });
            }
        }
        return results;
    }

    private static List<ConversationTranscript> ParseConversationTranscripts(JsonElement data)
    {
        var results = new List<ConversationTranscript>();
        if (data.TryGetProperty("value", out var values))
        {
            foreach (var item in values.EnumerateArray())
            {
                var botId = item.GetStringOrDefault("_bot_conversationtranscriptid_value");
                var botName = item.GetFormattedValue("_bot_conversationtranscriptid_value");
                var channel = item.GetFormattedValue("schematype")
                    ?? item.GetStringOrDefault("schematype");

                results.Add(new ConversationTranscript
                {
                    Id = item.GetStringOrDefault("conversationtranscriptid"),
                    BotId = botId,
                    BotName = botName,
                    Channel = channel,
                    ConversationId = item.GetStringOrDefault("conversationid"),
                    SchemaName = item.GetStringOrDefault("name"),
                    ConversationStartTime = item.GetDateTimeOrDefault("conversationstarttime"),
                    CreatedOn = item.GetDateTimeOrDefault("createdon"),
                });
            }
        }
        return results;
    }

    private static List<BotComponent> ParseBotComponents(JsonElement data)
    {
        var results = new List<BotComponent>();
        if (data.TryGetProperty("value", out var values))
        {
            foreach (var item in values.EnumerateArray())
            {
                results.Add(new BotComponent
                {
                    Id = item.GetStringOrDefault("botcomponentid"),
                    Name = item.GetStringOrDefault("name"),
                    SchemaName = item.GetStringOrDefault("schemaname"),
                    ComponentType = item.GetFormattedValue("componenttype"),
                    BotId = item.GetStringOrDefault("_botid_value"),
                    Description = item.GetStringOrDefault("description"),
                    CreatedOn = item.GetDateTimeOrDefault("createdon"),
                    ModifiedOn = item.GetDateTimeOrDefault("modifiedon")
                });
            }
        }
        return results;
    }

    private static List<AiPluginOperation> ParseAiPluginOperations(JsonElement data)
    {
        var results = new List<AiPluginOperation>();
        if (data.TryGetProperty("value", out var values))
        {
            foreach (var item in values.EnumerateArray())
            {
                results.Add(new AiPluginOperation
                {
                    Id = item.GetStringOrDefault("aipluginoperationid"),
                    Name = item.GetStringOrDefault("name"),
                    OperationType = item.GetStringOrDefault("operationid"),
                    Description = item.GetStringOrDefault("description"),
                    AiPluginId = item.GetStringOrDefault("_aipluginid_value"),
                    Entity = item.GetStringOrDefault("entity"),
                    CreatedOn = item.GetDateTimeOrDefault("createdon"),
                    ModifiedOn = item.GetDateTimeOrDefault("modifiedon"),
                    Status = item.GetIntOrDefault("statuscode")
                });
            }
        }
        return results;
    }

    private static List<AiEvent> ParseAiEvents(JsonElement data)
    {
        var results = new List<AiEvent>();
        if (data.TryGetProperty("value", out var values))
        {
            foreach (var item in values.EnumerateArray())
            {
                results.Add(new AiEvent
                {
                    Id = item.GetStringOrDefault("msdyn_aieventid"),
                    AiModelId = item.GetStringOrDefault("_msdyn_aimodelid_value"),
                    AiModelName = item.GetFormattedValue("_msdyn_aimodelid_value") ?? item.GetStringOrDefault("_msdyn_aimodelid_value"),
                    ConsumptionSource = item.GetStringOrDefault("msdyn_consumptionsource"),
                    DataInfo = item.GetStringOrDefault("msdyn_datainfo"),
                    DataType = item.GetStringOrDefault("msdyn_datatype"),
                    EventData = item.GetStringOrDefault("msdyn_eventdata"),
                    Output = item.GetStringOrDefault("msdyn_output"),
                    DataInfoFile = item.GetStringOrDefault("msdyn_datainfofile"),
                    OutputFile = item.GetStringOrDefault("msdyn_outputfile"),
                    CreatedOn = item.GetDateTimeOrDefault("createdon"),
                    ProcessingStatus = item.GetIntOrDefault("msdyn_processingstatus")
                });
            }
        }
        return results;
    }

    private static List<AiModel> ParseAiModels(JsonElement data)
    {
        var results = new List<AiModel>();
        if (data.TryGetProperty("value", out var values))
        {
            foreach (var item in values.EnumerateArray())
            {
                results.Add(new AiModel
                {
                    Id = item.GetStringOrDefault("msdyn_aimodelid"),
                    Name = item.GetStringOrDefault("msdyn_name"),
                    ModelType = item.GetStringOrDefault("msdyn_modelcreationcontext"),
                    CreatedOn = item.GetDateTimeOrDefault("createdon"),
                    ModifiedOn = item.GetDateTimeOrDefault("modifiedon"),
                    Status = item.GetIntOrDefault("statuscode"),
                    Owner = item.GetFormattedValue("_ownerid_value")
                        ?? item.GetStringOrDefault("_ownerid_value"),
                    IsManaged = item.TryGetProperty("ismanaged", out var mgd) && mgd.ValueKind == JsonValueKind.True,
                    TemplateId = item.GetFormattedValue("_msdyn_templateid_value")
                        ?? item.GetStringOrDefault("_msdyn_templateid_value")
                });
            }
        }
        return results;
    }

    #endregion
}

internal static class JsonElementExtensions
{
    public static string GetStringOrDefault(this JsonElement element, string propertyName)
    {
        if (element.TryGetProperty(propertyName, out var prop) && prop.ValueKind == JsonValueKind.String)
            return prop.GetString() ?? string.Empty;
        return string.Empty;
    }

    public static DateTime? GetDateTimeOrDefault(this JsonElement element, string propertyName)
    {
        if (element.TryGetProperty(propertyName, out var prop) && prop.ValueKind == JsonValueKind.String)
        {
            if (DateTime.TryParse(prop.GetString(), out var dt))
                return dt;
        }
        return null;
    }

    public static int? GetIntOrDefault(this JsonElement element, string propertyName)
    {
        if (element.TryGetProperty(propertyName, out var prop))
        {
            if (prop.ValueKind == JsonValueKind.Number)
                return prop.GetInt32();
        }
        return null;
    }

    public static string? GetFormattedValue(this JsonElement element, string propertyName)
    {
        var formattedKey = $"{propertyName}@OData.Community.Display.V1.FormattedValue";
        if (element.TryGetProperty(formattedKey, out var prop) && prop.ValueKind == JsonValueKind.String)
            return prop.GetString();
        return null;
    }
}
