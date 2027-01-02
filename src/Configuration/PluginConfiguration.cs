using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.HomeRows.Configuration;

/// <summary>Settings, edited on the plugin's page in the dashboard.</summary>
public class PluginConfiguration : BasePluginConfiguration
{
    public string RadarrUrl { get; set; } = string.Empty;

    public string RadarrApiKey { get; set; } = string.Empty;

    /// <summary>Gets or sets the address your browser uses, when it differs from the server's.</summary>
    public string RadarrPublicUrl { get; set; } = string.Empty;

    public string SonarrUrl { get; set; } = string.Empty;

    public string SonarrApiKey { get; set; } = string.Empty;

    public string SonarrPublicUrl { get; set; } = string.Empty;

    /// <summary>Gets or sets who answers in the AI chat: "groq" or "claude". Without a key for it the chat is off.</summary>
    public string AiService { get; set; } = "groq";

    public string GroqApiKey { get; set; } = string.Empty;

    public string AnthropicApiKey { get; set; } = string.Empty;

    public int GenreRows { get; set; } = 8;

    public int BecauseRows { get; set; } = 2;

    public int CardsPerRow { get; set; } = 20;

    /// <summary>Gets or sets a comma separated list of genres to leave out.</summary>
    public string HideGenres { get; set; } = string.Empty;
}
