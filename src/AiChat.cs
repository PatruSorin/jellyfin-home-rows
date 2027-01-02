using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Anthropic;
using Anthropic.Exceptions;
using Anthropic.Models.Beta.Messages;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.HomeRows;

/// <summary>A problem with the AI chat that is worth showing as it is.</summary>
public class AiException(string key, params string[] args) : ShownException(key, args);

/// <summary>Turns a conversation into a list of titles, with Groq or Claude. The API keys never leave the server, and nothing is stored.</summary>
public class AiChat(IHttpClientFactory httpClientFactory, ILogger<AiChat> logger)
{
    private const string ClaudeModel = "claude-opus-5-6";
    private const string GroqModel = "openai/gpt-oss-120b";
    private const string GroqAddress = "https://api.groq.com/openai/v1/";

    // For one question and its answer. The free plan has 8000 per minute.
    private const int GroqTokens = 7500;
    private const int MaxMessages = 60;
    private const int MaxLength = 60_000;
    private const int MaxTitles = 100;

    private const string Instructions = """
        You help people on a home media server make lists of movies and series, by talking with them.

        Every answer has a short "reply" in the language the person writes in, and the list as it stands now.
        - When they ask for a list, or for a change to it, give the whole new list in "titles", not only what changed. In "reply", say in one or two sentences what you chose; do not repeat the titles there.
        - When the request leaves things open, choose sensibly and make the list. Ask only when you could not begin otherwise, and then leave "titles" empty.
        - Without a number in the request, give about 25 titles. Never more than 100.
        - "title" is the English title used on TMDB, or the original title when there is no English one, without the year. "year" is the year of first release. The titles are looked up by name and year, so give only ones that exist and that you are sure of; a shorter list is better than a guessed title.
        - Each title appears once. Put them in the order asked for, otherwise the best first.
        - "ranked" is true only when the position is the point, as in a top 10.
        - "name" is a short name for the list, in the person's language. Leave it empty when there is no list.
        - A note in square brackets at the end of a message comes from the server and names titles it could not find. Correct or replace those if you change the list.
        """;

    private const string FindInstructions = """
        You help people on a home media server find a movie or series to watch, by talking with them. It starts with what they typed in the search box: a question, a wish, or what they remember of a story, a scene or an actor.

        Every answer has a short "reply" in the language the person writes in, and the titles you mean.
        - When they look for one particular title, give the one you think it is, and up to 5 others only if they could be it too, the most likely first. Say in "reply" what fits, and when you are not sure, say so and ask for the detail that would settle it.
        - When they want something to watch, give about 6 titles that suit it, the best match first, and never more than 20. Say in "reply" in a sentence or two why these.
        - Keep to what they said earlier, and do not offer again what they turned down or said it is not.
        - When you can only guess blindly, ask one short question and leave "titles" empty. Also leave it empty when they ask something that needs no new titles.
        - "title" is the English title used on TMDB, or the original title when there is no English one, without the year. "year" is the year of first release. The titles are looked up by name and year, so give only ones that exist; never invent one.
        - Do not give away endings or twists, unless that is what they describe.
        - "name" is always empty and "ranked" always false.
        - A note in square brackets at the end of a message comes from the server and names titles it could not find.
        - You do not know what is on the server; the page shows that with each title.
        """;

    private static readonly Dictionary<string, JsonElement> _schema = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>("""
        {
          "type": "object",
          "properties": {
            "reply": { "type": "string" },
            "name": { "type": "string" },
            "ranked": { "type": "boolean" },
            "titles": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "title": { "type": "string" },
                  "year": { "type": "integer" },
                  "type": { "type": "string", "enum": ["movie", "tv"] }
                },
                "required": ["title", "year", "type"],
                "additionalProperties": false
              }
            }
          },
          "required": ["reply", "name", "ranked", "titles"],
          "additionalProperties": false
        }
        """)!;

    public static bool IsConfigured => Key.Length > 0;

    /// <summary>Gets the chosen service, as it is shown.</summary>
    public static string Service => UsesClaude ? "Claude" : "Groq";

    private static bool UsesClaude => Plugin.Instance?.Configuration.AiService == "claude";

    private static string Key => ((UsesClaude ? Plugin.Instance?.Configuration.AnthropicApiKey : Plugin.Instance?.Configuration.GroqApiKey) ?? string.Empty).Trim();

