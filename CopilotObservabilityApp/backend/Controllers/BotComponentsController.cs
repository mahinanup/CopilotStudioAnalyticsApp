using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BotComponentsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetBotComponents([FromQuery] int top = 100, [FromQuery] string? botId = null)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var components = await dataverseService.GetBotComponentsAsync(creds, top, botId);
        return Ok(components);
    }
}
