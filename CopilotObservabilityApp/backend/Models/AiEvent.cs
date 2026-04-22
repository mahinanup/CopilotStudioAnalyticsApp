namespace CopilotObservability.Api.Models;

public class AiEvent
{
    public string Id { get; set; } = string.Empty;
    public string? AiModelId { get; set; }
    public string? AiModelName { get; set; }
    public string? ConsumptionSource { get; set; }
    public string? DataInfo { get; set; }
    public string? DataType { get; set; }
    public string? EventData { get; set; }
    public string? Output { get; set; }
    public string? DataInfoFile { get; set; }
    public string? OutputFile { get; set; }
    public DateTime? CreatedOn { get; set; }
    public int? ProcessingStatus { get; set; }
}
