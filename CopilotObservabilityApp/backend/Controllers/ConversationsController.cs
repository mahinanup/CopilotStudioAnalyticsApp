using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ConversationsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetConversations([FromQuery] int top = 100, [FromQuery] string? botId = null)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var transcripts = await dataverseService.GetConversationTranscriptsAsync(creds, top, botId);
        return Ok(transcripts);
    }
}
