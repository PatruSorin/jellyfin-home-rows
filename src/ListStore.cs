using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.HomeRows;

/// <summary>
/// The top lists, kept in one JSON file beside the plugin settings, so that updating the plugin leaves it alone.
/// The file can be edited by hand. Without it, the lists that come with the plugin are used.
/// </summary>
public partial class ListStore(IApplicationPaths paths, ILogger<ListStore> logger)
{
    private const int MaxLists = 100;
    private const int MaxTitles = 500;

    // Readable: indented, and with letters such as "ș" as they are.
    private static readonly JsonSerializerOptions Readable = new() { WriteIndented = true, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
    private static readonly JsonDocumentOptions Forgiving = new() { AllowTrailingCommas = true, CommentHandling = JsonCommentHandling.Skip };

    private readonly Lock _lock = new();

    public string FilePath => Path.Combine(paths.PluginConfigurationsPath, "Jellyfin.Plugin.HomeRows.lists.json");

    /// <summary>The lists, plus a revision that has to be sent back when saving.</summary>
    public JsonObject Read()
    {
        lock (_lock)
        {
            string? text = null;
            JsonObject? error = null;
            JsonArray? lists = null;
            try
            {
                text = File.Exists(FilePath) ? File.ReadAllText(FilePath) : null;
                lists = text is null ? null : Clean(JsonNode.Parse(text, documentOptions: Forgiving));
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or JsonException or ListException)
            {
                error = (e as ShownException ?? (e is JsonException j
                    ? new ListException("badJson", ((j.LineNumber ?? 0) + 1).ToString(CultureInfo.InvariantCulture))
                    : new ListException("cannotRead"))).ToJson();
                logger.LogWarning("The top lists in {Path} could not be used, so the standard ones are shown: {Message}", FilePath, e.Message);
            }

            return new JsonObject
            {
                ["revision"] = Revision(text),
                ["custom"] = text is not null,
                ["file"] = Path.GetFileName(FilePath),
                ["error"] = error,
                ["lists"] = lists ?? Standard()
            };
        }
    }

    /// <summary>Replaces the lists. The version before is kept in a .bak file.</summary>
    public JsonObject Save(JsonNode? lists, string? revision)
    {
        var clean = Clean(lists);
        lock (_lock)
        {
            CheckRevision(revision);
            Write(() =>
            {
                Directory.CreateDirectory(paths.PluginConfigurationsPath);
                var fresh = FilePath + ".new";
                File.WriteAllText(fresh, clean.ToJsonString(Readable));
                Backup();
                File.Move(fresh, FilePath, true);
            });
        }

        return Read();
    }

    /// <summary>Goes back to the lists that come with the plugin. The own ones stay in the .bak file.</summary>
    public JsonObject Reset(string? revision)
    {
        lock (_lock)
        {
            CheckRevision(revision);
            Write(() =>
            {
                Backup();
                File.Delete(FilePath);
            });
        }

        return Read();
    }

    private static JsonArray Standard()
    {
        using var stream = typeof(Plugin).Assembly.GetManifestResourceStream("lists.json")!;
        return Clean(JsonNode.Parse(stream));
    }

    private static string Revision(string? text) => text is null ? "standard" : Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text)))[..16];

    // Two people, or two tabs, must not undo each other's changes unnoticed.
    private void CheckRevision(string? revision)
    {
        if (revision != Revision(File.Exists(FilePath) ? File.ReadAllText(FilePath) : null))
        {
            throw new ListException("changed");
        }
    }

    private void Backup()
    {
        if (File.Exists(FilePath))
        {
            File.Copy(FilePath, FilePath + ".bak", true);
        }
    }

    private void Write(Action action)
    {
        try
        {
            action();
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            logger.LogError(e, "The top lists could not be written to {Path}", FilePath);
            throw new ListException("cannotWrite");
        }
    }

    // Takes over only what is known and has the right shape, because this is shown to every user.
    private static JsonArray Clean(JsonNode? node)
    {
        if (((node as JsonObject)?["lists"] ?? node) is not JsonArray all)
        {
            throw new ListException("notArray");
        }

        if (all.Count > MaxLists)
        {
            throw new ListException("tooManyLists", MaxLists.ToString(CultureInfo.InvariantCulture));
        }

        return new JsonArray([.. all.Select((x, i) => (JsonNode)CleanList(x as JsonObject, i + 1))]);
    }

    private static JsonObject CleanList(JsonObject? x, int number)
    {
        string name = Text(x, "name", 80), preset = Text(x, "preset", 20);
        if (!PresetShape().IsMatch(preset))
        {
            preset = string.Empty;
        }

        if (name.Length == 0 && preset.Length == 0)
        {
            throw new ListException("noName", $"{number}");
        }

        var list = new JsonObject();
        Put(list, "name", name);
        Put(list, "preset", preset);
        if ((x!["ranked"] as JsonValue)?.TryGetValue<bool>(out var ranked) == true && ranked)
        {
            list["ranked"] = true;
        }

        var label = name.Length > 0 ? name : preset;
        if (x["titles"] is JsonArray titles)
        {
            if (titles.Count > MaxTitles)
            {
                throw new ListException("tooManyTitles", label, MaxTitles.ToString(CultureInfo.InvariantCulture));
            }

            list["titles"] = new JsonArray([.. titles.Select(CleanTitle).OfType<JsonObject>()]);
        }
        else if (x["rule"] is JsonObject rule)
        {
            list["rule"] = CleanRule(rule);
        }
        else
        {
            throw new ListException("needsContent", label);
        }

        return list;
    }

    private static JsonObject CleanRule(JsonObject x)
    {
        var order = Text(x, "order", 10);
        var rule = new JsonObject
        {
            ["media"] = Text(x, "media", 10) is "tv" ? "tv" : "movie",
            ["order"] = order is "best" or "new" ? order : "popular"
        };
        PutNumber(rule, x, "from", 1870, 2100);
        PutNumber(rule, x, "to", 1870, 2100);
        PutNumber(rule, x, "genre", 1, 999999);
        if (LanguageShape().IsMatch(Text(x, "language", 2)))
        {
            rule["language"] = Text(x, "language", 2);
        }

        PutNumber(rule, x, "minVotes", 1, 999999);
        PutNumber(rule, x, "maxVotes", 1, 999999);
        PutNumber(rule, x, "minRating", 1, 10);
        PutNumber(rule, x, "maxRuntime", 1, 999);
        return rule;
    }

    // A title can also be a plain text such as "Heat (1995)"; the page looks it up then.
    private static JsonObject? CleanTitle(JsonNode? node)
    {
        if (node is JsonValue v && v.TryGetValue<string>(out var text))
        {
            var m = TitleShape().Match(text);
            node = m.Success
                ? new JsonObject { ["title"] = m.Groups[1].Value, ["year"] = double.Parse(m.Groups[2].Value, CultureInfo.InvariantCulture) }
                : new JsonObject { ["title"] = text };
        }

        var x = node as JsonObject;
        var title = new JsonObject();
        Put(title, "title", Text(x, "title", 200));
        PutNumber(title, x, "year", 1870, 2100);
        PutNumber(title, x, "tmdb", 1, int.MaxValue);
        if (title["title"] is null && title["tmdb"] is null)
        {
            return null;
        }

        if (Text(x, "type", 10) is "tv" or "movie")
        {
            title["type"] = Text(x, "type", 10);
        }

        foreach (var image in new[] { "poster", "backdrop" })
        {
            if (ImageShape().IsMatch(Text(x, image, 100)))
            {
                title[image] = Text(x, image, 100);
            }
        }

        PutNumber(title, x, "rating", 0.1, 10);
        if (LanguageShape().IsMatch(Text(x, "language", 2)))
        {
            title["language"] = Text(x, "language", 2);
        }

        if (x?["genres"] is JsonArray genres)
        {
            title["genres"] = new JsonArray([.. genres.OfType<JsonValue>().Where(g => g.TryGetValue<int>(out _)).Take(20).Select(g => g.DeepClone())]);
        }

        return title;
    }

    private static string Text(JsonObject? x, string name, int max)
    {
        var text = x?[name] is JsonValue v && v.TryGetValue<string>(out var s) ? s.Trim() : string.Empty;
        return text.Length > max ? text[..max] : text;
    }

    private static void Put(JsonObject target, string name, string value)
    {
        if (value.Length > 0)
        {
            target[name] = value;
        }
    }

    private static void PutNumber(JsonObject target, JsonObject? x, string name, double min, double max)
    {
        double number;
        if (x?[name] is not JsonValue v
            || !(v.TryGetValue(out number) || (v.TryGetValue<string>(out var s) && double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out number)))
            || !(number >= min && number <= max))
        {
            return;
        }

        target[name] = number == Math.Floor(number) ? JsonValue.Create((int)number) : JsonValue.Create(Math.Round(number, 1));
    }

    [GeneratedRegex("^[A-Za-z0-9]{1,20}$")]
    private static partial Regex PresetShape();

    [GeneratedRegex("^[a-z]{2}$")]
    private static partial Regex LanguageShape();

    [GeneratedRegex(@"^/[A-Za-z0-9_\-]+\.(jpg|png|webp|svg)$")]
    private static partial Regex ImageShape();

    [GeneratedRegex(@"^\s*(.+?)\s*\((\d{4})\)\s*$")]
    private static partial Regex TitleShape();
}

/// <summary>A problem with the lists that is worth showing as it is.</summary>
public class ListException(string key, params string[] args) : ShownException(key, args);
