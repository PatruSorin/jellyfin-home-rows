/* Home Rows: rows below the home banner and the Top list pages. Runs in the browser. */
(function () {
    'use strict';
    if (window.__homeRows) return;
    window.__homeRows = true;

    // The first four are replaced by the values from the plugin's settings page.
    const CONFIG = {
        genreRows: 8, becauseRows: 2, cardsPerRow: 20, hideGenres: [],
        minVotes: 100,           // skip obscure suggestions with fewer TMDB votes
        imageBase: 'https://image.tmdb.org/t/p/w342', backdropBase: 'https://image.tmdb.org/t/p/w780'
    };

    const TEXT = {
        en: {
            trending: 'Trending now', because: 'Because you watched {0}', lists: 'Top lists', request: 'Request',
            movie: 'Movie', tv: 'Series', requested: 'Requested', onServer: 'On the server', cancel: 'Remove request', failed: 'That did not work. Try again in a moment.',
            cancelTitle: 'Remove this request?', cancelYes: 'Remove request', cancelNo: 'Keep it',
            cancelAsk: '\u201c{0}\u201d will no longer be downloaded.', adminOnly: 'This request is already approved, or was made by someone else. An administrator can cancel it.',
            close: 'Close', loading: 'Loading\u2026', empty: 'Nothing to show here.',
            error: 'Could not load this list from Seerr.', needUpdate: 'This list needs Jellyfin Enhanced 12.20 or newer.',
            topMovies: 'Top 100 movies', topShows: 'Top 100 shows', popMovies: 'Popular movies', popShows: 'Popular shows',
            gems: 'Hidden gems', recent: 'Best of the 2020s', d2010: 'Best of the 2010s', d2000: 'Best of the 2000s', d1990: 'Best of the 1990s', classics: 'Classics before 1980',
            waiting: '\u201c{0}\u201d is waiting for approval in Seerr.', added: 'Seerr did not pass \u201c{0}\u201d on, so it was added directly.', notAdded: '\u201c{0}\u201d is not being downloaded.',
            thinksHas: 'Seerr thinks \u201c{0}\u201d is already on the server, so it will not be downloaded. An administrator can add it.',
            romanian: 'Romanian films', more: 'More', moreOf: 'More: {0}', edit: 'Edit', openIn: 'Open in {0}'
        },
        ro: {
            trending: '\u00cen tendin\u021be acum', because: 'Pentru c\u0103 ai v\u0103zut {0}', lists: 'Topuri', request: 'Solicit\u0103',
            movie: 'Film', tv: 'Serial', requested: 'Solicitat', onServer: 'Pe server', cancel: 'Renun\u021b\u0103 la solicitare', failed: 'Nu a func\u021bionat. \u00cencearc\u0103 din nou peste c\u00e2teva momente.',
            cancelTitle: 'Renun\u021bi la solicitare?', cancelYes: 'Renun\u021b\u0103', cancelNo: 'P\u0103streaz\u0103',
            cancelAsk: '\u201e{0}\u201d nu va mai fi desc\u0103rcat.', adminOnly: 'Solicitarea este deja aprobat\u0103 sau a fost f\u0103cut\u0103 de altcineva. O poate anula un administrator.',
            close: '\u00cenchide', loading: 'Se \u00eencarc\u0103\u2026', empty: 'Nimic de afi\u0219at aici.',
            error: 'Lista nu a putut fi \u00eenc\u0103rcat\u0103 din Seerr.', needUpdate: 'Lista necesit\u0103 Jellyfin Enhanced 12.20 sau mai nou.',
            topMovies: 'Top 100 filme', topShows: 'Top 100 seriale', popMovies: 'Filme populare', popShows: 'Seriale populare',
            gems: 'Comori ascunse', recent: 'Cele mai bune din anii 2020', d2010: 'Cele mai bune din anii 2010', d2000: 'Cele mai bune din anii 2000', d1990: 'Cele mai bune din anii 1990', classics: 'Clasice de dinainte de 1980',
            waiting: '\u201e{0}\u201d a\u0219teapt\u0103 aprobarea \u00een Seerr.', added: 'Seerr nu a trimis mai departe \u201e{0}\u201d, a\u0219a c\u0103 a fost ad\u0103ugat direct.', notAdded: '\u201e{0}\u201d nu se descarc\u0103.',
            thinksHas: 'Seerr crede c\u0103 \u201e{0}\u201d este deja pe server, deci nu va fi desc\u0103rcat. \u00cel poate ad\u0103uga un administrator.',
            romanian: 'Filme rom\u00e2ne\u0219ti', more: 'Mai multe', moreOf: 'Mai multe: {0}', edit: 'Editeaz\u0103', openIn: 'Deschide \u00een {0}'
        }
    };
    const t = (key, arg) => {
        const lang = (document.documentElement.lang || navigator.language || 'en').slice(0, 2);
        return (TEXT[lang] || TEXT.en)[key].replace('{0}', () => arg);
    };

    // Genre names as Jellyfin may store them (English or Romanian) -> TMDB movie genre id.
    const GENRES = {
        action: 28, actiune: 28, adventure: 12, aventuri: 12, animation: 16, animatie: 16, comedy: 35, comedie: 35,
        crime: 80, crima: 80, documentary: 99, documentar: 99, drama: 18, family: 10751, familie: 10751,
        fantasy: 14, fantastic: 14, history: 36, istoric: 36, horror: 27, groaza: 27, music: 10402, muzica: 10402,
        mystery: 9648, mister: 9648, romance: 10749, romantic: 10749, 'science fiction': 878, 'sci-fi': 878, sf: 878,
        'tv movie': 10770, 'film tv': 10770, thriller: 53, war: 10752, razboi: 10752, western: 37
    };
    const genreId = name => GENRES[name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()];

    // ---------- Data ----------
    const api = () => window.ApiClient;
    const userId = () => api().getCurrentUserId();
    const seerrUrl = path => api().getUrl('/JellyfinEnhanced/jellyseerr' + path);
    const cache = new Map();

    // What the home page showed last time is kept in this browser, for the signed-in user only, so the rows
    // are there at once on the next visit. Everything is asked for again in the background.
    const KEEP = 7 * 86400000;
    const who = () => api().serverId() + ':' + userId();
    const wait = ms => new Promise(done => setTimeout(done, ms));
    let dbPromise = null;
    function kept(mode, run) {
        dbPromise = dbPromise || new Promise(done => {
            try {
                const r = indexedDB.open('home-rows', 1);
                r.onupgradeneeded = () => r.result.createObjectStore('kept');
                r.onsuccess = () => done(r.result);
                r.onerror = r.onblocked = () => done(null);
            } catch (e) { done(null); }   // private windows can refuse; everything still works, only slower
        });
        return dbPromise.then(db => db && new Promise(done => {
            try {
                const q = run(db.transaction('kept', mode).objectStore('kept'));
                q.onsuccess = () => done(q.result);
                q.onerror = () => done(null);
            } catch (e) { done(null); }
        }));
    }
    async function recall(name) {
        const me = who(), r = await kept('readonly', s => s.get(name));
        return r && r.who === me && Date.now() - r.at < KEEP ? r : null;
    }
    const keep = (name, value, me) => kept('readwrite', s => s.put({ who: me, at: Date.now(), value }, name));
    // Removes what belongs to another user or has not been used for a week.
    async function tidy() {
        const me = who(), names = await kept('readonly', s => s.getAllKeys()) || [];
        for (const name of names) {
            const r = await kept('readonly', s => s.get(name));
            if (r && (r.who !== me || Date.now() - r.at > KEEP)) await kept('readwrite', s => s.delete(name));
        }
    }

    // Background work waits for the page to settle, then runs one at a time.
    let line = null;
    const later = run => { line = (line || wait(3000)).then(run).catch(e => console.warn('[Home Rows] refresh', e)); };

    // Last visit's answer if there is one, with a fresh one following; otherwise the fresh one.
    async function remembered(name, load, changed, now) {
        const me = who(), fresh = async () => {
            const value = await load();
            if (who() === me && (!Array.isArray(value) || value.length)) keep(name, value, me);
            return value;
        };
        const old = await recall(name);
        if (!old) return fresh();
        const update = async () => { if (who() === me) { const value = await fresh(); if (who() === me) changed(value); } };
        if (now) update().catch(e => console.warn('[Home Rows] refresh', e)); else later(update);
        return old.value;
    }

    const askList = path => Promise.resolve(api().ajax({
        type: 'GET', url: seerrUrl(path), dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() }
    })).then(r => (r && r.results) || []);

    // home: a list for the home page, which is remembered between visits.
    function seerr(path, home) {
        if (!cache.has(path)) {
            const p = home ? remembered('seerr:' + path, () => askList(path), list => { cache.set(path, Promise.resolve(list)); statesChanged(list); }) : askList(path);
            p.catch(() => { if (cache.get(path) === p) cache.delete(path); });
            cache.set(path, p);
        }
        return cache.get(path);
    }

    const keyOf = (type, id) => type + ':' + id;

    // What was requested or cancelled here. Kept for a while, also over a reload, because Jellyfin Enhanced
    // goes on giving out the lists it loaded before a cancellation for up to ten minutes.
    const RECENT = 'hr-recent-requests';
    let recent = {};
    try { recent = JSON.parse(sessionStorage.getItem(RECENT)) || {}; } catch (e) { /* start empty */ }
    function remember(key, on) {
        if (key) recent[key] = { on, at: Date.now() }; else recent = {};
        try { sessionStorage.setItem(RECENT, JSON.stringify(recent)); } catch (e) { /* kept in memory only */ }
    }
    const loadedAt = Date.now();
    function isRequested(card) {
        const r = recent[keyOf(card.type, card.tmdb)];
        return r && (r.at > loadedAt || Date.now() - r.at < 900000) ? r.on : card.requested;
    }
    let libraryPromise = null, freshLibrary = null;

    function indexed(items) {
        const byTmdb = new Map();
        for (const i of items) {
            const id = i.ProviderIds && i.ProviderIds.Tmdb;
            if (id) byTmdb.set(keyOf(i.Type === 'Series' ? 'tv' : 'movie', id), i);
        }
        return { items, byTmdb };
    }

    // Everything owned, indexed by TMDB id, so ownership is right even if Seerr's scan is behind.
    function library() {
        if (!libraryPromise) {
            const load = () => {
                const p = freshLibrary = Promise.resolve(api().getItems(userId(), {
                    IncludeItemTypes: 'Movie,Series', Recursive: true, Fields: 'ProviderIds,Genres,ProductionLocations',
                    EnableImageTypes: 'Primary', ImageTypeLimit: 1, EnableTotalRecordCount: false
                })).then(r => indexed(r.Items || []));
                p.catch(() => { if (freshLibrary === p) freshLibrary = null; });
                return p.then(l => l.items);
            };
            const p = libraryPromise = remembered('library', load, items => { const lib = indexed(items); libraryPromise = Promise.resolve(lib); libraryChanged(lib); }, true).then(indexed);
            p.catch(() => { if (libraryPromise === p) libraryPromise = null; });
        }
        return libraryPromise;
    }
    // Never last visit's copy.
    const currentLibrary = () => library().then(l => freshLibrary || l);

    const fromLibrary = i => ({
        owned: true, item: i, itemId: i.Id, title: i.Name, year: i.ProductionYear || '',
        type: i.Type === 'Series' ? 'tv' : 'movie', tmdb: i.ProviderIds && i.ProviderIds.Tmdb,
        poster: i.ImageTags && i.ImageTags.Primary
            ? api().getUrl('Items/' + i.Id + '/Images/Primary', { fillWidth: 342, quality: 90, tag: i.ImageTags.Primary }) : ''
    });

    function fromSeerr(r, lib) {
        const type = r.mediaType === 'tv' ? 'tv' : 'movie';
        const mine = lib.byTmdb.get(keyOf(type, r.id));
        if (mine) return Object.assign(fromLibrary(mine), { rating: r.voteAverage });
        const status = (r.mediaInfo && r.mediaInfo.status) || 0;
        return {
            owned: false, tmdb: r.id, type, title: r.title || r.name || '', raw: r,
            year: (r.releaseDate || r.firstAirDate || '').slice(0, 4), rating: r.voteAverage,
            poster: r.posterPath ? CONFIG.imageBase + r.posterPath : '',
            requested: [2, 3, 4, 5].includes(status), status
        };
    }

    // Drops people, collections, blocklisted titles and duplicates.
    function clean(list) {
        const seen = new Set();
        return list.filter(r => {
            if (r.mediaType === 'person' || r.mediaType === 'collection') return false;
            if (r.mediaInfo && r.mediaInfo.status === 6) return false;
            const k = keyOf(r.mediaType === 'tv' ? 'tv' : 'movie', r.id);
            return !seen.has(k) && seen.add(k);
        });
    }

    // Each title once: a film can come from the library and from Seerr, or be in the library as two copies.
    function unique(cards, seen = new Set()) {
        return cards.filter(c => { const k = c.tmdb ? keyOf(c.type, c.tmdb) : c.itemId; return !seen.has(k) && seen.add(k); });
    }

    const shuffle = list => {
        const a = list.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };

    // Alternates owned and requestable titles; when one side runs out the other fills the row.
    function mix(owned, wanted) {
        const out = [], seen = new Set();
        owned = unique(owned, seen);
        wanted = unique(wanted, seen);
        for (let i = 0; out.length < CONFIG.cardsPerRow && (i < owned.length || i < wanted.length); i++) {
            if (i < owned.length) out.push(owned[i]);
            if (i < wanted.length) out.push(wanted[i]);
        }
        return out.slice(0, CONFIG.cardsPerRow);
    }

    // Titles watched recently; their recommendations drive the personal rows.
    let playedPromise = null;
    function played() {
        if (!playedPromise) {
            const p = playedPromise = remembered('played', () => api().getItems(userId(), {
                IncludeItemTypes: 'Movie,Episode', Recursive: true, Filters: 'IsPlayed',
                SortBy: 'DatePlayed', SortOrder: 'Descending', Limit: 60, EnableTotalRecordCount: false
            }).then(r => (r.Items || []).map(i => i.SeriesId || i.Id)), () => { /* used on the next visit */ });
            p.catch(() => { if (playedPromise === p) playedPromise = null; });
        }
        return playedPromise;
    }
    async function seeds() {
        const [lib, ids] = await Promise.all([library(), played()]);
        const byId = new Map(lib.items.map(i => [i.Id, i]));
        return [...new Set(ids)].map(id => byId.get(id)).filter(i => i && i.ProviderIds && i.ProviderIds.Tmdb).slice(0, 8);
    }
    const recsPath = i => '/' + (i.Type === 'Series' ? 'tv' : 'movie') + '/' + i.ProviderIds.Tmdb + '/recommendations';
    const recsOf = item => seerr(recsPath(item) + '?page=1', true).then(clean);

    let personalPromise = null;
    function personal() {
        if (!personalPromise) personalPromise = seeds().then(list => Promise.all(list.map(i => recsOf(i).catch(() => [])))).then(all => all.flat())
            .catch(() => { personalPromise = null; return []; });
        return personalPromise;
    }

    async function genreCards(name, id) {
        const lib = await library();
        const inGenre = lib.items.filter(i => i.Type === 'Movie' && (i.Genres || []).includes(name));
        const unseen = i => !(i.UserData && i.UserData.Played);
        const owned = shuffle(inGenre.filter(unseen)).concat(shuffle(inGenre.filter(i => !unseen(i)))).map(fromLibrary);
        const [mine, popular] = await Promise.all([
            Promise.race([personal(), wait(1200).then(() => [])]),   // a nice extra, not worth a long wait
            seerr('/discover/movies/genre/' + id + '?page=1', true).catch(() => [])
        ]);
        const recs = mine
            .filter(r => r.mediaType !== 'tv' && (r.genreIds || []).includes(id));
        const wanted = clean(recs.concat(popular))
            .filter(r => (r.voteCount || 0) >= CONFIG.minVotes)
            .map(r => fromSeerr(r, lib)).filter(c => !c.owned);
        return mix(owned, wanted);
    }

    // Jellyfin knows the original language only of titles refreshed recently, so the first country is the fallback.
    const isRomanian = i => i.Type === 'Movie' && (i.OriginalLanguage ? /^(ro|ron|rum)\b/i.test(i.OriginalLanguage) : /^rom[a\u00e2]nia$/i.test((i.ProductionLocations || [])[0] || ''));

    const ROMANIAN = '/discover/movies?language=ro&page=';
    const ROMANIAN_LIST = { preset: 'romanian', rule: { media: 'movie', order: 'popular', language: 'ro' } };

    // One page of Romanian films; the first starts with the ones in the library.
    async function romanianPage(n) {
        const lib = await library();
        const all = await seerr(ROMANIAN + n, n === 1);
        const films = clean(all).filter(r => r.originalLanguage === 'ro');
        // Older Jellyfin Enhanced versions silently ignore the language, so check the answer.
        if (n === 1 && all.length && !films.length) throw Object.assign(new Error('language ignored'), { outdated: true });
        const cards = films.map(r => fromSeerr(r, lib));
        return { cards: n === 1 ? lib.items.filter(isRomanian).map(fromLibrary).concat(cards) : cards, end: !all.length };
    }

    async function feedPage(path, n) {
        const lib = await library(), all = await seerr(path + '?page=' + n);
        return { cards: clean(all).map(r => fromSeerr(r, lib)), end: !all.length };
    }

    // ---------- Radarr and Sonarr links (administrators only) ----------
    let admin = null, adminFor = null, links = null;
    async function isAdmin() {
        const id = api() && userId();
        if (!id) return false;
        if (adminFor !== id) {
            adminFor = id;
            admin = api().getCurrentUser().then(u => !!(u.Policy && u.Policy.IsAdministrator), () => { adminFor = null; return false; });
        }
        return admin;
    }

    async function appLinks() {
        if (!await isAdmin()) return { movie: {}, tv: {} };
        if (!links) {
            const p = links = Promise.resolve(api().ajax({ type: 'GET', url: api().getUrl('/HomeRows/Links'), dataType: 'json' }));
            p.catch(() => { if (links === p) links = null; });
        }
        return links;
    }

    function appLink(app, url) {
        const a = el('a', 'hr-applink', app + ' \u2197');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.title = t('openIn', app);
        a.setAttribute('aria-label', t('openIn', app));
        return a;
    }

    // Adds the Radarr or Sonarr button to the hovered card of a requested title.
    async function addAppLink(e) {
        const card = e.hrCard, bar = e.querySelector('.cardOverlayButton-br.flex');
        try {
            const all = await appLinks(), url = all[card.type][card.tmdb];
            // Seerr can go on calling a title requested or available after Radarr or Sonarr lost it. Offer it again then.
            if (!url && card.requested && card.status > 2 && all.complete && all.complete[card.type]) {
                card.requested = false;
                paintWanted(e);
                return;
            }
            if (!bar || !url || bar.firstChild || !isRequested(card)) return;
            const a = appLink(card.type === 'tv' ? 'Sonarr' : 'Radarr', url);
            a.className = 'cardOverlayButton cardOverlayButton-hover paper-icon-button-light hr-open-app';
            a.innerHTML = '<span class="material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover open_in_new" aria-hidden="true"></span>';
            a.onclick = k => k.stopPropagation();
            bar.append(a);
        } catch (err) { console.warn('[Home Rows] links', err); }
    }

    // ---------- Requests ----------
    const cardsOf = key => [...document.querySelectorAll('.hr-want')].filter(e => e.dataset.hrKey === key);
    const busy = new Set();

    function setRequested(key, on) {
        remember(key, on);
        cardsOf(key).forEach(paintWanted);
    }
    // Requests made in Jellyfin Enhanced's own windows.
    document.addEventListener('jellyseerr-media-requested', e => {
        if (e.detail && !e.detail.is4k) setRequested(keyOf(e.detail.mediaType, e.detail.tmdbId), true);
    });

    async function askSeerr(card) {
        const je = window.JellyfinEnhanced && window.JellyfinEnhanced.jellyseerrAPI;
        if (je && typeof je.requestMedia === 'function') {
            // Preferred: also applies your Seerr override rules.
            return je.requestMedia(card.tmdb, card.type, {}, false, card.raw);
        } else {
            const body = { mediaType: card.type, mediaId: Number(card.tmdb) };
            if (card.type === 'tv') body.seasons = 'all';
            return api().ajax({
                type: 'POST', url: seerrUrl('/request'), data: JSON.stringify(body),
                contentType: 'application/json', dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() }
            });
        }
    }

    // What an error says, from Jellyfin Enhanced's client or Jellyfin's own.
    async function reason(err) {
        const body = err && (err.responseJSON || (typeof err.json === 'function' ? await err.json().catch(() => null) : null));
        return (body && (body.message || (typeof body.error === 'string' && body.error))) || '';
    }

    async function sendRequest(card) {
        const key = keyOf(card.type, card.tmdb), boss = await isAdmin();
        let request, refused = false;
        try { request = await askSeerr(card); } catch (err) {
            // 409: Seerr already has a request, or believes nothing is left to request. Radarr or Sonarr may still not have it.
            if (!boss || err.status !== 409) throw err;
            request = (await requestsFor(card)).find(q => [1, 2, 4].includes(q.status));
            if (!request && card.type === 'movie') throw err;
            refused = true;
        }
        request = request || {};
        // 5: Seerr thinks the title is on the server, closes the request at once and passes nothing on.
        if (request.status === 5 && !boss) {
            setRequested(key, false);   // Jellyfin Enhanced has already announced it as requested
            throw new Error(t('thinksHas', card.title));
        }
        setRequested(key, true);
        if (request.status === 1) window.Dashboard.alert(t('waiting', card.title));
        else if (boss) deliver(card, request, refused || request.status === 5).catch(e => console.warn('[Home Rows] delivery check', e));
    }

    // Makes sure a requested title really arrives in Radarr or Sonarr, and adds it there if Seerr did not.
    async function deliver(card, request, now) {
        const key = keyOf(card.type, card.tmdb);
        for (const wait of now ? [0] : [5000, 15000]) {
            await new Promise(done => setTimeout(done, wait));
            if (!isRequested(card)) return;
            links = null;
            const all = await appLinks();
            if (all[card.type][card.tmdb]) { cardsOf(key).forEach(addAppLink); return; }
            if (!all.complete || !all.complete[card.type]) return;   // not connected or not readable, so nothing can be said
        }
        try {
            let tvdbId = (request.media && request.media.tvdbId) || null;
            if (card.type === 'tv' && !tvdbId) {
                const show = await api().ajax({ type: 'GET', url: seerrUrl('/tv/' + card.tmdb), dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() } });
                tvdbId = (show && show.externalIds && show.externalIds.tvdbId) || null;
            }
            if (!isRequested(card)) return;
            await api().ajax({
                type: 'POST', url: api().getUrl('/HomeRows/' + (card.type === 'tv' ? 'sonarr' : 'radarr') + '/Add'), contentType: 'application/json', dataType: 'json',
                data: JSON.stringify({ tmdbId: Number(card.tmdb), tvdbId, profileId: request.profileId || null, rootFolder: request.rootFolder || null, seasons: (request.seasons || []).map(x => x.seasonNumber) })
            });
            window.Dashboard.alert(t('added', card.title));
            links = null;
            cardsOf(key).forEach(addAppLink);
        } catch (err) {
            console.warn('[Home Rows] adding directly failed', err);
            setRequested(key, false);
            window.Dashboard.alert((t('notAdded', card.title) + ' ' + await reason(err)).trim());
        }
    }

    // The Seerr requests for a title that this user can see.
    async function requestsFor(card) {
        const found = [];
        for (let skip = 0; ; skip += 500) {
            const r = await api().ajax({ type: 'GET', url: seerrUrl('/request?take=500&skip=' + skip), dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() } });
            const list = (r && r.results) || [];
            found.push(...list.filter(q => q.type === card.type && !q.is4k && q.media && String(q.media.tmdbId) === String(card.tmdb)));
            if (list.length < 500) return found;
        }
    }

    const stopDownload = card => api().ajax({ type: 'POST', url: api().getUrl('/HomeRows/' + (card.type === 'tv' ? 'sonarr' : 'radarr') + '/Cancel', { tmdbId: card.tmdb }), dataType: 'json' });

    // Seerr only forgets the request, so Radarr or Sonarr has to be told to stop as well.
    async function cancelRequest(card) {
        const key = keyOf(card.type, card.tmdb), list = await requestsFor(card);
        if (await isAdmin()) await stopDownload(card);
        // Only an administrator can stop a download, and a pending request has none yet.
        else if (!list.length || list.some(q => q.status !== 1)) throw new Error(t('adminOnly'));
        for (const q of list) await api().ajax({ type: 'DELETE', url: api().getUrl('/JellyfinEnhanced/arr/requests/' + q.id), dataType: 'json' });
        const fresh = recent[key] && recent[key].on && Date.now() - recent[key].at < 60000;
        links = null;
        setRequested(key, false);
        // Cancelled right after requesting: Seerr may still be passing the title on, so look once more.
        if (fresh && await isAdmin()) {
            setTimeout(() => { if (!isRequested(card)) stopDownload(card).catch(e => console.warn('[Home Rows] second check', e)); }, 15000);
        }
    }

    async function toggleRequest(card) {
        const key = keyOf(card.type, card.tmdb), on = isRequested(card);
        if (busy.has(key)) return;
        if (on && !await new Promise(done => window.Dashboard.confirm({ title: t('cancelTitle'), text: t('cancelAsk', card.title), confirmText: t('cancelYes'), cancelText: t('cancelNo'), primary: 'delete' }, null, done))) return;
        if (busy.has(key) || isRequested(card) !== on) return;   // changed while the question was open
        busy.add(key);
        cardsOf(key).forEach(paintWanted);
        try { await (on ? cancelRequest : sendRequest)(card); } catch (err) {
            console.warn('[Home Rows] request change failed', err);
            const own = err instanceof Error && [t('adminOnly'), t('thinksHas', card.title)].includes(err.message);
            window.Dashboard.alert(own ? err.message : await reason(err) || t('failed'));
        }
        busy.delete(key);
        cardsOf(key).forEach(paintWanted);
    }

    // ---------- Interface ----------
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    };
    // Posters are fetched when they are about to be seen, also sideways.
    const posters = new IntersectionObserver(entries => {
        for (const x of entries) if (x.isIntersecting) {
            posters.unobserve(x.target);
            x.target.style.backgroundImage = 'url("' + encodeURI(x.target.hrPoster) + '")';
        }
    }, { rootMargin: '400px 0px', scrollMargin: '400px 500px' });
    const setPoster = (e, url) => { e.hrPoster = url; posters.observe(e); };

    const button = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const layout = name => document.documentElement.classList.contains('layout-' + name);
    // Jellyfin's card sizes: one for rows, one for grids.
    const ROW = 'overflowPortrait', GRID = 'portrait';

    function openCard(card) {
        const info = window.JellyfinEnhanced && window.JellyfinEnhanced.jellyseerrMoreInfo;
        if (info && typeof info.open === 'function') info.open(Number(card.tmdb), card.type);
        else window.open('https://www.themoviedb.org/' + card.type + '/' + Number(card.tmdb), '_blank', 'noopener');
    }

    // The coloured mark in the top right corner, next to Jellyfin's own.
    // Requested is the clock of Jellyfin Enhanced's Seerr cards (its ui-icons.js).
    const CLOCK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z"></path></svg>';
    const stateMark = state => '<div class="indicator hr-state hr-state-' + state + '" role="img" title="' + esc(t(state)) + '" aria-label="' + esc(t(state)) + '">' + (state === 'onServer' ? '<span class="material-icons indicatorIcon dns" aria-hidden="true"></span>' : CLOCK) + '</div>';

    // The Movie or Series tag of the same Seerr cards, with their wording once Jellyfin Enhanced has loaded it.
    function typeTag(type) {
        const je = window.JellyfinEnhanced, key = 'jellyseerr_card_badge_' + (type === 'tv' ? 'series' : 'movie');
        const text = je && typeof je.t === 'function' ? je.t(key) : '';
        return '<div class="hr-type hr-type-' + type + '">' + esc(text && text !== key ? text : t(type)) + '</div>';
    }

    // Jellyfin Enhanced moves its corner tags below an indicator box that stands beside them.
    const TAG_SPACE = '<div class="cardIndicators"></div>';

    // The card Jellyfin draws itself (its cardBuilder.js). Inside an emby-itemscontainer its own code runs
    // play, watched, favourite and the menu, and Jellyfin Enhanced adds its tags as on any other card.
    function ownedCard(card, shape, title) {
        const i = card.item, u = i.UserData || {}, server = esc(i.ServerId || api().serverId()), id = esc(i.Id), type = esc(i.Type);
        const url = '#/details?id=' + id + '&serverId=' + server;
        const ref = 'data-id="' + id + '" data-serverid="' + server + '"';
        const over = 'cardOverlayButton cardOverlayButton-hover itemAction paper-icon-button-light';
        const icon = (name, more) => '<span class="material-icons cardOverlayButtonIcon ' + name + ' ' + (more || '') + '" aria-hidden="true"></span>';
        const played = !!u.Played, fav = !!u.IsFavorite, progress = u.PlayedPercentage > 0 && u.PlayedPercentage < 100;
        let mark = '';   // Jellyfin's own mark: episodes left, or watched
        if (u.UnplayedItemCount) mark = '<div class="countIndicator indicator">' + (u.UnplayedItemCount >= 100 ? '99+' : Number(u.UnplayedItemCount)) + '</div>';
        else if (played) mark = '<div class="playedIndicator indicator"><span class="material-icons indicatorIcon check" aria-hidden="true"></span></div>';
        const box = el('div');
        box.innerHTML = '<div class="card ' + shape + 'Card card-withuserdata' + (layout('desktop') ? ' card-hoverable' : '') + '" ' + ref + ' data-type="' + type + '" data-isfolder="' + !!i.IsFolder + '"'
            + (i.MediaType ? ' data-mediatype="' + esc(i.MediaType) + '"' : '') + (u.PlaybackPositionTicks ? ' data-positionticks="' + Number(u.PlaybackPositionTicks) + '"' : '') + '>'
            + '<div class="cardBox cardBox-bottompadded"><div class="cardScalable"><div class="cardPadder cardPadder-' + shape + '"></div>'
            + '<a href="' + url + '" data-action="link" class="cardImageContainer coveredImage cardContent itemAction" role="img" aria-label="' + esc(i.Name) + '">'
            + typeTag(card.type) + '<div class="cardIndicators">' + stateMark('onServer') + mark + '</div>'
            + (card.poster ? '' : '<div class="cardText cardDefaultText">' + esc(i.Name) + '</div>')
            + (progress ? '<div class="innerCardFooter fullInnerCardFooter innerCardFooterClear"><div class="itemProgressBar"><div class="itemProgressBarForeground" style="width:' + Number(u.PlayedPercentage) + '%"></div></div></div>' : '')
            + '</a>' + TAG_SPACE
            + (layout('desktop')
                ? '<div class="cardOverlayContainer itemAction" data-action="link">'
                    + '<button is="paper-icon-button-light" class="' + over + ' cardOverlayFab-primary" data-action="resume">' + icon('play_arrow', 'cardOverlayButtonIcon-hover') + '</button>'
                    + '<div class="cardOverlayButton-br flex">'
                    + '<button is="emby-playstatebutton" type="button" data-action="none" class="' + over + (played ? ' playstatebutton-played' : '') + '" ' + ref + ' data-itemtype="' + type + '" data-played="' + played + '">' + icon('check', 'cardOverlayButtonIcon-hover' + (played ? ' playstatebutton-icon-played' : '')) + '</button>'
                    + '<button is="emby-ratingbutton" type="button" data-action="none" class="' + over + (fav ? ' ratingbutton-withrating' : '') + '" ' + ref + ' data-itemtype="' + type + '" data-likes="' + (u.Likes == null ? '' : !!u.Likes) + '" data-isfavorite="' + fav + '">' + icon('favorite', 'cardOverlayButtonIcon-hover' + (fav ? ' ratingbutton-icon-withrating' : '')) + '</button>'
                    + '<button is="paper-icon-button-light" class="' + over + '" data-action="menu">' + icon('more_vert', 'cardOverlayButtonIcon-hover') + '</button>'
                    + '</div></div>'
                : '<button is="paper-icon-button-light" class="cardOverlayButton cardOverlayButton-br itemAction" data-action="play">' + icon('play_arrow') + '</button>')
            + '</div><div class="cardText cardTextCentered cardText-first"><bdi><a href="' + url + '" ' + ref + ' data-type="' + type + '" data-isfolder="' + !!i.IsFolder + '" data-action="link" class="itemAction textActionButton" title="' + esc(i.Name) + '">' + esc(title) + '</a></bdi></div>'
            + '<div class="cardText cardTextCentered cardText-secondary"><bdi>' + (esc(card.year) || '&nbsp;') + '</bdi></div></div></div>';
        if (card.poster) setPoster(box.querySelector('.cardImageContainer'), card.poster);
        box.firstChild.hrCard = card;
        return box.firstChild;
    }

    // Jellyfin loads the code of the tick and the heart only once it has drawn a card with them itself.
    document.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('.hr-items button[is="emby-playstatebutton"], .hr-items button[is="emby-ratingbutton"]');
        if (!b || typeof b.setItem === 'function') return;
        const tick = b.getAttribute('is') === 'emby-playstatebutton', data = tick ? 'played' : 'isfavorite', cls = tick ? 'playstatebutton' : 'ratingbutton';
        const on = b.dataset[data] !== 'true', id = b.dataset.id;
        const show = v => {
            b.dataset[data] = v;
            b.classList.toggle(cls + (tick ? '-played' : '-withrating'), v);
            b.firstChild.classList.toggle(cls + (tick ? '-icon-played' : '-icon-withrating'), v);
        };
        show(on);
        Promise.resolve(!tick ? api().updateFavoriteStatus(userId(), id, on) : on ? api().markPlayed(userId(), id, new Date()) : api().markUnplayed(userId(), id, new Date()))
            .catch(err => { console.warn('[Home Rows] update failed', err); show(!on); });
    });

    // A title that is not in the library: the same card, with + to request it where play would be, or - once requested.
    function wantedCard(card, shape, title) {
        const box = el('div'), over = 'cardOverlayButton paper-icon-button-light hr-toggle ';
        box.innerHTML = '<div class="card ' + shape + 'Card hr-want' + (layout('desktop') ? ' card-hoverable' : '') + '"><div class="cardBox cardBox-bottompadded"><div class="cardScalable">'
            + '<div class="cardPadder cardPadder-' + shape + '"></div>'
            + '<div class="cardImageContainer coveredImage cardContent" role="button" tabindex="0" aria-label="' + esc(card.title) + '">' + typeTag(card.type) + (card.poster ? '' : '<div class="cardText cardDefaultText">' + esc(card.title) + '</div>') + '</div>'
            + (layout('desktop')
                ? '<div class="cardOverlayContainer"><button type="button" class="' + over + 'cardOverlayButton-hover cardOverlayFab-primary"><span aria-hidden="true"></span></button><div class="cardOverlayButton-br flex"></div></div>'
                : '<button type="button" class="' + over + 'cardOverlayButton-br"><span aria-hidden="true"></span></button>')
            + '</div><div class="cardText cardTextCentered cardText-first" title="' + esc(card.title) + '"><bdi>' + esc(title) + '</bdi></div>'
            + '<div class="cardText cardTextCentered cardText-secondary"><bdi>' + (esc([card.year, card.rating ? '\u2605 ' + Number(card.rating).toFixed(1) : ''].filter(Boolean).join(' \u00b7 ')) || '&nbsp;') + '</bdi></div></div></div>';
        const e = box.firstChild, poster = e.querySelector('.cardImageContainer');
        if (card.poster) setPoster(poster, card.poster);
        e.hrCard = card;
        e.dataset.hrKey = keyOf(card.type, card.tmdb);
        e.querySelector('.cardScalable').onclick = () => openCard(card);
        poster.onkeydown = k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); openCard(card); } };
        e.querySelector('.hr-toggle').onclick = k => { k.stopPropagation(); toggleRequest(card); };
        paintWanted(e);
        return e;
    }

    function paintWanted(e) {
        const card = e.hrCard, on = isRequested(card), wait = busy.has(e.dataset.hrKey), b = e.querySelector('.hr-toggle');
        const mark = e.querySelector('.cardIndicators');
        if (on && !mark) e.querySelector('.cardImageContainer').insertAdjacentHTML('afterend', TAG_SPACE.replace('><', '>' + stateMark('requested') + '<'));
        else if (!on && mark) mark.remove();
        b.disabled = wait;
        b.title = t(on ? 'cancel' : 'request');
        b.setAttribute('aria-label', b.title + ': ' + card.title);
        b.firstChild.className = 'material-icons cardOverlayButtonIcon ' + (layout('desktop') ? 'cardOverlayButtonIcon-hover ' : '') + (wait ? 'hourglass_empty' : on ? 'remove' : 'add');
        if (on) addAppLink(e);
        else { const a = e.querySelector('.hr-open-app'); if (a) a.remove(); }
    }

    const cardEl = (card, shape, rank) => (card.owned ? ownedCard : wantedCard)(card, shape, (rank ? rank + '. ' : '') + card.title);

    // The home cards come from the last visit at first; these bring them up to date without moving anything.
    const homeCards = () => root ? [...root.querySelectorAll('.hr-items > .card')].filter(e => e.hrCard) : [];
    function libraryChanged(lib) {
        const byId = new Map(lib.items.map(i => [i.Id, i]));
        const looks = i => JSON.stringify([i.Name, i.ProductionYear, i.ImageTags, i.UserData]);
        for (const e of homeCards()) {
            const c = e.hrCard, item = c.owned ? byId.get(c.itemId) : lib.byTmdb.get(keyOf(c.type, c.tmdb));
            if (c.owned && !item) e.remove();
            else if (item && (!c.owned || looks(item) !== looks(c.item))) e.replaceWith(cardEl(fromLibrary(item), ROW));
        }
    }
    function statesChanged(list) {
        const now = new Map(list.map(r => [keyOf(r.mediaType === 'tv' ? 'tv' : 'movie', r.id), (r.mediaInfo && r.mediaInfo.status) || 0]));
        for (const e of homeCards()) {
            const c = e.hrCard, status = now.get(e.dataset.hrKey);
            if (c.owned || status === undefined || status === c.status) continue;
            c.status = status;
            c.requested = [2, 3, 4, 5].includes(status);
            paintWanted(e);
        }
    }

    // Genre tags of titles outside the library. Jellyfin Enhanced tags library items only, so this hands it the
    // genres and it draws them with its own icons, place and style, if the user has its genre tags on.
    const GENRE_EN = { 28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction', 10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
        10759: 'Action & Adventure', 10762: 'Kids', 10763: 'News', 10764: 'Reality-TV', 10765: 'Sci-Fi & Fantasy', 10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics' };
    const genreNames = new Map();   // names as the library writes them
    function tagWanted() {
        const je = window.JellyfinEnhanced, tags = je && je.core && je.core.tagLayout;
        if (!tags || !je.genreTags || typeof tags.commitGroup !== 'function' || !(je.currentSettings && je.currentSettings.genreTagsEnabled)) return;
        document.querySelectorAll('.hr-want:not([data-hr-tagged])').forEach(card => {
            card.dataset.hrTagged = '1';
            const box = el('div', 'genre-overlay-container');
            for (const id of (card.hrCard.raw && card.hrCard.raw.genreIds) || []) {
                if (!GENRE_EN[id]) continue;
                const tag = el('div', 'genre-tag'), name = genreNames.get(id) || GENRE_EN[id];
                tag.title = name;
                tag.dataset.jeGenre = je.genreTags.labelFor(GENRE_EN[id]);
                tag.append(el('span', 'je-msym-outlined', je.genreTags.iconFor(GENRE_EN[id])), el('span', 'genre-text', name));
                box.append(tag);
            }
            try { tags.commitGroup(card.querySelector('.cardScalable'), 'genre', box); } catch (e) { console.warn('[Home Rows] genre tags', e); }
        });
    }

    // The last card of a row, leading to the full page.
    function moreCard(title, open) {
        const box = el('div');
        box.innerHTML = '<div class="card ' + ROW + 'Card' + (layout('desktop') ? ' card-hoverable' : '') + '"><div class="cardBox cardBox-bottompadded"><div class="cardScalable"><div class="cardPadder cardPadder-' + ROW + '"></div>'
            + '<button type="button" class="cardContent hr-more"><span class="material-icons arrow_forward" aria-hidden="true"></span><span></span></button></div>'
            + '<div class="cardText cardTextCentered cardText-first"><bdi></bdi></div><div class="cardText cardTextCentered cardText-secondary">&nbsp;</div></div></div>';
        const b = box.querySelector('button');
        b.lastChild.textContent = t('more');
        b.setAttribute('aria-label', t('moreOf', title));
        b.onclick = open;
        box.querySelector('bdi').textContent = title;
        return box.firstChild;
    }

    function tileEl(title, i, open) {
        const box = el('div');
        box.innerHTML = '<div class="card overflowSmallBackdropCard"><div class="cardBox"><div class="cardScalable"><div class="cardPadder cardPadder-overflowSmallBackdrop"></div>'
            + '<button type="button" class="cardContent hr-tile hr-c' + (i % 5) + '"></button></div></div></div>';
        const b = box.querySelector('button');
        b.append(el('span', 'hr-tilename', title));
        b.onclick = open;
        return box.firstChild;
    }

    // Puts a picture from each list behind the colour of its tile, a different one for every tile.
    const tileKey = l => JSON.stringify(l.rule || l.titles.slice(0, 8).map(x => x.tmdb || x.title));
    async function tileImages(lists, tiles) {
        const me = who(), old = await recall('tiles'), known = (old && old.value) || {}, found = {}, used = new Set();
        const show = (i, path) => {
            const img = el('img', 'hr-tileimage');
            img.alt = '';
            img.onload = () => { const tile = tiles[i].querySelector('.hr-tile'), had = tile.querySelector('img'); if (had) had.remove(); tile.prepend(img); };
            img.src = CONFIG.backdropBase + path;
        };
        lists.forEach((l, i) => { const path = known[tileKey(l)]; if (path) { found[tileKey(l)] = path; used.add(path); show(i, path); } });
        const fresh = old && Date.now() - old.at < 86400000, todo = lists.map((l, i) => [l, i]).filter(([l]) => !(fresh && known[tileKey(l)]));
        if (!todo.length) return;
        if (!old) await wait(1500);
        // Two at a time, so that the rows with titles go first.
        const work = async () => {
            for (let next = todo.shift(); next; next = todo.shift()) {
                const [l, i] = next, key = tileKey(l), had = found[key];
                const paths = l.titles ? l.titles.map(x => x.backdrop) : clean(await seerr(rulePath(l.rule) + 1).catch(() => [])).map(x => x.backdropPath);
                const path = paths.find(p => p && (p === had || !used.has(p)));
                if (!path || path === had) continue;   // otherwise the plain colour, or the picture from before, stays
                used.add(path);
                found[key] = path;
                show(i, path);
            }
        };
        await Promise.all([work(), work()]);
        if (who() === me && Object.keys(found).length) keep('tiles', found, me);
    }

    // The tiles of the top lists, and for administrators the way to change them.
    async function drawTiles(row) {
        const lists = topLists || [], tiles = lists.map((l, i) => tileEl(listName(l), i, () => openPage(l)));
        const boss = await isAdmin();
        if (topLists && lists !== topLists) return;   // changed meanwhile and drawn again
        [...row.children].slice(1).forEach(e => e.remove());
        const head = row.firstChild, had = head.querySelector('.hr-editlists');
        if (had) had.remove();
        if (boss && window.HomeRows.editLists) {
            const b = button('hr-editlists', t('edit'));
            b.setAttribute('aria-label', t('edit') + ': ' + t('lists'));
            b.onclick = () => window.HomeRows.editLists();
            head.append(b);
        }
        row.hidden = !lists.length && !boss;
        if (!lists.length) return;
        fillRow(row, tiles);
        whenNear(row, () => tileImages(lists, tiles).catch(e => console.warn('[Home Rows] pictures', e)));
    }

    const whenNear = (e, run) => {
        const io = new IntersectionObserver(entries => {
            if (entries.some(x => x.isIntersecting)) { io.disconnect(); run(); }
        }, { rootMargin: '500px' });
        io.observe(e);
    };

    // A section like Jellyfin's own; with a page to open, its title is a link to it.
    function rowShell(title, open) {
        const row = el('div', 'verticalSection hr-row');
        const head = el('div', 'sectionTitleContainer sectionTitleContainer-cards padded-left');
        const h = el('h2', 'sectionTitle sectionTitle-cards', title);
        if (open) {
            const b = button('more button-flat button-flat-mini sectionTitleTextButton hr-titlelink');
            const arrow = el('span', 'material-icons chevron_right');
            arrow.setAttribute('aria-hidden', 'true');
            b.append(h, arrow);
            b.onclick = open;
            head.append(b);
        } else head.append(h);
        row.append(head);
        return row;
    }

    // Jellyfin's scroller: it adds the left and right buttons itself.
    function fillRow(row, cards, items) {
        const box = el('div');
        box.innerHTML = '<div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale" data-centerfocus="true"><div '
            + (items ? 'is="emby-itemscontainer" class="itemsContainer scrollSlider focuscontainer-x hr-items"' : 'class="scrollSlider focuscontainer-x hr-slider"') + '></div></div>';
        box.querySelector('.scrollSlider').append(...cards);
        row.append(box.firstChild);
    }

    function rowEl(title, load, open, eager) {
        const row = rowShell(title, open);
        const wait = el('div', 'hr-wait padded-left');
        for (let i = 0; i < 10; i++) {
            const c = el('div', 'card ' + ROW + 'Card');
            c.innerHTML = '<div class="cardBox cardBox-bottompadded"><div class="cardScalable"><div class="cardPadder cardPadder-' + ROW + '"></div><div class="cardContent hr-skeleton"></div></div><div class="cardText">&nbsp;</div><div class="cardText">&nbsp;</div></div>';
            wait.append(c);
        }
        row.append(wait);
        const run = () => load().then(cards => {
            if (!cards.length) return row.remove();
            wait.remove();
            fillRow(row, cards.map(c => cardEl(c, ROW)).concat(moreCard(title, open)), true);
        }).catch(e => { console.warn('[Home Rows] ' + title, e); row.remove(); });
        if (eager) run();
        else whenNear(row, run);
        return row;
    }

    // ---------- Top lists ----------
    // They come from a JSON file on the server. A list has either a rule, which Seerr answers, or chosen titles.
    let topLists = null, listsPromise = null;
    const askLists = () => Promise.resolve(api().ajax({ type: 'GET', url: api().getUrl('/HomeRows/Lists'), dataType: 'json' }));
    function loadLists() {
        if (!listsPromise) {
            const p = listsPromise = remembered('lists', askLists, listsChanged, true).then(r => { topLists = topLists || r.lists; return topLists; });
            p.catch(() => { if (listsPromise === p) listsPromise = null; });
        }
        return listsPromise;
    }
    function listsChanged(r) {
        const same = JSON.stringify(r.lists) === JSON.stringify(topLists);
        topLists = r.lists;
        listsPromise = Promise.resolve(topLists);
        if (!same && root) drawTiles(root.querySelector('.hr-lists'));
    }
    const listName = l => l.name || (TEXT.en[l.preset] ? t(l.preset) : l.preset);

    const least = r => r.minVotes || (r.order === 'best' ? 300 : r.order === 'new' ? 20 : 0);   // otherwise obscure titles with three votes win
    function rulePath(r) {
        const tv = r.media === 'tv', date = tv ? 'firstAirDate' : 'primaryReleaseDate';
        const q = [];
        if (r.order === 'best') q.push('sortBy=vote_average.desc');
        if (r.order === 'new') q.push('sortBy=' + (tv ? 'first_air_date' : 'primary_release_date') + '.desc');
        if (least(r)) q.push('voteCountGte=' + least(r));
        if (r.maxVotes) q.push('voteCountLte=' + r.maxVotes);
        if (r.from) q.push(date + 'Gte=' + r.from + '-01-01');
        if (r.to) q.push(date + 'Lte=' + r.to + '-12-31');
        if (r.genre) q.push('genre=' + r.genre);
        if (r.language) q.push('language=' + r.language);
        if (r.minRating) q.push('voteAverageGte=' + r.minRating);
        if (r.maxRuntime) q.push('withRuntimeLte=' + r.maxRuntime);
        return '/discover/' + (tv ? 'tv' : 'movies') + '?' + q.map(x => x + '&').join('') + 'page=';
    }
    const isRomanianRule = r => !!r && rulePath(r) === ROMANIAN;

    // Older Jellyfin Enhanced versions silently ignore the filters, so check the answer.
    async function loadRule(r, pages) {
        const lib = await library(), path = rulePath(r);
        const all = clean((await Promise.all(Array.from({ length: pages }, (_, i) => seerr(path + (i + 1))))).flat());
        const ok = all.filter(x => (x.voteCount || 0) >= least(r) && (!r.maxVotes || x.voteCount <= r.maxVotes));
        if (all.length && least(r) && ok.length < all.length / 2) return { outdated: true, cards: [] };
        return { cards: ok.slice(0, 100).map(x => fromSeerr(x, lib)) };
    }

    // ----- Chosen titles -----
    const plain = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const yearOf = r => Number((r.releaseDate || r.firstAirDate || '').slice(0, 4)) || 0;
    // What is saved of a title: enough to draw its card without asking for each one.
    const toSaved = r => Object.fromEntries(Object.entries({
        title: r.title || r.name || '', year: yearOf(r), type: r.mediaType === 'tv' ? 'tv' : 'movie', tmdb: r.id, rating: Math.round((r.voteAverage || 0) * 10) / 10,
        poster: r.posterPath, backdrop: r.backdropPath, language: r.originalLanguage, genres: r.genreIds
    }).filter(([, v]) => v && (!Array.isArray(v) || v.length)));

    const search = text => seerr('/search?query=' + encodeURIComponent(text)).then(all => all.filter(r => r.mediaType === 'movie' || r.mediaType === 'tv'));
    // The title Seerr knows for a name and a year, or null. A wrong year by one is common, a wrong film is worse than none.
    async function findTitle(x) {
        const name = plain(x.title), same = r => [r.title, r.name, r.originalTitle, r.originalName].some(n => n && plain(n) === name);
        const fits = (await search(x.title)).filter(r => (!x.type || r.mediaType === x.type) && (!x.year || Math.abs(yearOf(r) - x.year) <= 1));
        const exact = fits.filter(same), pool = exact.length ? exact : x.year ? fits : [];
        return pool.find(r => yearOf(r) === x.year) || pool[0] || null;
    }
    // Looks up what is still missing, a few at a time. Gives the found titles and the ones nobody knows.
    async function findTitles(titles, progress) {
        const out = titles.slice(), missing = [], todo = titles.map((x, i) => [x, i]).filter(([x]) => !(x.tmdb && x.type && x.title));
        let done = 0, failed = null;
        const total = todo.length, work = async () => {
            for (let next = todo.shift(); next && !failed; next = todo.shift()) {
                const [x, i] = next;
                let r = null;
                try {
                    if (x.tmdb) {
                        const type = x.type || 'movie', d = await api().ajax({ type: 'GET', url: seerrUrl('/' + type + '/' + x.tmdb), dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() } });
                        r = Object.assign({ genreIds: (d.genres || []).map(g => g.id) }, d, { id: x.tmdb, mediaType: type });
                    } else r = await findTitle(x);
                } catch (e) { if (!x.tmdb || e.status !== 404) { failed = e; return; } }
                out[i] = r ? toSaved(r) : null;
                if (!r) missing.push(x);
                if (progress) progress(++done, total);
            }
        };
        await Promise.all([work(), work(), work()]);
        if (failed) throw failed;
        return { titles: out.filter(Boolean), missing };
    }

    // Which titles Seerr has a request for, in one question instead of one per title.
    async function requestStates() {
        const r = await api().ajax({ type: 'GET', url: seerrUrl('/request?take=500'), dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() } });
        return new Map(((r && r.results) || []).filter(q => !q.is4k && q.media && q.status !== 3).map(q => [keyOf(q.type, q.media.tmdbId), q.media.status]));
    }
    async function loadTitles(titles) {
        const [lib, states, found] = await Promise.all([library(), requestStates().catch(() => new Map()), findTitles(titles)]);
        const cards = found.titles.map(x => fromSeerr({
            id: x.tmdb, mediaType: x.type, title: x.title, releaseDate: String(x.year || ''), posterPath: x.poster, backdropPath: x.backdrop, voteAverage: x.rating,
            genreIds: x.genres || [], originalLanguage: x.language, mediaInfo: { status: states.get(keyOf(x.type, x.tmdb)) || 0 }
        }, lib));
        return { cards: unique(cards) };
    }
    const loadList = l => l.titles ? loadTitles(l.titles) : loadRule(l.rule, 7);

    let page = null, pageHash = '', pageWatch = 0, pageClosed = null, pausedBanner = false, returnFocus = null;

    // Goes through Media Bar's own pause button, so its state stays right.
    function pauseBanner(pause) {
        const btn = document.querySelector('.pause-button');
        const state = window.slideshowPure && window.slideshowPure.STATE;
        const isPaused = state && state.slideshow ? state.slideshow.isPaused : pausedBanner;
        if (!btn) return;
        if (pause && !isPaused) { btn.click(); pausedBanner = true; }
        else if (!pause && pausedBanner) { if (isPaused) btn.click(); pausedBanner = false; }
    }

    const navbar = () => [...document.querySelectorAll('.MuiAppBar-root, .skinHeader')].find(e => e.offsetHeight);

    function closePage() {
        if (!page) return;
        page.remove(); page = null;
        clearInterval(pageWatch);
        document.documentElement.classList.remove('hr-lock');
        pauseBanner(false);
        const done = pageClosed; pageClosed = null;
        if (done) done();
        if (returnFocus && returnFocus.isConnected) returnFocus.focus();
    }

    // Opens a full page below the navbar, which stays visible and usable.
    function showPage(title, content, onClose) {
        if (page && pageClosed) { pageClosed(); }
        pageClosed = onClose || null;
        if (!page) {
            returnFocus = document.activeElement;
            page = el('div', 'hr-page');
            page.setAttribute('role', 'dialog');
            document.body.append(page);
            document.documentElement.classList.add('hr-lock');
            pauseBanner(true);
            // Jellyfin 12 changes pages without any event, so watch the address and make way for the new page.
            pageHash = window.location.href;
            pageWatch = setInterval(() => { if (window.location.href !== pageHash) closePage(); }, 150);
        }
        const bar = navbar();
        page.style.paddingTop = (bar ? Math.max(bar.getBoundingClientRect().bottom, 0) : 0) + 'px';
        page.style.setProperty('--hr-top', page.style.paddingTop);
        const top = el('div', 'hr-pagetop');
        const close = button('hr-close', '\u2715');
        close.setAttribute('aria-label', t('close'));
        close.onclick = closePage;
        top.append(el('h1', 'hr-pagetitle', title), close);
        page.setAttribute('aria-label', title);
        page.replaceChildren(top, ...content);
        page.onscroll = null;
        page.scrollTop = 0;
        close.focus({ preventScroll: true });
        return page;
    }

    function gridEl() {
        const box = el('div');
        box.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer vertical-wrap hr-items hr-grid"></div>';
        return box.firstChild;
    }

    const noteEl = () => {
        const note = el('p', 'hr-note', t('loading'));
        note.setAttribute('aria-live', 'polite');
        return note;
    };

    // A page that keeps loading as you scroll. load(n) gives { cards, end }.
    function openFeed(title, load, chips) {
        const grid = gridEl(), note = noteEl(), seen = new Set();
        showPage(title, (chips ? [chips] : []).concat(grid, note));
        let n = 0, busy = false, done = false;
        const near = () => page.scrollHeight - page.scrollTop - page.clientHeight < 1200;
        const more = async () => {
            if (busy) return;
            busy = true;
            while (!done && grid.isConnected && near()) {
                note.textContent = t('loading');
                try {
                    const r = await load(n + 1);
                    n++;
                    const fresh = unique(r.cards, seen);
                    grid.append(...fresh.map(c => cardEl(c, GRID)));
                    done = r.end || n >= 500;   // TMDB stops at page 500
                    note.textContent = done && !seen.size ? t('empty') : '';
                } catch (e) {
                    console.warn('[Home Rows] page failed', e);
                    note.textContent = t(e.outdated ? 'needUpdate' : 'error');
                    break;   // scrolling tries again
                }
            }
            busy = false;
        };
        page.onscroll = () => { if (near()) more(); };
        more();
    }

    // Jellyfin Enhanced's own page for a genre or a list; the same titles on a page here if it is off.
    async function openCategory(key, title, path) {
        const je = window.JellyfinEnhanced, from = window.location.href;
        const pages = () => je.internals && je.internals.recommendationsPage;
        if (je && je.pluginConfig && je.pluginConfig.RecommendationsPageEnabled) {
            try {
                if (!(pages() && pages().showCategoryPage) && je.loader && je.loader.ensure) await je.loader.ensure(['recommendations']);
                if (window.location.href !== from) return;
                if (pages() && pages().showCategoryPage) {
                    await pages().showCategoryPage(key);
                    // Shown, or the user has moved on meanwhile.
                    if (window.location.href !== from || document.querySelector('#je-recommendations-category-page:not(.hide)')) return;
                }
            } catch (e) { console.warn('[Home Rows] Jellyfin Enhanced page', e); }
            if (window.location.href !== from) return;
        }
        openFeed(title, n => feedPage(path, n));
    }

    function openPage(list) {
        const chips = el('div', 'hr-chips');
        for (const l of topLists || []) {
            const c = button('hr-chip', listName(l));
            c.setAttribute('aria-pressed', String(l === list));
            c.onclick = () => openPage(l);
            chips.append(c);
        }
        if (isRomanianRule(list.rule)) return openFeed(listName(list), romanianPage, chips);
        const grid = gridEl(), note = noteEl();
        showPage(listName(list), [chips, note, grid]);
        loadList(list).then(r => {
            if (!grid.isConnected) return;
            note.textContent = r.outdated ? t('needUpdate') : r.cards.length ? '' : t('empty');
            grid.append(...r.cards.map((c, i) => cardEl(c, GRID, list.ranked ? i + 1 : 0)));
        }).catch(e => {
            console.warn('[Home Rows] list failed', e);
            note.textContent = t('error');
        });
    }

    document.addEventListener('keydown', e => {
        // Leave Escape to a details popup if one is open on top.
        if (e.key === 'Escape' && page && !document.querySelector('.dialog.opened') && page.contains(document.activeElement) && !(e.target.type === 'search' && e.target.value)) { e.stopPropagation(); closePage(); }
    }, true);
    document.addEventListener('click', e => {
        // A navbar link leads to another page, so make way for it (also when it is the current one).
        const link = page && e.target.closest && e.target.closest('a[href]'), bar = link && navbar();
        if (bar && bar.contains(link)) closePage();
    }, true);
    window.addEventListener('hashchange', closePage);
    // Jellyfin's own menus add a history entry with the same address; those do not count.
    window.addEventListener('popstate', () => { if (window.location.href !== pageHash) closePage(); });

    // ---------- Keeping Media Bar's banner visible ----------
    // Media Bar moves the home rows by the height it measures above the first ".page" it finds. On Jellyfin 12 that
    // can be a hidden page, and then the rows are pulled up over the banner whenever they grow while scrolled down
    // (its issues 202 and 204). This puts the right measure back, and does nothing once Media Bar is fixed.
    let bannerGuard = true;
    function keepBanner() {
        const root = document.documentElement, now = root.style.getPropertyValue('--slideshow-page-offset');
        if (!now || !bannerGuard) return;
        const rows = [...document.querySelectorAll('.homeSectionsContainer')].find(e => e.offsetHeight);
        const home = rows && rows.closest('.page');
        if (!home) return;
        const measure = () => Math.max(0, Math.round(home.getBoundingClientRect().top + document.scrollingElement.scrollTop)) + 'px';
        const right = measure();
        if (right === now) return;
        root.style.setProperty('--slideshow-page-offset', right);
        if (measure() !== right) {   // the measure depends on the value itself, so correcting it would never end
            bannerGuard = false;
            root.style.setProperty('--slideshow-page-offset', now);
            styleWatch.takeRecords();
            return;
        }
        const banner = document.getElementById('slides-container');
        const top = banner ? Math.round(rows.getBoundingClientRect().top - banner.getBoundingClientRect().top) : 0;
        if (top > 0) root.style.setProperty('--slideshow-rows-top', top + 'px');
        styleWatch.takeRecords();   // do not react to the changes made here
    }
    const styleWatch = new MutationObserver(keepBanner);
    styleWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

    // ---------- Home page ----------
    let root = null, rootUser = null;

    // The rows stand on the page at once and fill on their own; none waits for another.
    function build() {
        const settings = Promise.resolve(api().ajax({ type: 'GET', url: api().getUrl('/HomeRows/Settings'), dataType: 'json' }))
            .then(s => Object.assign(CONFIG, s), e => console.warn('[Home Rows] using default settings', e));
        library().catch(() => { /* reported below */ });   // started first, everything needs it
        const box = el('div', 'hr-root');
        box.id = 'home-rows';

        box.append(rowEl(t('trending'), async () => {
            const [lib, one, two] = await Promise.all([library(), seerr('/discover/trending?page=1', true), seerr('/discover/trending?page=2', true).catch(() => []), settings]);
            return clean(one.concat(two)).slice(0, CONFIG.cardsPerRow).map(r => fromSeerr(r, lib));
        }, () => openCategory('trending', t('trending'), '/discover/trending'), true));

        const lists = rowShell(t('lists'));
        lists.classList.add('hr-lists');
        loadLists().then(() => drawTiles(lists)).catch(e => { console.warn('[Home Rows] top lists', e); lists.remove(); });
        box.append(lists, rowEl(t('romanian'), async () => {
            const [{ cards }] = await Promise.all([romanianPage(1), settings]);
            return mix(shuffle(cards.filter(c => c.owned)), cards.filter(c => !c.owned && c.poster));
        }, () => openPage((topLists || []).find(l => isRomanianRule(l.rule)) || ROMANIAN_LIST)));

        personalRows(box, settings).catch(e => {
            console.warn('[Home Rows] could not build rows', e);
            if (root !== box) return;
            box.remove();
            root = null;
            retryAt = Date.now() + 30000;
            setTimeout(schedule, 30500);
        });
        return box;
    }

    // The rows that depend on what is in the library and what was watched.
    async function personalRows(box, settings) {
        const [lib, watched] = await Promise.all([library(), seeds().catch(e => { console.warn('[Home Rows] recommendations', e); return []; }), settings]);
        const because = watched.slice(0, CONFIG.becauseRows).map(item => rowEl(t('because', item.Name), async () =>
            (await recsOf(item)).slice(0, CONFIG.cardsPerRow).map(r => fromSeerr(r, lib)),
            () => openFeed(t('because', item.Name), n => feedPage(recsPath(item), n))));

        const count = new Map();
        for (const i of lib.items) if (i.Type === 'Movie') for (const g of i.Genres || []) count.set(g, (count.get(g) || 0) + 1);
        const hidden = CONFIG.hideGenres.map(g => g.toLowerCase());
        const genres = [...count].filter(([g]) => genreId(g) && !hidden.includes(g.toLowerCase()))
            .sort((a, b) => b[1] - a[1]).slice(0, CONFIG.genreRows)
            .map(([g]) => {
                const id = genreId(g);
                genreNames.set(id, g);
                return rowEl(g, () => genreCards(g, id), () => openCategory('genre-movie-' + id, g, '/discover/movies/genre/' + id));
            });

        // One personal row up front, the rest spread between the genres.
        genres.forEach((g, i) => { if (i % 3 === 0 && because.length) box.append(because.shift()); box.append(g); });
        box.append(...because);
        later(tidy);
    }

    function attach() {
        const host = document.querySelector('#homeTab .homeSectionsContainer');
        if (!host || !host.querySelector('.verticalSection:not(.hr-row)') || !api() || !userId()) return;
        if (document.documentElement.classList.contains('layout-tv')) return;
        if (root && rootUser !== userId()) {   // another user signed in: drop everything personal
            root.remove(); root = null; libraryPromise = freshLibrary = playedPromise = personalPromise = links = listsPromise = topLists = null; cache.clear(); remember();
        }
        if (root) {
            if (root.parentNode !== host) {
                root.querySelectorAll('.emby-scrollbuttons').forEach(b => b.remove());   // Jellyfin adds them again
                host.append(root);
            }
            return;
        }
        root = build();
        rootUser = userId();
        host.append(root);
    }

    let queued = false, retryAt = 0;
    function schedule() {
        if (queued) return;
        queued = true;
        setTimeout(() => { queued = false; keepBanner(); tagWanted(); if (Date.now() >= retryAt) attach(); }, 150);
    }

    window.HomeRows = { el, button, t, api, library: currentLibrary, seerr: seerrUrl, showPage, closePage, isAdmin, appLink, imageBase: CONFIG.imageBase,
        // for the page that edits the top lists
        askLists, listsChanged(r) { keep('lists', r, who()); listsChanged(r); }, listName, loadRule, search, toSaved, findTitles, plain, gridCard: c => cardEl(c, GRID), gridEl, openPage, reason };

    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    schedule();
})();
