using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AiModelsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAiModels([FromQuery] int top = 50)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var models = await dataverseService.GetAiModelsAsync(creds, top);
        return Ok(models);
    }
}
