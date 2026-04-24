using CopilotObservability.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ConversationsController(IDataverseService dataverseService) : DataverseControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetConversations([FromQuery] int top = 1000, [FromQuery] string? botId = null)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();

        var transcriptsTask = dataverseService.GetConversationTranscriptsAsync(creds, top, botId);
        var botsTask = dataverseService.GetBotsAsync(creds, 500);
        await Task.WhenAll(transcriptsTask, botsTask);

        var (transcripts, totalCount) = await transcriptsTask;
        var bots = await botsTask;

        // Map bot names from bots lookup (since $select strips FormattedValue annotations)
        var botNameMap = bots
            .Where(b => !string.IsNullOrEmpty(b.Id) && !string.IsNullOrEmpty(b.Name))
            .ToDictionary(b => b.Id!, b => b.Name!, StringComparer.OrdinalIgnoreCase);

        foreach (var t in transcripts)
        {
            if (string.IsNullOrEmpty(t.BotName) && !string.IsNullOrEmpty(t.BotId) && botNameMap.TryGetValue(t.BotId, out var name))
                t.BotName = name;
        }

        return Ok(new { items = transcripts, totalCount });
    }

    [HttpGet("search-by-name")]
    public async Task<IActionResult> SearchByNamePrefix([FromQuery] string prefix)
    {
        if (string.IsNullOrWhiteSpace(prefix)) return BadRequest("prefix is required");
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var transcript = await dataverseService.FindConversationByNamePrefixAsync(creds, prefix);
        if (transcript is null) return NotFound();
        return Ok(transcript);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetConversationById(string id)
    {
        var creds = GetCredentialsFromHeaders();
        if (creds is null) return MissingCredentials();
        var transcript = await dataverseService.GetConversationByIdAsync(creds, id);
        if (transcript is null) return NotFound();
        return Ok(transcript);
    }
}
