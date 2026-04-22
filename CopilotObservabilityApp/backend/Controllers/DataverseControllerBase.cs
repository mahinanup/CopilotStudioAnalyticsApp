using CopilotObservability.Api.Configuration;
using Microsoft.AspNetCore.Mvc;

namespace CopilotObservability.Api.Controllers;

public abstract class DataverseControllerBase : ControllerBase
{
    protected DataverseSettings? GetCredentialsFromHeaders()
    {
        var envUrl = Request.Headers["X-Dataverse-Url"].FirstOrDefault();
        var tenantId = Request.Headers["X-Dataverse-TenantId"].FirstOrDefault();
        var clientId = Request.Headers["X-Dataverse-ClientId"].FirstOrDefault();
        var clientSecret = Request.Headers["X-Dataverse-ClientSecret"].FirstOrDefault();

        if (string.IsNullOrWhiteSpace(envUrl) || string.IsNullOrWhiteSpace(tenantId) ||
            string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
        {
            return null;
        }

        return new DataverseSettings
        {
            EnvironmentUrl = envUrl,
            TenantId = tenantId,
            ClientId = clientId,
            ClientSecret = clientSecret
        };
    }

    protected IActionResult MissingCredentials() =>
        BadRequest(new { error = "Missing Dataverse connection settings. Please provide X-Dataverse-Url, X-Dataverse-TenantId, X-Dataverse-ClientId, and X-Dataverse-ClientSecret headers." });
}
