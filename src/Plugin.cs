using Jellyfin.Plugin.HomeRows.Configuration;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.HomeRows;

public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
    }

    public static Plugin? Instance { get; private set; }

    public override string Name => "Home Rows";

    public override string Description => "Genre, trending and top-list rows on the home page, plus a page to troubleshoot requested media.";

    public override Guid Id => Guid.Parse("53d67a2e-35c9-4f69-b49b-2e7d42f82fb8");

    public IEnumerable<PluginPageInfo> GetPages() =>
    [
        new PluginPageInfo { Name = Name, EmbeddedResourcePath = "config.html", DisplayName = Name, EnableInMainMenu = true, MenuIcon = "view_list" }
    ];
}