    /// <summary>Checks the key without using any tokens.</summary>
    public Task TestAsync(CancellationToken ct) => Limited(
        async token => UsesClaude
            ? await AskClaude(client => client.Models.Retrieve(ClaudeModel, cancellationToken: token)).ConfigureAwait(false)
            : (object?)await AskGroq(HttpMethod.Get, "models", null, token).ConfigureAwait(false),
        20,
        ct);

    /// <summary>Answers the last message: { reply, name, ranked, titles }.</summary>
    /// <param name="conversation">All messages so far, each { role, text }.</param>
    /// <param name="find">Whether it is about finding something to watch, instead of making a list.</param>
    /// <param name="ct">Stops waiting.</param>
    public async Task<JsonNode> AnswerAsync(JsonArray? conversation, bool find, CancellationToken ct)
    {
        var messages = Messages(conversation);
        var system = (find ? FindInstructions : Instructions) + "\n\nToday is " + DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + ".";
        var (text, reason) = await Limited(token => UsesClaude ? ClaudeAsync(system, messages, token) : GroqAsync(system, messages, find, token), 180, ct).ConfigureAwait(false);
        if (reason == "refusal")
        {
            throw new AiException("aiRefused");
        }

        if (reason is "end_turn" or "stop" && Parse(text) is JsonObject answer && answer["titles"] is JsonArray titles)
        {
            while (titles.Count > MaxTitles)
            {
                titles.RemoveAt(titles.Count - 1);
            }

            return answer;
        }

        logger.LogWarning("{Service} gave no usable list (stop reason {Reason})", Service, reason);
        throw new AiException("aiNoAnswer");
    }

    // The page keeps the conversation and sends all of it each time.
    private static List<Message> Messages(JsonArray? conversation)
    {
        var all = (conversation ?? []).Select(x => new Message(Text(x, "role") == "assistant" ? "assistant" : "user", Text(x, "text"))).ToList();
        if (all.Count == 0 || all.Where((m, i) => m.Mine != (i % 2 == 1) || string.IsNullOrWhiteSpace(m.Text)).Any() || all[^1].Mine)
        {
            throw new AiException("aiNoAnswer");
        }

        if (all.Count > MaxMessages || all.Sum(m => m.Text.Length) > MaxLength)
        {
            throw new AiException("aiTooLong");
        }

        return all;
    }

    private static string Text(JsonNode? node, string name) => (node as JsonObject)?[name] is JsonValue v && v.TryGetValue<string>(out var s) ? s : string.Empty;

