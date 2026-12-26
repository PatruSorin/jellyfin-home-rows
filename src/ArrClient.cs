using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Jellyfin.Plugin.HomeRows;

/// <summary>An error whose message is safe and useful to show to an administrator.</summary>
public class ArrException(string message) : Exception(message);

/// <summary>Calls Radarr and Sonarr. The API keys never leave the server.</summary>
public class ArrClient(IHttpClientFactory httpClientFactory)
{
    public const string HttpClientName = "HomeRowsArr";

    public static bool IsConfigured(string service)
    {
        var (url, key) = Settings(service);
        return url.Length > 0 && key.Length > 0;
    }

    public Task<JsonNode?> GetAsync(string service, string path, CancellationToken ct, int timeoutSeconds = 30)
        => SendAsync(service, HttpMethod.Get, path, null, ct, timeoutSeconds);

    public async Task<JsonNode?> SendAsync(string service, HttpMethod method, string path, JsonNode? body, CancellationToken ct, int timeoutSeconds = 30)
    {
        var name = service == "radarr" ? "Radarr" : "Sonarr";
        var (url, key) = Settings(service);
        if (url.Length == 0 || key.Length == 0)
        {
            throw new ArrException($"{name} is not set up in the Home Rows settings.");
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

    private static (string Url, string Key) Settings(string service)
    {
        var c = Plugin.Instance?.Configuration;
        var (url, key) = service == "radarr" ? (c?.RadarrUrl, c?.RadarrApiKey) : (c?.SonarrUrl, c?.SonarrApiKey);
        return ((url ?? string.Empty).Trim().TrimEnd('/'), (key ?? string.Empty).Trim());
    }
}
