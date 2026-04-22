namespace CopilotObservability.Api.Models;

public class ConversationTranscript
{
    public string Id { get; set; } = string.Empty;
    public string? BotId { get; set; }
    public string? BotName { get; set; }
    public string? Channel { get; set; }
    public string? ConversationId { get; set; }
    public string? Content { get; set; }
    public DateTime? ConversationStartTime { get; set; }
    public DateTime? CreatedOn { get; set; }
    public string? SchemaName { get; set; }
    public string? Metadata { get; set; }
}
