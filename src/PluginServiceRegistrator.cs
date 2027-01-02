using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace Jellyfin.Plugin.HomeRows;

public class PluginServiceRegistrator : IPluginServiceRegistrator
{
    public void RegisterServices(IServiceCollection serviceCollection, IServerApplicationHost applicationHost)
    {
        serviceCollection.AddSingleton<IStartupFilter, ScriptInjector>();
        serviceCollection.AddSingleton<ArrClient>();
        serviceCollection.AddSingleton<ListStore>();
        serviceCollection.AddSingleton<AiChat>();

        // Redirects are not followed: .NET would send the API key header on to the new address.
        serviceCollection.AddHttpClient(ArrClient.HttpClientName)
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
            {
                AllowAutoRedirect = false,
                UseCookies = false,
                ConnectTimeout = TimeSpan.FromSeconds(8)
            });
    }
}
