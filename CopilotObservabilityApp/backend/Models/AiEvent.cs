namespace CopilotObservability.Api.Models;

public class AiEvent
{
    public string Id { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? EventType { get; set; }
    public string? BotId { get; set; }
    public string? ConversationId { get; set; }
    public string? Data { get; set; }
    public DateTime? CreatedOn { get; set; }
    public int? StatusCode { get; set; }
}
