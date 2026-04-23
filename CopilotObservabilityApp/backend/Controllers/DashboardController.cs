using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] int days = 30)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var allowedDays = new[] { 7, 30, 60, 90 };
        if (!allowedDays.Contains(days)) days = 30;
        var summary = await dataverseService.GetDashboardSummaryAsync(creds, days);
        return Ok(summary);
    }

    [HttpGet("usage-metrics")]
    public async Task<IActionResult> GetUsageMetrics([FromQuery] int days = 7, [FromQuery] string? botId = null)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var allowedDays = new[] { 7, 30, 60, 90 };
        if (!allowedDays.Contains(days)) days = 7;
        var metrics = await dataverseService.GetUsageMetricsAsync(creds, days, botId);
        return Ok(metrics);
    }
}
