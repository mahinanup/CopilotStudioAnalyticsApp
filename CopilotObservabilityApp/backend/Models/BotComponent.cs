namespace CopilotObservability.Api.Models;

public class BotComponent
{
    public string Id { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? SchemaName { get; set; }
    public string? ComponentType { get; set; }
    public string? BotId { get; set; }
    public string? Description { get; set; }
    public DateTime? CreatedOn { get; set; }
    public DateTime? ModifiedOn { get; set; }
    public string? Data { get; set; }
}
