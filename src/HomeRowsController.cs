using System.Globalization;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.HomeRows;

[ApiController]
[Route("HomeRows")]
public class HomeRowsController(ArrClient arr, ListStore store, AiChat chat) : ControllerBase
{
    private const string Admin = "RequiresElevation";
    private static readonly Dictionary<string, (long At, Task<string> Answer)> _shared = [];

    private const string Service = "{service:regex(^(radarr|sonarr)$)}";

    [HttpGet("text.js")]
    [HttpGet("app.js")]
    [HttpGet("requests.js")]
    [HttpGet("lists.js")]
    [HttpGet("style.css")]
    [AllowAnonymous]
    public ActionResult Asset()
    {
        var name = Path.GetFileName(Request.Path.Value!).ToLowerInvariant();
        var stream = typeof(Plugin).Assembly.GetManifestResourceStream("web." + name);
        if (stream is null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=86400";
        return File(stream, name.EndsWith(".css", StringComparison.Ordinal) ? "text/css; charset=utf-8" : "text/javascript; charset=utf-8");
    }

    /// <summary>Display settings for any signed-in user. Holds no addresses or keys.</summary>
    [HttpGet("Settings")]
    [Authorize]
    public ActionResult Settings()
    {
        var c = Plugin.Instance!.Configuration;
        var hidden = c.HideGenres.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return Json(new JsonObject
        {
            ["genreRows"] = Math.Clamp(c.GenreRows, 0, 30),
            ["becauseRows"] = Math.Clamp(c.BecauseRows, 0, 8),
            ["cardsPerRow"] = Math.Clamp(c.CardsPerRow, 5, 40),
            ["ai"] = AiChat.IsConfigured ? AiChat.Service : string.Empty,
            ["hideGenres"] = new JsonArray([.. hidden.Select(h => (JsonNode)h)])
        });
    }

    /// <summary>The top lists, for any signed-in user.</summary>
    [HttpGet("Lists")]
    [Authorize]
    public ActionResult Lists() => Json(store.Read());

    [HttpPost("Lists")]
    [Authorize(Policy = Admin)]
    [RequestSizeLimit(4_000_000)]
    public ActionResult SaveLists([FromBody] JsonObject request)
        => Change(() => store.Save(request["lists"]?.DeepClone(), request["revision"]?.ToString()));

    [HttpDelete("Lists")]
    [Authorize(Policy = Admin)]
    public ActionResult ResetLists([FromQuery] string revision) => Change(() => store.Reset(revision));

    /// <summary>Checks the key for the AI chat.</summary>
    [HttpGet("Chat/Test")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> TestChat(CancellationToken ct) => Run(async () =>
    {
        if (AiChat.IsConfigured)
        {
            await chat.TestAsync(ct).ConfigureAwait(false);
        }

        return new JsonObject { ["configured"] = AiChat.IsConfigured, ["service"] = AiChat.Service };
    });

    /// <summary>The AI's answer to a conversation about a list, or with "find" about what to watch, for any signed-in user. Saving a top list stays with administrators.</summary>
    [HttpPost("Chat")]
    [Authorize]
    [RequestSizeLimit(400_000)]
    public Task<ActionResult> Chat([FromBody] JsonObject request, CancellationToken ct)
        => Run(() => chat.AnswerAsync(request["messages"] as JsonArray, Flag(request, "find"), ct));

    [HttpGet("Requests")]
    [Authorize(Policy = Admin)]
    public async Task<ActionResult> Overview(CancellationToken ct)
    {
        var both = await Task.WhenAll(LoadAsync("radarr", ct), LoadAsync("sonarr", ct)).ConfigureAwait(false);
        return Json(new JsonObject { ["radarr"] = both[0], ["sonarr"] = both[1] });
    }

    /// <summary>How the asked titles are doing, for any signed-in user. Without addresses, file names, messages of the apps or a list of other titles.</summary>
    [HttpPost("Requests/Mine")]
    [Authorize]
    [RequestSizeLimit(100_000)]
    public async Task<ActionResult> Mine([FromBody] MineRequest request)
    {
        var both = await Task.WhenAll(SharedAsync("radarr"), SharedAsync("sonarr")).ConfigureAwait(false);
        return Json(new JsonObject { ["radarr"] = ForUser(both[0], request.Movie), ["sonarr"] = ForUser(both[1], request.Tv) });
    }

    /// <summary>The Radarr and Sonarr page of every title they know, by TMDB id.</summary>
    [HttpGet("Links")]
    [Authorize(Policy = Admin)]
    public async Task<ActionResult> Links(CancellationToken ct)
    {
        var both = await Task.WhenAll(LinksAsync("radarr", "movie", ct), LinksAsync("sonarr", "series", ct)).ConfigureAwait(false);
        return Json(new JsonObject
        {
            ["movie"] = both[0].Links,
            ["tv"] = both[1].Links,
            ["complete"] = new JsonObject { ["movie"] = both[0].Complete, ["tv"] = both[1].Complete }
        });
    }

    [HttpGet(Service + "/Test")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Test(string service, CancellationToken ct) => Run(async () =>
    {
        var s = arr.Settings(service);
        var result = new JsonObject { ["source"] = s.Source, ["address"] = s.Url, ["available"] = s.Available };
        if (s.Source != "none")
        {
            result["version"] = Text(await arr.GetAsync(service, "system/status", ct, 15).ConfigureAwait(false), "version");
        }

        return result;
    });

    [HttpGet(Service + "/{id:int}/History")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> History(string service, int id, CancellationToken ct) => Run(async () =>
    {
        var path = service == "radarr" ? $"history/movie?movieId={id}" : $"history/series?seriesId={id}&includeEpisode=true";
        var list = await arr.GetAsync(service, path, ct).ConfigureAwait(false) as JsonArray ?? [];
        return new JsonArray([.. list.OfType<JsonObject>().OrderByDescending(h => Text(h, "date"), StringComparer.Ordinal).Take(40).Select(h => new JsonObject
        {
            ["event"] = Text(h, "eventType"),
            ["date"] = Text(h, "date"),
            ["release"] = Text(h, "sourceTitle"),
            ["quality"] = Text(h["quality"]?["quality"], "name"),
            ["episode"] = EpisodeLabel(h["episode"]),
            ["message"] = Text(h["data"], "message"),
            ["indexer"] = Text(h["data"], "indexer")
        })]);
    });

    /// <summary>Asks every indexer what is available now. This can take a while.</summary>
    [HttpGet(Service + "/{id:int}/Releases")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Releases(string service, int id, [FromQuery] int? season, CancellationToken ct) => Run(async () =>
    {
        if (service == "sonarr" && season is null)
        {
            throw new ArrException("chooseSeason");
        }

        var path = service == "radarr" ? $"release?movieId={id}" : $"release?seriesId={id}&seasonNumber={season}";
        var list = await arr.GetAsync(service, path, ct, 180).ConfigureAwait(false) as JsonArray ?? [];
        return new JsonArray([.. list.OfType<JsonObject>().Take(100).Select(r => new JsonObject
        {
            ["guid"] = Text(r, "guid"),
            ["indexerId"] = Copy(r, "indexerId"),
            ["title"] = Text(r, "title"),
            ["indexer"] = Text(r, "indexer"),
            ["quality"] = Text(r["quality"]?["quality"], "name"),
            ["size"] = Copy(r, "size"),
            ["age"] = Copy(r, "age"),
            ["seeders"] = Copy(r, "seeders"),
            ["protocol"] = Text(r, "protocol"),
            ["rejected"] = Flag(r, "rejected"),
            ["reasons"] = new JsonArray([.. (r["rejections"] as JsonArray ?? []).Select(x => (JsonNode)(x?.ToString() ?? string.Empty))])
        })]);
    });

    [HttpPost(Service + "/{id:int}/Search")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Search(string service, int id, [FromQuery] int? season, CancellationToken ct)
        => Run(() => SearchAsync(service, id, season, ct));

    [HttpPost(Service + "/{id:int}/Monitor")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Monitor(string service, int id, CancellationToken ct) => Run(async () =>
    {
        var (path, ids) = service == "radarr" ? ("movie/editor", "movieIds") : ("series/editor", "seriesIds");
        await arr.SendAsync(service, HttpMethod.Put, path, new JsonObject { [ids] = new JsonArray(id), ["monitored"] = true }, ct).ConfigureAwait(false);
        return Done();
    });

    [HttpPost(Service + "/Grab")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Grab(string service, [FromBody] GrabRequest request, CancellationToken ct) => Run(async () =>
    {
        await arr.SendAsync(service, HttpMethod.Post, "release", new JsonObject { ["guid"] = request.Guid, ["indexerId"] = request.IndexerId }, ct, 60).ConfigureAwait(false);
        return Done();
    });

    /// <summary>Adds a title that Seerr approved but Radarr or Sonarr does not have, and searches for it.</summary>
    [HttpPost(Service + "/Add")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Add(string service, [FromBody] AddRequest request, CancellationToken ct) => Run(async () =>
    {
        var movies = service == "radarr";
        var (path, name) = movies ? ("movie", "Radarr") : ("series", "Sonarr");
        if (!movies && request.TvdbId is not > 0)
        {
            throw new ArrException("noTvdb");
        }

        var lookup = arr.GetAsync(service, movies ? $"movie/lookup/tmdb?tmdbId={request.TmdbId}" : $"series/lookup?term=tvdb:{request.TvdbId}", ct, 60);
        var profiles = arr.GetAsync(service, "qualityprofile", ct);
        var folders = arr.GetAsync(service, "rootfolder", ct);
        var library = arr.GetAsync(service, path, ct, 60);
        await Task.WhenAll(lookup, profiles, folders, library).ConfigureAwait(false);

        var title = (lookup.Result as JsonArray)?.FirstOrDefault() as JsonObject ?? lookup.Result as JsonObject
            ?? throw new ArrException("noTitle", name);
        if (Number(title, "id") > 0)
        {
            return await SearchAsync(service, Number(title, "id"), null, ct).ConfigureAwait(false);
        }

        // The request's own choice when it is still valid, otherwise what most titles here use.
        var owned = (library.Result as JsonArray ?? []).OfType<JsonObject>().ToList();
        var profile = Choose(profiles.Result, p => Number(p, "id") == request.ProfileId, p => owned.Count(x => Number(x, "qualityProfileId") == Number(p, "id")));
        var folder = Choose(folders.Result, f => Trim(Text(f, "path")) == Trim(request.RootFolder), f => owned.Count(x => Text(x, "path").StartsWith(Trim(Text(f, "path")) + "/", StringComparison.Ordinal)));
        if (profile is null || folder is null)
        {
            throw new ArrException("noProfile", name);
        }

        var item = (JsonObject)title.DeepClone();
        item["qualityProfileId"] = Number(profile, "id");
        item["rootFolderPath"] = Text(folder, "path");
        item["monitored"] = true;
        if (movies)
        {
            item["minimumAvailability"] = "released";
            item["addOptions"] = new JsonObject { ["searchForMovie"] = true };
        }
        else
        {
            var wanted = request.Seasons ?? [];
            foreach (var season in (item["seasons"] as JsonArray ?? []).OfType<JsonObject>())
            {
                var number = Number(season, "seasonNumber");
                season["monitored"] = wanted.Length > 0 ? wanted.Contains(number) : number > 0;
            }

            item["seasonFolder"] = true;
            item["addOptions"] = new JsonObject { ["searchForMissingEpisodes"] = true };
        }

        await arr.SendAsync(service, HttpMethod.Post, path, item, ct, 60).ConfigureAwait(false);
        return new JsonObject { ["ok"] = true, ["profile"] = Text(profile, "name"), ["folder"] = Text(folder, "path") };
    });

    /// <summary>Asks the download client for its current state and imports anything that is finished.</summary>
    [HttpPost("Refresh")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Refresh(CancellationToken ct) => Run(async () =>
    {
        foreach (var service in new[] { "radarr", "sonarr" }.Where(arr.IsConfigured))
        {
            await arr.SendAsync(service, HttpMethod.Post, "command", new JsonObject { ["name"] = "RefreshMonitoredDownloads" }, ct).ConfigureAwait(false);
        }

        return Done();
    });

    /// <summary>Removes one download. With retry, its release is also blocked and a new search starts.</summary>
    [HttpPost(Service + "/Queue/{queueId:int}/Remove")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Remove(string service, int queueId, [FromQuery] bool retry, [FromQuery] int? id, [FromQuery] int? season, CancellationToken ct) => Run(async () =>
    {
        // skipRedownload: the search below replaces the automatic one, which can be switched off in Radarr/Sonarr.
        var blocklist = retry ? "true" : "false";
        await arr.SendAsync(service, HttpMethod.Delete, $"queue/{queueId}?removeFromClient=true&blocklist={blocklist}&skipRedownload=true", null, ct).ConfigureAwait(false);
        return retry && id is not null ? await SearchAsync(service, id.Value, season, ct).ConfigureAwait(false) : Done();
    });

    /// <summary>Stops a title that is no longer wanted: its downloads are cancelled and it leaves Radarr or Sonarr. Never deletes media.</summary>
    [HttpPost(Service + "/Cancel")]
    [Authorize(Policy = Admin)]
    public Task<ActionResult> Cancel(string service, [FromQuery] int tmdbId, CancellationToken ct) => Run(async () =>
    {
        var movies = service == "radarr";
        var (path, idName, name) = movies ? ("movie", "movieId", "Radarr") : ("series", "seriesId", "Sonarr");
        var library = await arr.GetAsync(service, path, ct, 60).ConfigureAwait(false) as JsonArray ?? [];
        var title = tmdbId > 0 ? library.OfType<JsonObject>().FirstOrDefault(x => Number(x, "tmdbId") == tmdbId) : null;
        if (title is null)
        {
            return Done();
        }

        if (movies ? Flag(title, "hasFile") : Number(title["statistics"], "episodeFileCount") > 0)
        {
            throw new ArrException("hasFile", name);
        }

        var id = Number(title, "id");
        var queue = await arr.GetAsync(service, "queue?page=1&pageSize=1000", ct).ConfigureAwait(false);
        var downloads = (queue?["records"] as JsonArray ?? []).OfType<JsonObject>().Where(q => Number(q, idName) == id).Select(q => (JsonNode)Number(q, "id")).ToArray();
        if (downloads.Length > 0)
        {
            await arr.SendAsync(service, HttpMethod.Delete, "queue/bulk?removeFromClient=true&blocklist=false&skipRedownload=true", new JsonObject { ["ids"] = new JsonArray(downloads) }, ct, 60).ConfigureAwait(false);
        }

        await arr.SendAsync(service, HttpMethod.Delete, $"{path}/{id}?deleteFiles=false", null, ct, 60).ConfigureAwait(false);
        return Done();
    });

    private static JsonObject Done() => new() { ["ok"] = true };

    private static JsonNode? Copy(JsonNode? node, string name) => (node as JsonObject)?[name]?.DeepClone();

    private static string Text(JsonNode? node, string name) => (node as JsonObject)?[name]?.ToString() ?? string.Empty;

    private static bool Flag(JsonNode? node, string name) => (node as JsonObject)?[name] is JsonValue v && v.TryGetValue<bool>(out var b) && b;

    private static int Number(JsonNode? node, string name) => (node as JsonObject)?[name] is JsonValue v && v.TryGetValue<int>(out var n) ? n : 0;

    private static string Trim(string? path) => (path ?? string.Empty).TrimEnd('/', '\\');

    private static JsonObject? Choose(JsonNode? list, Func<JsonObject, bool> asked, Func<JsonObject, int> used)
    {
        var all = (list as JsonArray ?? []).OfType<JsonObject>().ToList();
        return all.FirstOrDefault(asked) ?? all.MaxBy(used);
    }

    private static string EpisodeLabel(JsonNode? e) => e is null ? string.Empty
        : string.Create(CultureInfo.InvariantCulture, $"S{Number(e, "seasonNumber"):00}E{Number(e, "episodeNumber"):00}");

    private static string Poster(JsonNode item) => (item["images"] as JsonArray ?? [])
        .Where(i => Text(i, "coverType") == "poster").Select(i => Text(i, "remoteUrl")).FirstOrDefault() ?? string.Empty;

    private async Task<JsonNode> SearchAsync(string service, int id, int? season, CancellationToken ct)
    {
        var command = service == "radarr"
            ? new JsonObject { ["name"] = "MoviesSearch", ["movieIds"] = new JsonArray(id) }
            : season is null
                ? new JsonObject { ["name"] = "SeriesSearch", ["seriesId"] = id }
                : new JsonObject { ["name"] = "SeasonSearch", ["seriesId"] = id, ["seasonNumber"] = season };
        await arr.SendAsync(service, HttpMethod.Post, "command", command, ct).ConfigureAwait(false);
        return Done();
    }

    // Radarr uses the TMDB id in its addresses, Sonarr a text such as "the-wire".
    private string TitleLink(string service, JsonNode x)
    {
        var slug = Text(x, "titleSlug");
        slug = slug.Length == 0 && service == "radarr" ? Text(x, "tmdbId") : slug;
        return slug.Length == 0 ? string.Empty : arr.Link(service, (service == "radarr" ? "movie/" : "series/") + Uri.EscapeDataString(slug));
    }

    // Complete: the list could be read, and every title in it has a TMDB id. Only then does a missing title mean anything.
    private async Task<(JsonObject Links, bool Complete)> LinksAsync(string service, string path, CancellationToken ct)
    {
        var links = new JsonObject();
        var complete = false;
        try
        {
            var list = arr.IsConfigured(service) ? await arr.GetAsync(service, path, ct, 60).ConfigureAwait(false) as JsonArray : null;
            foreach (var x in (list ?? []).OfType<JsonObject>().Where(x => Number(x, "tmdbId") > 0))
            {
                links[Text(x, "tmdbId")] = TitleLink(service, x);
            }

            complete = list is not null && list.OfType<JsonObject>().All(x => Number(x, "tmdbId") > 0);
        }
        catch (ArrException)
        {
            // Without links the cards simply have no button; the Requests page reports the problem.
        }

        return (links, complete);
    }

    // Many users can have the page open, so they share one answer for a few seconds. Kept as text, because every user gets a different part of it.
    private async Task<JsonNode> SharedAsync(string service)
    {
        Task<string> answer;
        lock (_shared)
        {
            if (!_shared.TryGetValue(service, out var last) || Environment.TickCount64 - last.At > 10_000)
            {
                // Not tied to the first user's connection: others may be waiting for it too.
                last = (Environment.TickCount64, LoadTextAsync(service));
                _shared[service] = last;
            }

            answer = last.Answer;
        }

        return JsonNode.Parse(await answer.ConfigureAwait(false))!;
    }

    private async Task<string> LoadTextAsync(string service) => (await LoadAsync(service, CancellationToken.None).ConfigureAwait(false)).ToJsonString();

    // Names what is passed on, so that anything added for administrators later stays with them.
    private static JsonObject ForUser(JsonNode all, int[]? asked)
    {
        var ids = (asked ?? []).ToHashSet();
        var result = new JsonObject
        {
            ["configured"] = Flag(all, "configured"),
            ["known"] = new JsonArray([.. (all["known"] as JsonArray ?? []).Select(k => (int)k!).Where(ids.Contains).Select(k => (JsonNode)k)]),
            ["items"] = new JsonArray([.. (all["items"] as JsonArray ?? []).OfType<JsonObject>().Where(i => ids.Contains(Number(i, "tmdbId"))).Select(i =>
            {
                var item = Pick(i, "service", "id", "tmdbId", "title", "year", "poster", "monitored", "hasFile", "released", "added", "lastSearch", "missing", "seasons");
                item["downloads"] = new JsonArray([.. (i["downloads"] as JsonArray ?? []).Select(d => Pick(d, "id", "episode", "season", "status", "state", "health", "size", "left", "time"))]);
                return item;
            })])
        };
        if (all["error"] is not null)
        {
            result["error"] = true;
        }

        return result;
    }

    private static JsonObject Pick(JsonNode? from, params string[] names) => new(names.Select(n => KeyValuePair.Create(n, Copy(from, n))));

    private async Task<JsonObject> LoadAsync(string service, CancellationToken ct)
    {
        if (!arr.IsConfigured(service))
        {
            return new JsonObject { ["configured"] = false, ["items"] = new JsonArray() };
        }

        try
        {
            var movies = service == "radarr";
            var library = arr.GetAsync(service, movies ? "movie" : "series", ct, 60);
            var queue = arr.GetAsync(service, "queue?page=1&pageSize=1000&" + (movies ? "includeUnknownMovieItems=true" : "includeUnknownSeriesItems=true&includeEpisode=true"), ct);
            var health = arr.GetAsync(service, "health", ct);
            var missing = movies ? Task.FromResult<JsonNode?>(null) : arr.GetAsync(service, "wanted/missing?page=1&pageSize=2000&monitored=true", ct, 60);
            await Task.WhenAll(library, queue, health, missing).ConfigureAwait(false);

            var idName = movies ? "movieId" : "seriesId";
            var downloads = (queue.Result?["records"] as JsonArray ?? []).OfType<JsonObject>().ToLookup(q => Number(q, idName));
            var wanted = (missing.Result?["records"] as JsonArray ?? []).OfType<JsonObject>().ToLookup(e => Number(e, "seriesId"));
            var items = new JsonArray();
            var known = new JsonArray();
            foreach (var x in (library.Result as JsonArray ?? []).OfType<JsonObject>())
            {
                var id = Number(x, "id");
                known.Add(Number(x, "tmdbId"));
                var active = new JsonArray([.. downloads[id].Select(Download)]);
                var absent = wanted[id].ToList();
                var stats = x["statistics"];

                // Finished titles are only of interest while something is still downloading for them.
                var incomplete = movies
                    ? !Flag(x, "hasFile")
                    : absent.Count > 0 || Number(stats, "episodeFileCount") == 0 || (Flag(x, "monitored") && Number(stats, "episodeFileCount") < Number(stats, "episodeCount"));
                if (!incomplete && active.Count == 0)
                {
                    continue;
                }

                items.Add(new JsonObject
                {
                    ["service"] = service,
                    ["id"] = id,
                    ["tmdbId"] = Number(x, "tmdbId"),
                    ["title"] = Text(x, "title"),
                    ["year"] = Number(x, "year"),
                    ["poster"] = Poster(x),
                    ["link"] = TitleLink(service, x),
                    ["monitored"] = Flag(x, "monitored"),
                    ["hasFile"] = !incomplete,
                    ["released"] = movies ? Flag(x, "isAvailable") : absent.Count > 0 || Number(stats, "episodeCount") > 0,
                    ["added"] = Text(x, "added"),
                    ["lastSearch"] = movies
                        ? Text(x, "lastSearchTime")
                        : absent.Select(e => Text(e, "lastSearchTime")).DefaultIfEmpty(string.Empty).Max(StringComparer.Ordinal),
                    ["missing"] = absent.Count,
                    ["seasons"] = new JsonArray([.. absent.Select(e => Number(e, "seasonNumber")).Distinct().Order().Select(s => (JsonNode)s)]),
                    ["downloads"] = active
                });
            }

            return new JsonObject
            {
                ["configured"] = true,
                ["items"] = items,
                ["known"] = known,
                ["queueLink"] = arr.Link(service, "activity/queue"),
                ["addLink"] = arr.Link(service, "add/new"),
                ["unmatched"] = new JsonArray([.. downloads[0].Select(Download)]),
                ["health"] = new JsonArray([.. (health.Result as JsonArray ?? []).Select(h => new JsonObject { ["type"] = Text(h, "type"), ["message"] = Text(h, "message") })])
            };
        }
        catch (ArrException e)
        {
            // One app being down must not hide the other one.
            return new JsonObject { ["configured"] = true, ["error"] = e.ToJson(), ["addLink"] = arr.Link(service, "add/new"), ["items"] = new JsonArray() };
        }
    }

    private static JsonObject Download(JsonObject q)
    {
        var messages = (q["statusMessages"] as JsonArray ?? [])
            .SelectMany(m => m?["messages"] is JsonArray { Count: > 0 } inner ? inner.Select(i => i?.ToString() ?? string.Empty) : [Text(m, "title")])
            .Prepend(Text(q, "errorMessage")).Where(s => s.Length > 0).Distinct().Take(6);
        return new JsonObject
        {
            ["id"] = Copy(q, "id"),
            ["downloadId"] = Text(q, "downloadId"),
            ["title"] = Text(q, "title"),
            ["episode"] = EpisodeLabel(q["episode"]),
            ["season"] = Copy(q, "seasonNumber"),
            ["status"] = Text(q, "status"),
            ["state"] = Text(q, "trackedDownloadState"),
            ["health"] = Text(q, "trackedDownloadStatus"),
            ["size"] = Copy(q, "size"),
            ["left"] = Copy(q, "sizeleft"),
            ["time"] = Text(q, "timeleft"),
            ["client"] = Text(q, "downloadClient"),
            ["indexer"] = Text(q, "indexer"),
            ["messages"] = new JsonArray([.. messages.Select(s => (JsonNode)s)])
        };
    }

    private ContentResult Json(JsonNode node)
    {
        Response.Headers.CacheControl = "no-store";
        return Content(node.ToJsonString(), "application/json; charset=utf-8");
    }

    private ContentResult Change(Func<JsonObject> action)
    {
        try
        {
            return Json(action());
        }
        catch (ListException e)
        {
            var result = Json(new JsonObject { ["error"] = e.ToJson() });
            result.StatusCode = StatusCodes.Status400BadRequest;
            return result;
        }
    }

    private async Task<ActionResult> Run(Func<Task<JsonNode>> action)
    {
        try
        {
            return Json(await action().ConfigureAwait(false));
        }
        catch (ShownException e)
        {
            var result = Json(new JsonObject { ["error"] = e.ToJson() });
            result.StatusCode = StatusCodes.Status502BadGateway;
            return result;
        }
    }

    public record MineRequest(int[]? Movie, int[]? Tv);

    public record GrabRequest(string Guid, int IndexerId);

    public record AddRequest(int TmdbId, int? TvdbId, int? ProfileId, string? RootFolder, int[]? Seasons);
}
