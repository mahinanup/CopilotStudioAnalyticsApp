namespace CopilotObservability.Api.Models;

public class AiModel
{
    public string Id { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? ModelType { get; set; }
    public string? Description { get; set; }
    public DateTime? CreatedOn { get; set; }
    public DateTime? ModifiedOn { get; set; }
    public int? Status { get; set; }
    public string? Owner { get; set; }
    public bool? IsManaged { get; set; }
    public string? TemplateId { get; set; }
}
