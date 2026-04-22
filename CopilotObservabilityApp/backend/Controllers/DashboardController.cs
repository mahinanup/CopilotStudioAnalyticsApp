using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var summary = await dataverseService.GetDashboardSummaryAsync(creds);
        return Ok(summary);
    }
}