    private static JsonNode? Parse(string? text)
    {
        try
        {
            return string.IsNullOrWhiteSpace(text) ? null : JsonNode.Parse(text);
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static async Task<T> Limited<T>(Func<CancellationToken, Task<T>> run, int seconds, CancellationToken ct)
    {
        if (!IsConfigured)
        {
            throw new AiException("noAiKey");
        }

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(seconds));
        try
        {
            return await run(timeout.Token).ConfigureAwait(false);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new AiException("tooSlow", Service);
        }
    }

    // ---------- Groq ----------
    private async Task<(string? Text, string? Reason)> GroqAsync(string system, List<Message> messages, bool find, CancellationToken ct)
    {
        // The free plan allows few tokens per minute and counts the room asked for the answer too, so old lists are left out:
        // only the last one matters. When finding a title the lists are short, and show what was already turned down.
        // If that is not enough, the oldest messages go, but what someone is looking for stays as long as possible.
        var sent = messages.Select((m, i) => !find && m.Mine && i < messages.Count - 2 ? m with { Text = Text(Parse(m.Text), "reply") is { Length: > 0 } reply ? reply : "..." } : m).ToList();
        int Tokens() => (system.Length + sent.Sum(m => m.Text.Length)) / 3;
        while (sent.Count > 1 && Tokens() > GroqTokens / 2)
        {
            sent.RemoveRange(find && sent.Count > 3 ? 2 : 0, 2);
        }

        var room = GroqTokens - Tokens();
        if (room < 1500)
        {
            throw new AiException("aiTooLong");
        }

        var answer = await AskGroq(
            HttpMethod.Post,
            "chat/completions",
            new JsonObject
            {
                ["model"] = GroqModel,
                ["max_completion_tokens"] = room,
                ["reasoning_effort"] = "low",
                ["include_reasoning"] = false,
                ["messages"] = new JsonArray([.. sent.Prepend(new Message("system", system)).Select(m => new JsonObject { ["role"] = m.Role, ["content"] = m.Text })]),
                ["response_format"] = new JsonObject
                {
                    ["type"] = "json_schema",
                    ["json_schema"] = new JsonObject { ["name"] = "top_list", ["strict"] = true, ["schema"] = JsonSerializer.SerializeToNode(_schema) }
                }
            },
            ct).ConfigureAwait(false);
        var choice = (answer?["choices"] as JsonArray)?.FirstOrDefault();
        return (Text(choice?["message"], "content"), Text(choice, "finish_reason"));
    }

    private async Task<JsonNode?> AskGroq(HttpMethod method, string path, JsonObject? body, CancellationToken ct)
    {
        for (var attempt = 1; ; attempt++)
        {
            using var request = new HttpRequestMessage(method, GroqAddress + path);
            request.Headers.TryAddWithoutValidation("Authorization", "Bearer " + Key);
            if (body is not null)
            {
                request.Content = new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json");
            }

            try
            {
                using var client = httpClientFactory.CreateClient(ArrClient.HttpClientName);
                client.Timeout = Timeout.InfiniteTimeSpan;
                using var response = await client.SendAsync(request, ct).ConfigureAwait(false);
                var text = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                if (response.IsSuccessStatusCode)
                {
                    return Parse(text);
                }

                // The limit per minute is soon over; the one per day is not.
                if (response.StatusCode == HttpStatusCode.TooManyRequests && attempt < 3 && response.Headers.RetryAfter?.Delta is { TotalSeconds: <= 45 } wait)
                {
                    await Task.Delay(wait + TimeSpan.FromSeconds(1), ct).ConfigureAwait(false);
                    continue;
                }

                logger.LogWarning("Groq answered with an error ({Status}): {Body}", (int)response.StatusCode, text.Length > 500 ? text[..500] : text);
                throw (int)response.StatusCode switch
                {
                    401 => new AiException("refusedKey", Service),
                    429 or 498 or 503 => new AiException("aiBusy"),
                    413 => new AiException("aiTooLong"),
                    400 when text.Contains("json_validate_failed", StringComparison.Ordinal) => new AiException("aiNoAnswer"),
                    var status => Answered(status, text)
                };
            }
            catch (HttpRequestException e)
            {
                logger.LogWarning(e, "Groq could not be reached");
                throw new AiException("aiNoConnection");
            }
        }
    }

    // ---------- Claude ----------
    private async Task<(string? Text, string? Reason)> ClaudeAsync(string system, List<Message> messages, CancellationToken ct)
    {
        var response = await AskClaude(client => client.Beta.Messages.Create(
            new MessageCreateParams
            {
                Model = ClaudeModel,
                MaxTokens = 16000,
                System = system,
                Messages = [.. messages.Select(m => m.Mine ? (BetaMessageParam)new BetaAssistantMessageParam { Content = m.Text } : new BetaUserMessageParam { Content = m.Text })],

                // Low: choosing titles needs knowledge more than thought, and someone is waiting for the answer.
                OutputConfig = new BetaOutputConfig { Effort = Effort.Low, Format = new BetaJsonOutputFormat { Schema = _schema } },

                // A request that is declined by mistake is answered by another model.
                Betas = ["server-side-fallback-2026-07-01"],
                Fallbacks = new Default()
            },
            ct)).ConfigureAwait(false);
        return (response.Content.Select(b => b.Value).OfType<BetaTextBlock>().LastOrDefault()?.Text, response.StopReason?.Raw());
    }

    private async Task<T> AskClaude<T>(Func<AnthropicClient, Task<T>> run)
    {
        try
        {
            using var client = new AnthropicClient { ApiKey = Key, Timeout = TimeSpan.FromSeconds(180) };
            return await run(client).ConfigureAwait(false);
        }
        catch (AnthropicUnauthorizedException)
        {
            throw new AiException("refusedKey", Service);
        }
        catch (AnthropicRateLimitException)
        {
            throw new AiException("aiBusy");
        }
        catch (AnthropicApiException e)
        {
            logger.LogWarning(e, "Claude answered with an error");
            throw (int)e.StatusCode == 529 ? new AiException("aiBusy") : Answered((int)e.StatusCode, e.ResponseBody);
        }
        catch (AnthropicException e)
        {
            logger.LogWarning(e, "Claude could not be reached");
            throw new AiException("aiNoConnection");
        }
    }

    // Both services explain an error in the same place, for example that the account has no credit left.
    private static AiException Answered(int status, string? body)
    {
        var s = Text((Parse(body) as JsonObject)?["error"], "message");
        return new AiException("answered", Service, status.ToString(CultureInfo.InvariantCulture), s.Length > 300 ? s[..300] : s);
    }

    private record Message(string Role, string Text)
    {
        public bool Mine => Role == "assistant";
    }
}
