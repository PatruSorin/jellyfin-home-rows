using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using MediaBrowser.Common.Plugins;

namespace Jellyfin.Plugin.HomeRows;

/// <summary>An error whose message is safe and useful to show to an administrator.</summary>
public class ArrException(string message) : Exception(message);

/// <summary>Where an app is reached. Source is "own", "enhanced" (taken from Jellyfin Enhanced) or "none".</summary>
public record ArrSettings(string Url, string Key, string PublicUrl, string Source, int Available);

/// <summary>Calls Radarr and Sonarr. The API keys never leave the server.</summary>
public class ArrClient(IHttpClientFactory httpClientFactory, IPluginManager pluginManager)
{
    private static readonly Guid _enhancedId = Guid.Parse("f69e946a-4b3c-4e9a-8f0a-8d7c1b2c4d9b");

    public const string HttpClientName = "HomeRowsArr";

    public bool IsConfigured(string service)
    {
        var s = Settings(service);
        return s.Url.Length > 0 && s.Key.Length > 0;
    }

    /// <summary>The page of a title in Radarr or Sonarr, or nothing when the address is not a web address.</summary>
    public string Link(string service, string path)
        => Uri.TryCreate(Settings(service).PublicUrl + "/" + path, UriKind.Absolute, out var uri) && (uri.Scheme == "http" || uri.Scheme == "https")
            ? uri.AbsoluteUri : string.Empty;

    /// <summary>Uses this plugin's own settings, or those of Jellyfin Enhanced when both fields are empty.</summary>
    public ArrSettings Settings(string service)
    {
        var c = Plugin.Instance?.Configuration;
        var (url, key, open) = service == "radarr"
            ? (Clean(c?.RadarrUrl), (c?.RadarrApiKey ?? string.Empty).Trim(), Clean(c?.RadarrPublicUrl))
            : (Clean(c?.SonarrUrl), (c?.SonarrApiKey ?? string.Empty).Trim(), Clean(c?.SonarrPublicUrl));
        var source = "own";
        var available = 1;
        if (url.Length == 0 && key.Length == 0)
        {
            var found = FromEnhanced(service == "radarr" ? "Radarr" : "Sonarr");
            available = found.Count;
            (url, key) = available > 0 ? found[0] : (string.Empty, string.Empty);
            source = available > 0 ? "enhanced" : "none";
        }

        return new ArrSettings(url, key, open.Length > 0 ? open : url, source, available);
    }

    public Task<JsonNode?> GetAsync(string service, string path, CancellationToken ct, int timeoutSeconds = 30)
        => SendAsync(service, HttpMethod.Get, path, null, ct, timeoutSeconds);

    public async Task<JsonNode?> SendAsync(string service, HttpMethod method, string path, JsonNode? body, CancellationToken ct, int timeoutSeconds = 30)
    {
        var name = service == "radarr" ? "Radarr" : "Sonarr";
        var settings = Settings(service);
        var (url, key) = (settings.Url, settings.Key);
        if (url.Length == 0 || key.Length == 0)
        {
            throw new ArrException($"{name} needs both an address and an API key in the Home Rows settings.");
        }

        if (!Uri.TryCreate(url + "/api/v3/" + path, UriKind.Absolute, out var uri) || (uri.Scheme != "http" && uri.Scheme != "https"))
        {
            throw new ArrException($"The {name} address is not valid. It should look like http://192.168.1.10:7878");
        }

        using var request = new HttpRequestMessage(method, uri);
        request.Headers.TryAddWithoutValidation("X-Api-Key", key);
        if (body is not null)
        {
            request.Content = new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json");
        }

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(timeoutSeconds));
        try
        {
            using var client = httpClientFactory.CreateClient(HttpClientName);
            client.Timeout = Timeout.InfiniteTimeSpan;
            using var response = await client.SendAsync(request, timeout.Token).ConfigureAwait(false);
            var text = await response.Content.ReadAsStringAsync(timeout.Token).ConfigureAwait(false);
            if (!response.IsSuccessStatusCode)
            {
                throw new ArrException(response.StatusCode switch
                {
                    HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => $"{name} refused the API key.",
                    HttpStatusCode.NotFound => $"{name} could not find that item. It may have been removed.",
                    >= HttpStatusCode.MultipleChoices and < HttpStatusCode.BadRequest => $"{name} redirected the request. Check the address, including any URL base.",
                    _ => $"{name} answered with an error ({(int)response.StatusCode}). {ErrorText(text)}".TrimEnd()
                });
            }

            return string.IsNullOrWhiteSpace(text) ? null : JsonNode.Parse(text);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new ArrException($"{name} took too long to answer.");
        }
        catch (HttpRequestException)
        {
            throw new ArrException($"Could not connect to {name}. Check that it is running and that the address is right.");
        }
        catch (JsonException)
        {
            throw new ArrException($"{name} did not send a valid answer. Check the address, including any URL base.");
        }
    }

    private static string ErrorText(string text)
    {
        try
        {
            var node = JsonNode.Parse(text);
            var first = node is JsonArray list ? list.FirstOrDefault() : node;
            var message = (first as JsonObject)?["errorMessage"] ?? (first as JsonObject)?["message"];
            var s = message?.ToString() ?? string.Empty;
            return s.Length > 300 ? s[..300] : s;
        }
        catch (JsonException)
        {
            return string.Empty;
        }
    }

    private static string Clean(string? url) => (url ?? string.Empty).Trim().TrimEnd('/');

    // Jellyfin Enhanced is a separate plugin, so its settings are read by name: a JSON list, or the older single fields.
    private List<(string Url, string Key)> FromEnhanced(string app)
    {
        var plugin = pluginManager.Plugins.FirstOrDefault(p => p.Id == _enhancedId)?.Instance as IHasPluginConfiguration;
        var config = plugin?.Configuration;
        string Read(string name) => config?.GetType().GetProperty(name)?.GetValue(config) as string ?? string.Empty;

        var found = new List<(string Url, string Key)>();
        try
        {
            var json = Read(app + "Instances");
            foreach (var x in (string.IsNullOrWhiteSpace(json) ? null : JsonNode.Parse(json)) as JsonArray ?? [])
            {
                var (url, key) = (Clean(x?["Url"]?.ToString()), (x?["ApiKey"]?.ToString() ?? string.Empty).Trim());
                if (url.Length > 0 && key.Length > 0 && x?["Enabled"]?.ToString() != "false")
                {
                    found.Add((url, key));
                }
            }

            if (json.Trim() is "" or "[]" && Clean(Read(app + "Url")) is { Length: > 0 } oldUrl && Read(app + "ApiKey").Trim() is { Length: > 0 } oldKey)
            {
                found.Add((oldUrl, oldKey));
            }
        }
        catch (Exception e) when (e is JsonException or InvalidOperationException)
        {
            // Unreadable settings count as none; the settings page then says so.
        }

        return found;
    }
}
