using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AiEventsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAiEvents([FromQuery] int top = 100, [FromQuery] string? botId = null)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var events = await dataverseService.GetAiEventsAsync(creds, top, botId);
        return Ok(events);
    }
}
