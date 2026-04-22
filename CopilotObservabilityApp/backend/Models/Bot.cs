namespace CopilotObservability.Api.Models;

public class Bot
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? SchemaName { get; set; }
    public string? Language { get; set; }
    public string? Status { get; set; }
    public DateTime? CreatedOn { get; set; }
    public DateTime? ModifiedOn { get; set; }
    public string? Owner { get; set; }
    public bool? IsManaged { get; set; }
}
