namespace CopilotObservability.Api.Models;

public class AiPluginOperation
{
    public string Id { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? OperationType { get; set; }
    public string? Description { get; set; }
    public string? AiPluginId { get; set; }
    public string? Entity { get; set; }
    public DateTime? CreatedOn { get; set; }
    public DateTime? ModifiedOn { get; set; }
    public int? Status { get; set; }
}
