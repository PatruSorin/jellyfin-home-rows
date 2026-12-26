# Home Rows for Jellyfin 12

- Rows below the home page banner: trending, "Because you watched", and genres that mix your movies with ones you can request. Cards are Jellyfin's own, and each row ends with a link to more. Use + to request a title and - to remove the request; green marks what is on the server, orange what is requested.
- Top list pages: Top 100 movies and shows, Romanian films, popular titles, hidden gems, best of each decade.
- A Requests page for administrators, opened from the navbar: what each request is waiting for, the last search, download errors and history, with buttons to search again, pick a release, or replace a stuck download.

Needs Jellyfin 12 and [Jellyfin Enhanced](https://github.com/n00bcodr/Jellyfin-Enhanced) 12.20 or newer, connected to Seerr.

## Install

1. Dashboard > Plugins > Catalog > gear icon, and add this repository:
   `https://raw.githubusercontent.com/PatruSorin/jellyfin-home-rows/main/manifest.json`
2. Install **Home Rows** from the catalog and restart Jellyfin.
3. Open Dashboard > Plugins > Home Rows, and check that both apps say "connected". The addresses and API keys come from Jellyfin Enhanced; fill in the fields only to use others.

## Change it

- `src/Web/style.css` holds the whole look, `src/Web/app.js` the home rows, `src/Web/requests.js` the Requests page.
- Build with the .NET 10 SDK: `dotnet build src -c Release`
- For a new release: raise `Version` in `src/Jellyfin.Plugin.HomeRows.csproj`, build, zip the DLL into `dist`, and add an entry to `manifest.json` with the zip's MD5 checksum.