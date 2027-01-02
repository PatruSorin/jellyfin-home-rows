# Home Rows for Jellyfin 12

- Rows below the home page banner: recently added movies and series, trending, "Because you watched", and genres that mix your movies with ones you can request. Cards are Jellyfin's own, and each row ends with a link to more. Use + to request a title and - to remove the request; a green mark means on the server, a purple clock requested.
- Top list pages: Top 100 movies and shows, Romanian films, popular titles, hidden gems, best of each decade. Administrators can edit them with the Edit button next to "Top lists": automatic lists built from rules, or lists of chosen titles, which can be pasted as text. Anyone can have a list made by chatting with an AI.
- A Requests page, opened from the navbar. Everyone sees how their own requests are doing (or all requests, if Seerr lets them view those). Administrators see every title, the last search, download errors and history, with buttons to search again, pick a release, or replace a stuck download.

Needs Jellyfin 12 and [Jellyfin Enhanced](https://github.com/n00bcodr/Jellyfin-Enhanced) 12.20 or newer, connected to Seerr.

## Install

1. Dashboard > Plugins > Catalog > gear icon, and add this repository:
   `https://raw.githubusercontent.com/PatruSorin/jellyfin-home-rows/main/manifest.json`
2. Install **Home Rows** from the catalog and restart Jellyfin.
3. Open Dashboard > Plugins > Home Rows, and check that both apps say "connected". The addresses and API keys come from Jellyfin Enhanced; fill in the fields only to use others.

## Lists from an AI chat

Optional. In Dashboard > Plugins > Home Rows, an administrator chooses who answers and saves an API key: [Groq](https://console.groq.com/keys), which has a free plan, or [Claude](https://platform.claude.com/), which bills each answer. All users share the limits and costs of that account.

Every user then has a button "Create with AI" next to "Top lists". They describe a list, change it by chatting, and can open it to play or request the titles. Administrators can also save it as a top list. 

The search page has a button "Ask AI" under the search box. It sends what was typed to the AI and opens a conversation to find a movie or series; the answers can be played or requested.

Messages are sent to the chosen service; your library is not. Titles are looked up in Seerr.

## Top lists as a file

The lists are kept in `Jellyfin.Plugin.HomeRows.lists.json`, in the `plugins/configurations` folder of Jellyfin. It appears after the first change; until then the standard lists in `src/Configuration/lists.json` are used. It can be edited by hand:

```json
[
  { "name": "80s sci-fi", "ranked": true, "rule": { "media": "movie", "order": "best", "genre": 878, "from": 1980, "to": 1989, "minVotes": 500 } },
  { "name": "Heist films", "titles": ["Heat (1995)", "Inside Man (2006)"] }
]
```

`order` is `best`, `popular` or `new`; the other rules are `language`, `maxVotes`, `minRating` and `maxRuntime`.

## Change it

- `src/Web/style.css` holds the whole look, `src/Web/app.js` the home rows, `src/Web/requests.js` the Requests page, `src/Web/lists.js` the page to edit the top lists and the AI chat. What the AI is told is in `src/AiChat.cs`.
- All texts are in `src/Web/text.js`, in English and Romanian. Words that Jellyfin has itself come from its own translations. To add a language, copy the `en` block and translate it.
- Build with the .NET 10 SDK: `dotnet build src -c Release`
- For a new release: raise `Version` in `src/Jellyfin.Plugin.HomeRows.csproj`, build, zip the three DLLs from `src/bin/Release/net10.0` into `dist`, and add an entry to `manifest.json` with the zip's MD5 checksum.