using System.Text;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.HomeRows;

/// <summary>Adds the plugin's script and style to Jellyfin's index.html while it is served. No file is changed.</summary>
public class ScriptInjector(ILogger<ScriptInjector> logger) : IStartupFilter
{
    private const string Marker = "HomeRows/app.js";

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(InvokeAsync);
        next(app);
    };

    private static bool IsIndex(string? path) => path is not null
        && (path.EndsWith("/web/index.html", StringComparison.OrdinalIgnoreCase)
            || path.EndsWith("/web/", StringComparison.OrdinalIgnoreCase));

    private async Task InvokeAsync(HttpContext context, Func<Task> next)
    {
        if (!HttpMethods.IsGet(context.Request.Method) || !IsIndex(context.Request.Path.Value))
        {
            await next().ConfigureAwait(false);
            return;
        }

        // Ask for the whole page, uncompressed, so it can be edited.
        foreach (var header in new[] { "Accept-Encoding", "Range", "If-Range", "If-None-Match", "If-Modified-Since" })
        {
            context.Request.Headers.Remove(header);
        }

        var original = context.Response.Body;
        using var buffer = new MemoryStream();
        context.Response.Body = buffer;
        try
        {
            await next().ConfigureAwait(false);
        }
        finally
        {
            context.Response.Body = original;
        }

        buffer.Position = 0;
        var isHtml = context.Response.StatusCode == 200
            && context.Response.ContentType?.Contains("text/html", StringComparison.OrdinalIgnoreCase) == true
            && !context.Response.Headers.ContainsKey("Content-Encoding");
        if (!isHtml)
        {
            await buffer.CopyToAsync(original, context.RequestAborted).ConfigureAwait(false);
            return;
        }

        var html = Encoding.UTF8.GetString(buffer.ToArray());
        var end = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        if (end >= 0 && !html.Contains(Marker, StringComparison.OrdinalIgnoreCase))
        {
            // Relative to /web/, so it also works behind a reverse proxy with a base path.
            var v = typeof(ScriptInjector).Assembly.ManifestModule.ModuleVersionId.ToString("N");
            html = html.Insert(end, $"<link rel=\"stylesheet\" href=\"../HomeRows/style.css?v={v}\"><script defer src=\"../HomeRows/text.js?v={v}\"></script><script defer src=\"../{Marker}?v={v}\"></script><script defer src=\"../HomeRows/requests.js?v={v}\"></script><script defer src=\"../HomeRows/lists.js?v={v}\"></script>");
        }
        else if (end < 0)
        {
            logger.LogWarning("Home Rows could not find where to add its script in index.html");
        }

        var bytes = Encoding.UTF8.GetBytes(html);
        context.Response.Headers.Remove("ETag");
        context.Response.Headers.Remove("Last-Modified");
        context.Response.Headers.Remove("Accept-Ranges");
        context.Response.ContentLength = bytes.Length;
        await original.WriteAsync(bytes, context.RequestAborted).ConfigureAwait(false);
    }
}
