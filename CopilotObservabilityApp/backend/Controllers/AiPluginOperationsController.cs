using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AiPluginOperationsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAiPluginOperations([FromQuery] int top = 100)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var operations = await dataverseService.GetAiPluginOperationsAsync(creds, top);
        return Ok(operations);
    }
}
