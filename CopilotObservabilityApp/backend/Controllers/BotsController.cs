using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BotsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetBots([FromQuery] int top = 50)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var bots = await dataverseService.GetBotsAsync(creds, top);
        return Ok(bots);
    }
}
