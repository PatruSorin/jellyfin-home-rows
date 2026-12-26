/* Home Rows: rows below the home banner and the Top list pages. Runs in the browser. */
(function () {
    'use strict';
    if (window.__homeRows) return;
    window.__homeRows = true;

    // The first four are replaced by the values from the plugin's settings page.
    const CONFIG = {
        genreRows: 8, becauseRows: 2, cardsPerRow: 20, hideGenres: [],
        minVotes: 100,           // skip obscure suggestions with fewer TMDB votes
        topMovieVotes: 3000,     // minimum votes to enter the Top 100 movies
        topShowVotes: 1000,      // minimum votes to enter the Top 100 shows
        imageBase: 'https://image.tmdb.org/t/p/w342'
    };

    const TEXT = {
        en: {
            trending: 'Trending now', because: 'Because you watched {0}', lists: 'Top lists', request: 'Request',
            confirm: 'Confirm?', confirmAll: 'All seasons?', sending: 'Sending\u2026', requested: 'Requested', failed: 'Failed, retry',
            inLibrary: 'In library', close: 'Close', loading: 'Loading\u2026', empty: 'Nothing to show here.',
            error: 'Could not load this list from Seerr.', needUpdate: 'This list needs Jellyfin Enhanced 12.20 or newer.',
            topMovies: 'Top 100 movies', topShows: 'Top 100 shows', popMovies: 'Popular movies', popShows: 'Popular shows',
            gems: 'Hidden gems', recent: 'Best of the 2020s', d2010: 'Best of the 2010s', d2000: 'Best of the 2000s', d1990: 'Best of the 1990s', classics: 'Classics before 1980',
            left: 'Scroll left', right: 'Scroll right', openIn: 'Open in {0}'
        },
        ro: {
            trending: '\u00cen tendin\u021be acum', because: 'Pentru c\u0103 ai v\u0103zut {0}', lists: 'Topuri', request: 'Solicit\u0103',
            confirm: 'Confirmi?', confirmAll: 'Toate sezoanele?', sending: 'Se trimite\u2026', requested: 'Solicitat', failed: 'Eroare, re\u00eencearc\u0103',
            inLibrary: '\u00cen bibliotec\u0103', close: '\u00cenchide', loading: 'Se \u00eencarc\u0103\u2026', empty: 'Nimic de afi\u0219at aici.',
            error: 'Lista nu a putut fi \u00eenc\u0103rcat\u0103 din Seerr.', needUpdate: 'Lista necesit\u0103 Jellyfin Enhanced 12.20 sau mai nou.',
            topMovies: 'Top 100 filme', topShows: 'Top 100 seriale', popMovies: 'Filme populare', popShows: 'Seriale populare',
            gems: 'Comori ascunse', recent: 'Cele mai bune din anii 2020', d2010: 'Cele mai bune din anii 2010', d2000: 'Cele mai bune din anii 2000', d1990: 'Cele mai bune din anii 1990', classics: 'Clasice de dinainte de 1980',
            left: 'Deruleaz\u0103 la st\u00e2nga', right: 'Deruleaz\u0103 la dreapta', openIn: 'Deschide \u00een {0}'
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

    function seerr(path) {
        if (!cache.has(path)) {
            const p = Promise.resolve(api().ajax({
                type: 'GET', url: seerrUrl(path), dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() }
            })).then(r => (r && r.results) || []);
            p.catch(() => cache.delete(path));
            cache.set(path, p);
        }
        return cache.get(path);
    }

    const requested = new Set();
    const keyOf = (type, id) => type + ':' + id;
    let libraryPromise = null;

    // Everything owned, indexed by TMDB id, so ownership is right even if Seerr's scan is behind.
    function library() {
        if (!libraryPromise) {
            libraryPromise = Promise.resolve(api().getItems(userId(), {
                IncludeItemTypes: 'Movie,Series', Recursive: true, Fields: 'ProviderIds,Genres',
                EnableImageTypes: 'Primary', ImageTypeLimit: 1, EnableTotalRecordCount: false
            })).then(r => {
                const items = r.Items || [], byTmdb = new Map();
                for (const i of items) {
                    const id = i.ProviderIds && i.ProviderIds.Tmdb;
                    if (id) byTmdb.set(keyOf(i.Type === 'Series' ? 'tv' : 'movie', id), i);
                }
                return { items, byTmdb };
            });
            libraryPromise.catch(() => { libraryPromise = null; });
        }
        return libraryPromise;
    }

    const fromLibrary = i => ({
        owned: true, itemId: i.Id, title: i.Name, year: i.ProductionYear || '',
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
            requested: [2, 3, 4, 5].includes(status)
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
        const out = [];
        for (let i = 0; out.length < CONFIG.cardsPerRow && (i < owned.length || i < wanted.length); i++) {
            if (i < owned.length) out.push(owned[i]);
            if (i < wanted.length) out.push(wanted[i]);
        }
        return out.slice(0, CONFIG.cardsPerRow);
    }

    let seedsPromise = null;
    // Titles watched recently; their recommendations drive the personal rows.
    function seeds() {
        if (!seedsPromise) {
            seedsPromise = (async () => {
                const lib = await library();
                const played = await api().getItems(userId(), {
                    IncludeItemTypes: 'Movie,Episode', Recursive: true, Filters: 'IsPlayed',
                    SortBy: 'DatePlayed', SortOrder: 'Descending', Limit: 60, EnableTotalRecordCount: false
                });
                const byId = new Map(lib.items.map(i => [i.Id, i]));
                const found = new Map();
                for (const p of played.Items || []) {
                    const item = byId.get(p.SeriesId || p.Id);
                    if (item && item.ProviderIds && item.ProviderIds.Tmdb) found.set(item.Id, item);
                }
                const picked = [...found.values()].slice(0, 8);
                const settled = await Promise.allSettled(picked.map(i =>
                    seerr('/' + (i.Type === 'Series' ? 'tv' : 'movie') + '/' + i.ProviderIds.Tmdb + '/recommendations?page=1')));
                return picked.map((item, n) => ({
                    item, recs: settled[n].status === 'fulfilled' ? clean(settled[n].value) : []
                })).filter(s => s.recs.length);
            })();
            seedsPromise.catch(() => { seedsPromise = null; });
        }
        return seedsPromise;
    }

    async function genreCards(name, id) {
        const lib = await library();
        const inGenre = lib.items.filter(i => i.Type === 'Movie' && (i.Genres || []).includes(name));
        const unseen = i => !(i.UserData && i.UserData.Played);
        const owned = shuffle(inGenre.filter(unseen)).concat(shuffle(inGenre.filter(i => !unseen(i)))).map(fromLibrary);
        const [personal, popular] = await Promise.all([
            seeds().catch(() => []),
            seerr('/discover/movies/genre/' + id + '?page=1').catch(() => [])
        ]);
        const recs = personal.flatMap(s => s.recs)
            .filter(r => r.mediaType !== 'tv' && (r.genreIds || []).includes(id));
        const wanted = clean(recs.concat(popular))
            .filter(r => (r.voteCount || 0) >= CONFIG.minVotes)
            .map(r => fromSeerr(r, lib)).filter(c => !c.owned);
        return mix(owned, wanted);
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

    // Puts the button next to "Requested" once Radarr or Sonarr has the title.
    async function addAppLink(b) {
        const [type, id] = b.dataset.key.split(':');
        try {
            const url = (await appLinks())[type][id];
            if (url && b.parentNode && !b.parentNode.querySelector('.hr-applink')) b.after(appLink(type === 'tv' ? 'Sonarr' : 'Radarr', url));
        } catch (e) { console.warn('[Home Rows] links', e); }
    }

    // ---------- Requests ----------
    async function sendRequest(card) {
        const je = window.JellyfinEnhanced && window.JellyfinEnhanced.jellyseerrAPI;
        if (je && typeof je.requestMedia === 'function') {
            // Preferred: also applies your Seerr override rules.
            await je.requestMedia(card.tmdb, card.type, {}, false, card.raw);
        } else {
            const body = { mediaType: card.type, mediaId: Number(card.tmdb) };
            if (card.type === 'tv') body.seasons = 'all';
            await api().ajax({
                type: 'POST', url: seerrUrl('/request'), data: JSON.stringify(body),
                contentType: 'application/json', dataType: 'json', headers: { 'X-Jellyfin-User-Id': userId() }
            });
        }
        requested.add(keyOf(card.type, card.tmdb));
        document.querySelectorAll('.hr-req').forEach(b => {
            if (b.dataset.key === keyOf(card.type, card.tmdb)) markRequested(b);
        });
        // Seerr needs a moment to pass the title on.
        for (const wait of [5000, 20000]) {
            setTimeout(() => {
                links = null;
                document.querySelectorAll('.hr-done').forEach(b => { if (b.dataset.key === keyOf(card.type, card.tmdb)) addAppLink(b); });
            }, wait);
        }
    }

    function markRequested(b) {
        b.textContent = t('requested');
        b.className = 'hr-btn hr-req hr-done';
        b.disabled = true;
        addAppLink(b);
    }

    // ---------- Interface ----------
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    };
    const button = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };

    function openCard(card) {
        if (card.owned) {
            closePage();
            window.location.hash = '#/details?id=' + card.itemId + '&serverId=' + api().serverId();
            return;
        }
        const info = window.JellyfinEnhanced && window.JellyfinEnhanced.jellyseerrMoreInfo;
        if (info && typeof info.open === 'function') info.open(Number(card.tmdb), card.type);
        else window.open('https://www.themoviedb.org/' + card.type + '/' + Number(card.tmdb), '_blank', 'noopener');
    }

    function cardEl(card, rank) {
        const box = el('div', 'hr-card');
        const poster = button('hr-poster');
        poster.setAttribute('aria-label', card.title);
        if (card.poster) {
            const img = el('img');
            img.loading = 'lazy'; img.alt = ''; img.src = card.poster;
            img.onerror = () => { img.remove(); poster.prepend(el('span', 'hr-noimg', card.title)); };
            poster.append(img);
        } else poster.append(el('span', 'hr-noimg', card.title));
        if (rank) poster.append(el('span', 'hr-rank', rank));
        if (card.owned) poster.append(el('span', 'hr-tag', t('inLibrary')));
        poster.onclick = () => openCard(card);
        const meta = [card.year, card.rating ? '\u2605 ' + Number(card.rating).toFixed(1) : ''].filter(Boolean).join('  \u00b7  ');
        const name = el('div', 'hr-name', card.title);
        name.title = card.title;
        box.append(poster, name, el('div', 'hr-meta', meta || '\u00a0'));

        if (!card.owned) {
            const key = keyOf(card.type, card.tmdb);
            const b = button('hr-btn hr-req', t('request'));
            b.dataset.key = key;
            const foot = el('div', 'hr-foot');
            foot.append(b);
            if (card.requested || requested.has(key)) markRequested(b);
            let armed = 0;
            b.onclick = async () => {
                if (!armed) {   // first click asks, second click sends
                    b.textContent = t(card.type === 'tv' ? 'confirmAll' : 'confirm');
                    b.classList.add('hr-armed');
                    armed = setTimeout(() => {
                        armed = 0; b.classList.remove('hr-armed'); b.textContent = t('request');
                    }, 4000);
                    return;
                }
                clearTimeout(armed); armed = 0;
                b.classList.remove('hr-armed');
                b.disabled = true; b.textContent = t('sending');
                try { await sendRequest(card); } catch (e) {
                    console.warn('[Home Rows] request failed', e);
                    b.disabled = false; b.textContent = t('failed');
                }
            };
            box.append(foot);
        }
        return box;
    }

    function rowEl(title, load, eager) {
        const row = el('section', 'hr-row');
        const head = el('div', 'hr-head');
        const strip = el('div', 'hr-strip');
        const nav = el('div', 'hr-nav');
        for (const [dir, sign, label] of [[-1, '\u2039', 'left'], [1, '\u203a', 'right']]) {
            const b = button('hr-arrow', sign);
            b.setAttribute('aria-label', t(label));
            b.onclick = () => strip.scrollBy({ left: dir * strip.clientWidth * 0.85, behavior: 'smooth' });
            nav.append(b);
        }
        head.append(el('h2', 'hr-title', title), nav);
        for (let i = 0; i < 8; i++) strip.append(el('div', 'hr-card hr-skeleton'));
        row.append(head, strip);
        const run = () => load().then(cards => {
            if (!cards.length) return row.remove();
            strip.replaceChildren(...cards.map(c => cardEl(c)));
        }).catch(e => { console.warn('[Home Rows] ' + title, e); row.remove(); });
        if (eager) run();
        else {
            const io = new IntersectionObserver(entries => {
                if (entries.some(e => e.isIntersecting)) { io.disconnect(); run(); }
            }, { rootMargin: '500px' });
            io.observe(row);
        }
        return row;
    }

    // ---------- Top list pages ----------
    const years = (from, to) => (from ? '&primaryReleaseDateGte=' + from + '-01-01' : '') + (to ? '&primaryReleaseDateLte=' + to + '-12-31' : '');
    const best = votes => '&sortBy=vote_average.desc&voteCountGte=' + votes;
    const LISTS = [
        { key: 'topMovies', kind: 'movies', query: best(CONFIG.topMovieVotes), votes: CONFIG.topMovieVotes, ranked: true },
        { key: 'topShows', kind: 'tv', query: best(CONFIG.topShowVotes), votes: CONFIG.topShowVotes, ranked: true },
        { key: 'popMovies', kind: 'movies', query: '', votes: 0 },
        { key: 'popShows', kind: 'tv', query: '', votes: 0 },
        { key: 'gems', kind: 'movies', query: best(300) + '&voteCountLte=1500', votes: 300, maxVotes: 1500 },
        { key: 'recent', kind: 'movies', query: best(1000) + years(2020), votes: 1000, ranked: true },
        { key: 'd2010', kind: 'movies', query: best(1500) + years(2010, 2019), votes: 1500, ranked: true },
        { key: 'd2000', kind: 'movies', query: best(1500) + years(2000, 2009), votes: 1500, ranked: true },
        { key: 'd1990', kind: 'movies', query: best(1500) + years(1990, 1999), votes: 1500, ranked: true },
        { key: 'classics', kind: 'movies', query: best(800) + years(0, 1979), votes: 800, ranked: true }
    ];

    async function loadList(list) {
        const lib = await library();
        const pages = await Promise.all([1, 2, 3, 4, 5, 6, 7].map(p => seerr('/discover/' + list.kind + '?page=' + p + list.query)));
        const all = clean(pages.flat());
        // Older Jellyfin Enhanced versions silently ignore the vote filter, so check the answer.
        const ok = all.filter(r => (r.voteCount || 0) >= list.votes && (!list.maxVotes || r.voteCount <= list.maxVotes));
        if (all.length && list.votes && ok.length < all.length / 2) return { outdated: true, cards: [] };
        return { cards: ok.slice(0, 100).map(r => fromSeerr(r, lib)) };
    }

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
        const top = el('div', 'hr-pagetop');
        const close = button('hr-close', '\u2715');
        close.setAttribute('aria-label', t('close'));
        close.onclick = closePage;
        top.append(el('h1', 'hr-pagetitle', title), close);
        page.setAttribute('aria-label', title);
        page.replaceChildren(top, ...content);
        page.scrollTop = 0;
        close.focus({ preventScroll: true });
        return page;
    }

    function openPage(list) {
        const chips = el('div', 'hr-chips');
        for (const l of LISTS) {
            const c = button('hr-chip', t(l.key));
            c.setAttribute('aria-pressed', String(l === list));
            c.onclick = () => openPage(l);
            chips.append(c);
        }
        const grid = el('div', 'hr-grid');
        const note = el('p', 'hr-note', t('loading'));
        note.setAttribute('aria-live', 'polite');
        showPage(t(list.key), [chips, note, grid]);
        loadList(list).then(r => {
            if (!grid.isConnected) return;
            note.textContent = r.outdated ? t('needUpdate') : r.cards.length ? '' : t('empty');
            grid.append(...r.cards.map((c, i) => cardEl(c, list.ranked ? i + 1 : 0)));
        }).catch(e => {
            console.warn('[Home Rows] list failed', e);
            note.textContent = t('error');
        });
    }

    document.addEventListener('keydown', e => {
        // Leave Escape to a details popup if one is open on top.
        if (e.key === 'Escape' && page && page.contains(document.activeElement) && !(e.target.type === 'search' && e.target.value)) { e.stopPropagation(); closePage(); }
    }, true);
    document.addEventListener('click', e => {
        // A navbar link leads to another page, so make way for it (also when it is the current one).
        const link = page && e.target.closest && e.target.closest('a[href]'), bar = link && navbar();
        if (bar && bar.contains(link)) closePage();
    }, true);
    window.addEventListener('hashchange', closePage);
    window.addEventListener('popstate', closePage);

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
    let root = null, rootUser = null, building = false;

    async function build() {
        try {
            Object.assign(CONFIG, await api().ajax({ type: 'GET', url: api().getUrl('/HomeRows/Settings'), dataType: 'json' }));
        } catch (e) { console.warn('[Home Rows] using default settings', e); }
        const box = el('div', 'hr-root');
        box.id = 'home-rows';

        box.append(rowEl(t('trending'), async () => {
            const [lib, one, two] = await Promise.all([library(), seerr('/discover/trending?page=1'), seerr('/discover/trending?page=2').catch(() => [])]);
            return clean(one.concat(two)).slice(0, CONFIG.cardsPerRow).map(r => fromSeerr(r, lib));
        }, true));

        const lists = el('section', 'hr-row');
        const tiles = el('div', 'hr-tiles');
        LISTS.forEach((l, i) => {
            const b = button('hr-tile hr-c' + (i % 5), t(l.key));
            b.onclick = () => openPage(l);
            tiles.append(b);
        });
        lists.append(el('h2', 'hr-title', t('lists')), tiles);
        box.append(lists);

        const lib = await library();
        const watched = await seeds().catch(e => { console.warn('[Home Rows] recommendations', e); return []; });
        const because = watched.slice(0, CONFIG.becauseRows).map(s => rowEl(t('because', s.item.Name), async () =>
            s.recs.slice(0, CONFIG.cardsPerRow).map(r => fromSeerr(r, lib))));

        const count = new Map();
        for (const i of lib.items) if (i.Type === 'Movie') for (const g of i.Genres || []) count.set(g, (count.get(g) || 0) + 1);
        const hidden = CONFIG.hideGenres.map(g => g.toLowerCase());
        const genres = [...count].filter(([g]) => genreId(g) && !hidden.includes(g.toLowerCase()))
            .sort((a, b) => b[1] - a[1]).slice(0, CONFIG.genreRows)
            .map(([g]) => rowEl(g, () => genreCards(g, genreId(g))));

        // One personal row up front, the rest spread between the genres.
        genres.forEach((g, i) => { if (i % 3 === 0 && because.length) box.append(because.shift()); box.append(g); });
        box.append(...because);
        return box;
    }

    async function attach() {
        const host = document.querySelector('#homeTab .homeSectionsContainer');
        if (!host || !host.querySelector('.verticalSection') || building || !api() || !userId()) return;
        if (document.documentElement.classList.contains('layout-tv')) return;
        if (root && rootUser !== userId()) {   // another user signed in: drop everything personal
            root.remove(); root = null; libraryPromise = seedsPromise = links = null; cache.clear(); requested.clear();
        }
        if (root) { if (root.parentNode !== host) host.append(root); return; }
        building = true;
        const forUser = userId();
        try {
            const built = await build();
            if (forUser === userId()) { root = built; rootUser = forUser; }
        } catch (e) {
            console.warn('[Home Rows] could not build rows', e);
            retryAt = Date.now() + 30000;
        } finally { building = false; }
        if (root) schedule();
    }

    let queued = false, retryAt = 0;
    function schedule() {
        if (queued) return;
        queued = true;
        setTimeout(() => { queued = false; keepBanner(); if (Date.now() >= retryAt) attach(); }, 150);
    }

    window.HomeRows = { el, button, t, api, seerr: seerrUrl, showPage, closePage, isAdmin, appLink, imageBase: CONFIG.imageBase };

    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    schedule();
})();
