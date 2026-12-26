/* Home Rows: the Requests page (administrators only) and its navbar button. */
(function () {
    'use strict';
    const HR = window.HomeRows;
    if (!HR || HR.requests) return;
    HR.requests = true;
    const { el, button, api } = HR;

    const TEXT = {
        en: {
            title: 'Requests', loading: 'Loading…', refresh: 'Check downloads', all: 'All', problem: 'Needs attention', active: 'Downloading',
            missing: 'Missing', waiting: 'Waiting', nothing: 'Nothing here. All good.', setup: 'Add your Radarr and Sonarr addresses in Dashboard > Plugins > Home Rows to see downloads.',
            noSeerr: 'Seerr could not be read, so who requested what is not shown.', health: '{0} reports', unmatched: 'Downloads that do not match any title',
            by: 'Requested by {0}', direct: 'Added directly', lastSearch: 'Last search {0}', never: 'Never searched', movie: 'Movie', show: 'Show', missingEps: '{0} episodes missing',
            sApproval: 'Waiting for approval', sDeclined: 'Declined', sNotSent: 'Approved, but not in {0}', sGone: 'Seerr thinks it is on the server', sFailed: 'Download has a problem', sImport: 'Downloaded, but could not be added', sDown: 'Downloading',
            sPaused: 'Paused in the download client', sQueued: 'Queued', sImporting: 'Adding to library', sUnmonitored: 'Not monitored', sUnreleased: 'Not released yet', sNever: 'Never searched', sNotFound: 'No suitable release found',
            dApproval: 'Approve this request to start looking for it.', dGone: 'Seerr closed this request as finished, but the title is not in {0} or in your library. Try again adds it to {0} directly and starts a search.', dNotSent: 'Seerr approved this, but {0} does not have it. Try again adds it to {0} directly and starts a search. If this keeps happening, check the {0} settings in Seerr.',
            dFailed: 'This download is stuck or failed. Try another release: this one is removed and blocked, and a new search starts.', dImport: 'The files arrived, but {0} could not add them. The message below says why.',
            dDown: 'Nothing to do. It is added to your library when it finishes.', dPaused: 'Resume it in your download client, or try another release.', dQueued: 'It starts when the download client has a free slot.',
            dUnmonitored: '{0} ignores this title until monitoring is on.', dUnreleased: 'It is searched automatically once it is released.', dNever: 'No search has run for this title. Start one now.',
            dNotFound: 'The last search found nothing that fits your quality rules. Search again, or see what is available and choose a release yourself.',
            search: 'Search now', releases: 'Choose a release', monitor: 'Turn on monitoring', approve: 'Approve', retry: 'Try another release', remove: 'Remove download',
            sure: 'Confirm?', working: 'Working…', searchStarted: 'Search started. New downloads appear here within a minute or so.', done: 'Done.', approved: 'Approved.', failedAction: 'That did not work.',
            pack: 'This affects every episode in the same download.', history: 'History', noHistory: 'Nothing has been tried yet.', downloads: 'Downloads', season: 'Season {0}', specials: 'Specials', allSeasons: 'All seasons',
            asking: 'Asking your indexers. This can take a minute…', noReleases: 'No releases found.', get: 'Download', seeders: '{0} seeders', days: '{0} days old', left: '{0} left', close: 'Close',
            find: 'Search titles', noMatch: 'No titles match your search.', notices: 'Notifications', again: 'Try again', againHint: 'Removes and blocks this download, then searches for another release',
            hintSearch: 'Searches your indexers again', hintMonitor: 'Turns on monitoring, then searches', hintAdd: 'Adds this title to {0} and searches for it', added: 'Added with the {0} profile. The search has started.',
            grabbed: 'Sent to download client', downloadFolderImported: 'Added to library', seriesFolderImported: 'Added to library', movieFolderImported: 'Added to library', downloadFailed: 'Download failed',
            episodeFileDeleted: 'File deleted', movieFileDeleted: 'File deleted', episodeFileRenamed: 'File renamed', movieFileRenamed: 'File renamed', downloadIgnored: 'Download ignored'
        },
        ro: {
            title: 'Solicitări', loading: 'Se încarcă…', refresh: 'Verifică descărcările', all: 'Toate', problem: 'Necesită atenție', active: 'Se descarcă',
            missing: 'Lipsesc', waiting: 'În așteptare', nothing: 'Nimic aici. Totul e în regulă.', setup: 'Adaugă adresele Radarr și Sonarr în Panou de control > Pluginuri > Home Rows pentru a vedea descărcările.',
            noSeerr: 'Seerr nu a putut fi citit, deci nu se vede cine a făcut solicitările.', health: '{0} raportează', unmatched: 'Descărcări care nu corespund niciunui titlu',
            by: 'Solicitat de {0}', direct: 'Adăugat direct', lastSearch: 'Ultima căutare {0}', never: 'Necăutat', movie: 'Film', show: 'Serial', missingEps: '{0} episoade lipsă',
            sApproval: 'Așteaptă aprobarea', sDeclined: 'Respins', sNotSent: 'Aprobat, dar lipsește din {0}', sGone: 'Seerr crede că e pe server', sFailed: 'Descărcarea are o problemă', sImport: 'Descărcat, dar nu a putut fi adăugat', sDown: 'Se descarcă',
            sPaused: 'În pauză în clientul de descărcare', sQueued: 'În coadă', sImporting: 'Se adaugă în bibliotecă', sUnmonitored: 'Nemonitorizat', sUnreleased: 'Încă nelansat', sNever: 'Necăutat', sNotFound: 'Nicio versiune potrivită',
            dApproval: 'Aprobă solicitarea pentru a începe căutarea.', dGone: 'Seerr a închis solicitarea ca finalizată, dar titlul nu este nici în {0}, nici în biblioteca ta. „Încearcă din nou” îl adaugă direct în {0} și pornește o căutare.', dNotSent: 'Seerr a aprobat titlul, dar {0} nu îl are. „Încearcă din nou” îl adaugă direct în {0} și pornește o căutare. Dacă se repetă, verifică setările {0} din Seerr.',
            dFailed: 'Descărcarea e blocată sau a eșuat. Încearcă altă versiune: aceasta e ștearsă și blocată, apoi pornește o nouă căutare.', dImport: 'Fișierele au sosit, dar {0} nu le-a putut adăuga. Mesajul de mai jos spune de ce.',
            dDown: 'Nu e nimic de făcut. Se adaugă în bibliotecă la final.', dPaused: 'Reia descărcarea în client sau încearcă altă versiune.', dQueued: 'Pornește când clientul are un loc liber.',
            dUnmonitored: '{0} ignoră titlul până când pornești monitorizarea.', dUnreleased: 'Va fi căutat automat după lansare.', dNever: 'Titlul nu a fost căutat încă. Pornește o căutare.',
            dNotFound: 'Ultima căutare nu a găsit nimic potrivit cu regulile tale de calitate. Caută din nou sau alege chiar tu o versiune.',
            search: 'Caută acum', releases: 'Alege o versiune', monitor: 'Pornește monitorizarea', approve: 'Aprobă', retry: 'Încearcă altă versiune', remove: 'Șterge descărcarea',
            sure: 'Confirmi?', working: 'Se lucrează…', searchStarted: 'Căutarea a pornit. Descărcările noi apar aici în circa un minut.', done: 'Gata.', approved: 'Aprobat.', failedAction: 'Nu a funcționat.',
            pack: 'Afectează toate episoadele din aceeași descărcare.', history: 'Istoric', noHistory: 'Nu s-a încercat nimic încă.', downloads: 'Descărcări', season: 'Sezonul {0}', specials: 'Speciale', allSeasons: 'Toate sezoanele',
            asking: 'Se întreabă indexatoarele. Poate dura un minut…', noReleases: 'Nicio versiune găsită.', get: 'Descarcă', seeders: '{0} seederi', days: 'vechime {0} zile', left: 'mai sunt {0}', close: 'Închide',
            find: 'Caută titluri', noMatch: 'Niciun titlu nu corespunde căutării.', notices: 'Notificări', again: 'Încearcă din nou', againHint: 'Șterge și blochează această descărcare, apoi caută altă versiune',
            hintSearch: 'Caută din nou în indexatoare', hintMonitor: 'Pornește monitorizarea, apoi caută', hintAdd: 'Adaugă titlul în {0} și îl caută', added: 'Adăugat cu profilul {0}. Căutarea a pornit.',
            grabbed: 'Trimis la descărcare', downloadFolderImported: 'Adăugat în bibliotecă', seriesFolderImported: 'Adăugat în bibliotecă', movieFolderImported: 'Adăugat în bibliotecă', downloadFailed: 'Descărcare eșuată',
            episodeFileDeleted: 'Fișier șters', movieFileDeleted: 'Fișier șters', episodeFileRenamed: 'Fișier redenumit', movieFileRenamed: 'Fișier redenumit', downloadIgnored: 'Descărcare ignorată'
        }
    };
    const lang = () => (document.documentElement.lang || navigator.language || 'en').slice(0, 2) === 'ro' ? 'ro' : 'en';
    const t = (key, arg) => (TEXT[lang()][key] || key).replaceAll('{0}', () => arg);
    const appName = service => service === 'radarr' ? 'Radarr' : 'Sonarr';

    // ---------- Server calls ----------
    async function call(type, path, body) {
        const options = { type, url: path.startsWith('/JellyfinEnhanced') ? api().getUrl(path) : api().getUrl('/HomeRows/' + path), dataType: 'json' };
        if (path.startsWith('/JellyfinEnhanced')) options.headers = { 'X-Jellyfin-User-Id': api().getCurrentUserId() };
        if (body) { options.data = JSON.stringify(body); options.contentType = 'application/json'; }
        try {
            return await api().ajax(options);
        } catch (e) {
            let message = '';
            try { const r = await e.json(); message = r.error === true ? r.message : r.error; } catch { /* no details sent */ }
            throw new Error(typeof message === 'string' && message ? message : t('failedAction'));
        }
    }

    // ---------- Formatting ----------
    function ago(iso) {
        const seconds = (Date.parse(iso) - Date.now()) / 1000;
        if (!isFinite(seconds)) return '';
        const f = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' });
        for (const [unit, size] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
            if (Math.abs(seconds) >= size) return f.format(Math.round(seconds / size), unit);
        }
        return f.format(0, 'minute');
    }
    const when = iso => new Intl.DateTimeFormat(lang(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
    const size = b => !b ? '' : b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : Math.round(b / 1e6) + ' MB';
    const percent = d => d.size ? Math.min(100, Math.max(0, Math.round(100 * (1 - (d.left || 0) / d.size)))) : 0;
    const seasonName = n => n === 0 ? t('specials') : t('season', n);
    // A never-used date is sent as year 1.
    const real = iso => iso && Date.parse(iso) > 0;

    // ---------- What is going on with each title ----------
    const isStuck = d => d.health === 'error' || d.health === 'warning' || ['failed', 'warning', 'downloadClientUnavailable'].includes(d.status) || ['failed', 'failedPending', 'importBlocked'].includes(d.state);

    // group: which filter it is under. s/d: keys of the short status and the explanation.
    function diagnose(i) {
        const downloads = i.downloads || [];
        if (i.pending) return { group: 'waiting', tone: 'orange', s: 'sApproval', d: 'dApproval' };
        if (i.gone) return { group: 'problem', tone: 'red', s: 'sGone', d: 'dGone' };
        if (i.notSent) return { group: 'problem', tone: 'red', s: 'sNotSent', d: 'dNotSent' };
        const stuck = downloads.find(isStuck);
        if (stuck) {
            return ['importBlocked', 'importPending'].includes(stuck.state)
                ? { group: 'problem', tone: 'red', s: 'sImport', d: 'dImport' } : { group: 'problem', tone: 'red', s: 'sFailed', d: 'dFailed' };
        }
        if (downloads.length) {
            const d = downloads.find(x => x.status === 'downloading') || downloads[0];
            if (d.status === 'paused') return { group: 'active', tone: 'orange', s: 'sPaused', d: 'dPaused' };
            if (['importing', 'importPending', 'imported'].includes(d.state)) return { group: 'active', tone: 'blue', s: 'sImporting', d: 'dDown' };
            if (d.status !== 'downloading') return { group: 'active', tone: 'gray', s: 'sQueued', d: 'dQueued' };
            return { group: 'active', tone: 'blue', s: 'sDown', d: 'dDown' };
        }
        if (!i.monitored) return { group: 'problem', tone: 'orange', s: 'sUnmonitored', d: 'dUnmonitored' };
        if (!i.released) return { group: 'waiting', tone: 'gray', s: 'sUnreleased', d: 'dUnreleased' };
        if (!real(i.lastSearch)) return { group: 'missing', tone: 'orange', s: 'sNever', d: 'dNever' };
        return { group: 'missing', tone: 'orange', s: 'sNotFound', d: 'dNotFound' };
    }

    // Joins Radarr/Sonarr with the Seerr requests, by TMDB id.
    function combine(data, requests, owned) {
        const items = [...data.radarr.items, ...data.sonarr.items];
        const byKey = new Map(items.map(i => [i.service + i.tmdbId, i]));
        for (const r of requests) {
            const media = r.media || {}, service = r.type === 'tv' ? 'sonarr' : 'radarr', app = data[service];
            const who = r.requestedBy && (r.requestedBy.displayName || r.requestedBy.username);
            const found = byKey.get(service + media.tmdbId);
            if (found) {
                found.by = found.by || who;
                if (r.status === 1) { found.requestId = r.id; found.pending = !found.downloads.length; }
                continue;
            }
            const pending = r.status === 1;
            // Approved or failed, not available, and unknown to an app that did answer: it never arrived there.
            const finished = r.status === 5 || [4, 5].includes(media.status);
            // Finished for Seerr, yet nowhere to be found. Older ones were probably deleted on purpose.
            const gone = finished && !!owned && Date.now() - Date.parse(r.createdAt) < 14 * 86400000 && !owned.has((r.type === 'tv' ? 'tv:' : 'movie:') + media.tmdbId);
            const notSent = !r.is4k && [2, 4, 5].includes(r.status) && (!finished || gone) && app.configured && !app.error && !(app.known || []).includes(media.tmdbId);
            if (!pending && !notSent) continue;
            const item = { service, tmdbId: media.tmdbId, title: '', by: who, added: r.createdAt, requestId: r.id, pending, notSent, gone: notSent && gone, downloads: [], seasons: [],
                add: { tmdbId: media.tmdbId, tvdbId: media.tvdbId || null, profileId: r.profileId || null, rootFolder: r.rootFolder || null, seasons: (r.seasons || []).map(s => s.seasonNumber) } };
            // Not there yet, so the button opens the app's own "add" page with this title filled in.
            const term = service === 'radarr' ? 'tmdb:' + media.tmdbId : media.tvdbId ? 'tvdb:' + media.tvdbId : '';
            if (app.addLink) item.link = app.addLink + (term ? '?term=' + encodeURIComponent(term) : '');
            byKey.set(service + media.tmdbId, item);
            items.push(item);
        }
        for (const i of items) i.state = diagnose(i);
        const order = { problem: 0, active: 1, missing: 2, waiting: 3 };
        return items.sort((a, b) => order[a.state.group] - order[b.state.group] || (b.added || '').localeCompare(a.added || ''));
    }

    // Requests that never reached Radarr/Sonarr have no title yet; Seerr knows it.
    const titles = new Map();
    async function nameItem(i) {
        const type = i.service === 'sonarr' ? 'tv' : 'movie', key = type + i.tmdbId;
        if (!titles.has(key)) titles.set(key, call('GET', '/JellyfinEnhanced/jellyseerr/' + type + '/' + i.tmdbId).catch(() => { titles.delete(key); return {}; }));
        const m = await titles.get(key);
        i.title = m.title || m.name || 'TMDB ' + i.tmdbId;
        i.year = Number((m.releaseDate || m.firstAirDate || '').slice(0, 4)) || 0;
        i.poster = m.posterPath ? HR.imageBase + m.posterPath : '';
    }

    // ---------- Page ----------
    let filter = 'all', items = [], timer = 0, view = null, sheet = null;
    const wide = window.matchMedia('(min-width: 1100px)');
    wide.addEventListener('change', () => { if (view) view.side.open = wide.matches; });

    function posterEl(i) {
        const box = el('span', 'hr-thumb');
        if (i.poster) {
            const img = el('img');
            img.src = i.poster; img.alt = ''; img.loading = 'lazy';
            img.onerror = () => img.remove();
            box.append(img);
        }
        return box;
    }

    function bar(d) {
        const p = percent(d), track = el('span', 'hr-track'), fill = el('span', 'hr-fill');
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-valuenow', p);
        track.setAttribute('aria-label', d.title);
        fill.style.width = p + '%';
        track.append(fill);
        return track;
    }

    const status = i => {
        const s = el('span', 'hr-status hr-' + i.state.tone);
        s.append(el('span', 'hr-dot'), el('span', '', t(i.state.s, appName(i.service))));
        return s;
    };

    function facts(i) {
        const list = [t(i.service === 'radarr' ? 'movie' : 'show'), i.by ? t('by', i.by) : t('direct')];
        if (i.missing) list.push(t('missingEps', i.missing));
        if (i.id) list.push(real(i.lastSearch) ? t('lastSearch', ago(i.lastSearch)) : t('never'));
        return list.join('  ·  ');
    }

    // One entry per real download: a season pack is listed once per episode.
    function packs(i) {
        const found = new Map();
        for (const d of i.downloads) {
            const key = d.downloadId || 'q' + d.id;
            if (found.has(key)) found.get(key).count++; else found.set(key, { d, count: 1 });
        }
        return [...found.values()];
    }
    const removeCall = (i, d, retry) => call('POST', i.service + '/Queue/' + d.id + '/Remove?retry=' + retry + '&id=' + i.id
        + (i.service === 'sonarr' && d.season != null ? '&season=' + d.season : ''));

    const approveCall = i => call('POST', '/JellyfinEnhanced/arr/requests/' + i.requestId + '/approve');

    // What "Try again" does depends on how far the title got.
    function retryFor(i) {
        const searched = () => t('searchStarted'), base = i.service + '/' + i.id;
        if (i.notSent) return { hint: t('hintAdd', appName(i.service)), ask: true, run: () => call('POST', i.service + '/Add', i.add), done: r => r && r.profile ? t('added', r.profile) : searched() };
        if (!i.id) return null;
        if (i.downloads.length) {
            const all = packs(i), stuck = all.filter(p => isStuck(p.d));
            return { hint: t('againHint'), ask: true, done: searched, run: async () => { for (const p of stuck.length ? stuck : all) await removeCall(i, p.d, true); } };
        }
        if (!i.monitored) return { hint: t('hintMonitor'), ask: true, done: searched, run: async () => { await call('POST', base + '/Monitor'); await call('POST', base + '/Search'); } };
        return { hint: t('hintSearch'), done: searched, run: () => call('POST', base + '/Search') };
    }

    function retryButton(i, cls, out) {
        const r = retryFor(i), b = button('hr-pill ' + cls, t('again'));
        const go = () => act(b, r.run, x => { setTimeout(load, 4000); return r.done(x); }, out);
        b.title = r.hint;
        if (r.ask) confirmed(b, go); else b.onclick = go;
        return b;
    }

    function rowFor(i) {
        const row = el('div', 'hr-item'), open = button('hr-open');
        row.dataset.key = i.service + i.tmdbId;
        const main = el('span', 'hr-itemmain');
        const title = el('span', 'hr-itemtitle', i.title || '…');
        if (i.year) title.append(el('span', 'hr-dim', '  ' + i.year));
        main.append(title, status(i), el('span', 'hr-dim hr-small', facts(i)));
        const running = i.downloads.find(d => d.status === 'downloading');
        if (running) {
            const left = running.time && running.time !== '00:00:00' ? '  ·  ' + t('left', running.time) : '';
            main.append(bar(running), el('span', 'hr-dim hr-small', percent(running) + '%' + left));
        }
        open.append(posterEl(i), main);
        open.onclick = () => openSheet(i, open);

        const side = el('div', 'hr-rowside'), actions = el('div', 'hr-rowactions'), out = el('p', 'hr-note');
        out.setAttribute('aria-live', 'polite');
        if (i.pending) {   // nothing to retry before it is approved
            const b = button('hr-pill hr-again', t('approve'));
            b.onclick = () => act(b, () => approveCall(i), () => { setTimeout(load, 4000); return t('approved'); }, out);
            actions.append(b);
        } else if (retryFor(i)) actions.append(retryButton(i, 'hr-again', out));
        if (i.link) actions.append(HR.appLink(appName(i.service), i.link));
        side.append(actions, out);
        row.append(open, side);
        return row;
    }

    const plain = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // auto: a background refresh, which must not take away a button that is being used.
    function draw(auto) {
        if (!view || (auto && view.list.querySelector('.hr-armed, button:disabled'))) return;
        const words = plain(view.search.value).split(/\s+/).filter(Boolean);
        const matching = items.filter(i => { const name = plain(i.title + ' ' + (i.year || '')); return words.every(w => name.includes(w)); });
        const count = g => g === 'all' ? matching.length : matching.filter(i => i.state.group === g).length;
        view.segments.replaceChildren(...['all', 'problem', 'active', 'missing', 'waiting'].map(g => {
            const b = button('hr-segment', t(g));
            b.append(el('span', 'hr-count', count(g)));
            b.setAttribute('aria-pressed', String(g === filter));
            b.onclick = () => { filter = g; draw(); [...view.segments.children].find(x => x.getAttribute('aria-pressed') === 'true').focus(); };
            return b;
        }));
        const shown = matching.filter(i => filter === 'all' || i.state.group === filter);
        // Keep the keyboard position when the list refreshes itself.
        const focused = view.list.contains(document.activeElement) ? document.activeElement : null;
        const key = focused && focused.closest('.hr-item').dataset.key, kind = focused && focused.classList[focused.classList.length - 1];
        view.list.replaceChildren(...shown.map(rowFor));
        const row = key && [...view.list.children].find(x => x.dataset.key === key), target = row && row.querySelector('.' + kind);
        if (target) target.focus({ preventScroll: true });
        view.note.textContent = shown.length ? '' : t(words.length && items.length ? 'noMatch' : 'nothing');
    }

    function card(title, lines, tone, link) {
        const c = el('section', 'hr-group'), head = el('div', 'hr-between hr-grouphead');
        head.append(el('h2', 'hr-grouptitle', title));
        if (link) head.append(link);
        const body = el('div', 'hr-list');
        for (const l of lines) { const p = el('p', 'hr-line hr-break' + (tone ? ' hr-' + tone : '')); p.append(el('span', 'hr-dot'), el('span', '', l)); body.append(p); }
        c.append(head, body);
        return c;
    }

    async function load() {
        const mine = view;
        clearTimeout(timer);
        try {
            const [data, requests, owned] = await Promise.all([
                call('GET', 'Requests'),
                call('GET', '/JellyfinEnhanced/jellyseerr/request?take=500').then(r => r.results || [], () => null),
                HR.library().then(l => l.byTmdb, () => null)
            ]);
            if (view !== mine || !mine) return;
            items = combine(data, requests || [], owned);
            // What stops the page from working goes above the list, everything else to the side.
            const alerts = [], notices = [];
            let total = 0;
            if (!data.radarr.configured && !data.sonarr.configured) alerts.push(card('Home Rows', [t('setup')]));
            if (!requests) alerts.push(card('Seerr', [t('noSeerr')], 'orange'));
            for (const s of ['radarr', 'sonarr']) {
                if (data[s].error) alerts.push(card(appName(s), [data[s].error], 'red'));
                const bad = (data[s].health || []).filter(h => h.type === 'error' || h.type === 'warning');
                if (bad.length) notices.push(card(t('health', appName(s)), bad.map(h => h.message), 'orange'));
                const lost = data[s].unmatched || [];
                if (lost.length) notices.push(card(t('unmatched') + ' (' + appName(s) + ')', lost.slice(0, 10).map(d => d.title), '', data[s].queueLink && HR.appLink(appName(s), data[s].queueLink)));
                total += bad.length + lost.length;
            }
            view.alerts.replaceChildren(...alerts);
            view.notices.replaceChildren(...notices);
            view.side.hidden = !total;
            view.total.textContent = total;
            draw(true);
            const nameless = items.filter(i => !i.title);
            if (nameless.length) Promise.all(nameless.map(nameItem)).then(() => { if (view === mine) draw(true); });
        } catch (e) {
            if (view === mine && mine) mine.note.textContent = e.message;
        } finally {
            if (view === mine && mine) timer = setTimeout(function again() { document.hidden ? timer = setTimeout(again, 5000) : load(); }, 15000);
        }
    }

    function open() {
        const refresh = button('hr-pill', t('refresh'));
        const note = el('p', 'hr-note', t('loading'));
        note.setAttribute('aria-live', 'polite');
        const search = el('input', 'hr-search');
        search.type = 'search'; search.placeholder = t('find'); search.setAttribute('aria-label', t('find'));
        search.oninput = () => draw();
        // Escape empties the search first; a second press closes the page.
        search.onkeydown = e => { if (e.key === 'Escape' && search.value) { e.preventDefault(); search.value = ''; draw(); } };
        const side = el('details', 'hr-side'), heading = el('summary', 'hr-sidetitle', t('notices')), total = el('span', 'hr-count');
        heading.append(total);
        side.open = wide.matches; side.hidden = true;
        view = { segments: el('div', 'hr-segments'), alerts: el('div'), notices: el('div'), list: el('div', 'hr-list'), note, search, side, total };
        side.append(heading, view.notices);
        refresh.onclick = () => act(refresh, () => call('POST', 'Refresh'), () => { setTimeout(load, 2500); return t('done'); }, note);
        const tools = el('div', 'hr-tools');
        const right = el('div', 'hr-toolsend');
        right.append(search, refresh);
        tools.append(view.segments, right);
        const columns = el('div', 'hr-columns'), main = el('div', 'hr-main');
        main.append(view.alerts, note, view.list);
        columns.append(main, side);
        items = [];
        const mine = view;
        HR.showPage(t('title'), [tools, columns], () => { closeSheet(); if (view === mine) { clearTimeout(timer); view = null; } });
        load();
    }

    // Runs an action from a button and reports the result in "out".
    async function act(b, run, after, out) {
        const label = b.textContent;
        b.disabled = true; b.textContent = t('working');
        try {
            const result = await run();
            out.className = 'hr-note'; out.textContent = after(result);
        } catch (e) {
            out.className = 'hr-note hr-error'; out.textContent = e.message;
        }
        b.disabled = false; b.textContent = label;
    }

    // A second click is needed before anything is deleted or downloaded.
    function confirmed(b, go) {
        const label = b.textContent;
        let armed = 0;
        b.onclick = () => {
            if (!armed) {
                b.textContent = t('sure'); b.classList.add('hr-armed');
                armed = setTimeout(() => { armed = 0; b.textContent = label; b.classList.remove('hr-armed'); }, 4000);
                return;
            }
            clearTimeout(armed); armed = 0;
            b.textContent = label; b.classList.remove('hr-armed');
            go();
        };
    }

    // ---------- Details sheet ----------
    function closeSheet() {
        if (!sheet) return;
        const { box, page, from } = sheet;
        sheet = null;
        box.remove();
        if (page) page.inert = false;
        if (from && from.isConnected) from.focus({ preventScroll: true });
    }

    function openSheet(i, from) {
        closeSheet();
        const page = document.querySelector('.hr-page');
        const box = el('div', 'hr-backdrop'), panel = el('div', 'hr-sheet');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', i.title);
        const close = button('hr-close', '✕');
        close.setAttribute('aria-label', t('close'));
        close.onclick = closeSheet;
        box.onclick = e => { if (e.target === box) closeSheet(); };
        box.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); } };

        const head = el('div', 'hr-sheethead'), text = el('div', 'hr-itemmain');
        text.append(el('h2', 'hr-sheettitle', i.title), status(i), el('span', 'hr-dim hr-small', facts(i)));
        head.append(posterEl(i), text, close);
        const out = el('p', 'hr-note');
        out.setAttribute('aria-live', 'polite');
        const actions = el('div', 'hr-actions'), extra = el('div');
        panel.append(head, el('p', 'hr-explain', t(i.state.d, appName(i.service))), actions, out, extra);

        const base = i.service + '/' + i.id;
        const later = message => { setTimeout(load, 4000); return message; };
        const add = (label, cls) => { const b = button('hr-pill ' + (cls || ''), label); actions.append(b); return b; };
        if (i.requestId && i.pending) {
            const b = add(t('approve'), 'hr-primary');
            b.onclick = () => act(b, () => approveCall(i), () => { actions.remove(); return later(t('approved')); }, out);
        }
        if (i.notSent) actions.append(retryButton(i, 'hr-primary', out));
        if (i.id) {
            if (!i.monitored) {
                const b = add(t('monitor'), 'hr-primary');
                b.onclick = () => act(b, () => call('POST', base + '/Monitor'), () => { b.remove(); return later(t('done')); }, out);
            }
            let season = null;
            if (i.service === 'sonarr' && i.seasons.length) {
                season = el('select', 'hr-select');
                season.setAttribute('aria-label', t('allSeasons'));
                season.append(new Option(t('allSeasons'), ''), ...i.seasons.map(n => new Option(seasonName(n), n)));
                if (i.seasons.length === 1) season.value = i.seasons[0];
                actions.append(season);
            }
            const s = add(t('search'), i.monitored && !i.downloads.length ? 'hr-primary' : '');
            s.onclick = () => act(s, () => call('POST', base + '/Search' + (season && season.value ? '?season=' + season.value : '')), () => later(t('searchStarted')), out);
            const results = el('div');
            if (i.service === 'radarr' || season) {
                const r = add(t('releases'));
                r.onclick = () => {
                    if (season && !season.value) season.value = i.seasons[i.seasons.length - 1];
                    out.className = 'hr-note'; out.textContent = t('asking');
                    results.replaceChildren();
                    act(r, () => call('GET', base + '/Releases' + (season ? '?season=' + season.value : '')), list => {
                        results.replaceChildren(releaseList(i, list, out, later));
                        return list.length ? '' : t('noReleases');
                    }, out);
                };
            }
            extra.append(results);
            if (i.downloads.length) extra.append(downloadList(i, base, out, later));
            const past = el('section', 'hr-group'), list = el('div', 'hr-list');
            past.append(el('h3', 'hr-grouptitle', t('history')), list);
            list.append(el('p', 'hr-line hr-dim', t('loading')));
            extra.append(past);
            call('GET', base + '/History').then(h => list.replaceChildren(...(h.length ? h.map(historyLine) : [el('p', 'hr-line hr-dim', t('noHistory'))])),
                e => list.replaceChildren(el('p', 'hr-line hr-red', e.message)));
        }
        if (i.link) actions.append(HR.appLink(appName(i.service), i.link));
        box.append(panel);
        document.body.append(box);
        if (page) page.inert = true;
        sheet = { box, page, from };
        close.focus();
    }

    function historyLine(h) {
        const line = el('div', 'hr-line hr-stack' + (h.event === 'downloadFailed' ? ' hr-red' : ''));
        const top = el('div', 'hr-between');
        top.append(el('strong', '', [t(h.event), h.episode].filter(Boolean).join('  ·  ')), el('span', 'hr-dim hr-small', when(h.date)));
        line.append(top, el('span', 'hr-dim hr-small hr-break', [h.release, h.quality, h.indexer].filter(Boolean).join('  ·  ')));
        if (h.message) line.append(el('span', 'hr-small hr-break', h.message));
        return line;
    }

    function downloadList(i, base, out, later) {
        const group = el('section', 'hr-group'), list = el('div', 'hr-list');
        group.append(el('h3', 'hr-grouptitle', t('downloads')), list);
        for (const { d, count } of packs(i)) {
            const line = el('div', 'hr-line hr-stack');
            line.append(el('strong', 'hr-break', d.title), bar(d), el('span', 'hr-dim hr-small',
                [percent(d) + '%', size(d.size), count === 1 ? d.episode : t('season', d.season), d.client, d.indexer].filter(Boolean).join('  ·  ')));
            for (const m of d.messages) line.append(el('span', 'hr-small hr-break hr-warn', m));
            if (count > 1) line.append(el('span', 'hr-dim hr-small', t('pack')));
            const buttons = el('div', 'hr-actions');
            for (const [label, retry] of [['retry', true], ['remove', false]]) {
                const b = button('hr-pill ' + (retry ? isStuck(d) ? 'hr-primary' : '' : 'hr-danger'), t(label));
                confirmed(b, () => act(b, () => removeCall(i, d, retry), () => { line.remove(); return later(t(retry ? 'searchStarted' : 'done')); }, out));
                buttons.append(b);
            }
            line.append(buttons);
            list.append(line);
        }
        return group;
    }

    function releaseList(i, releases, out, later) {
        const group = el('section', 'hr-group'), list = el('div', 'hr-list');
        group.append(el('h3', 'hr-grouptitle', t('releases')), list);
        for (const r of releases) {
            const line = el('div', 'hr-line hr-between'), text = el('div', 'hr-stack');
            text.append(el('strong', 'hr-break', r.title), el('span', 'hr-dim hr-small', [r.quality, size(r.size), r.indexer,
                r.protocol === 'torrent' && r.seeders != null ? t('seeders', r.seeders) : '', r.age != null ? t('days', r.age) : ''].filter(Boolean).join('  ·  ')));
            if (r.rejected) text.append(el('span', 'hr-small hr-break hr-warn', r.reasons.join('  ·  ')));
            const b = button('hr-pill', t('get'));
            confirmed(b, () => act(b, () => call('POST', i.service + '/Grab', { guid: r.guid, indexerId: r.indexerId }), () => later(t('done')), out));
            line.append(text, b);
            list.append(line);
        }
        if (!releases.length) group.hidden = true;
        return group;
    }

    // ---------- Navbar button, placed left of Search; the existing buttons are not touched ----------
    let placing = false;
    async function place() {
        if (placing) return;
        placing = true;
        try {
            const search = document.querySelector('.MuiAppBar-root a[href*="/search"], .MuiToolbar-root a[href*="/search"]') || document.querySelector('.skinHeader .headerSearchButton');
            const current = document.getElementById('hr-navbutton');
            const ok = search && await HR.isAdmin();
            if (!ok) { if (current) current.remove(); return; }
            if (current && current.parentNode === search.parentNode) return;
            if (current) current.remove();
            const b = button(search.className.replace(/headerSearchButton|Mui-disabled|\bhide\b/g, ''));
            b.id = 'hr-navbutton';
            b.title = t('title');
            b.setAttribute('aria-label', t('title'));
            b.style.color = 'inherit';
            // Fixed drawing (tray with a down arrow), no outside data.
            b.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10m0 0 4-4m-4 4-4-4M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4"/></svg>';
            b.onclick = open;
            search.parentNode.insertBefore(b, search);
        } finally { placing = false; }
    }
    let queued = false;
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        setTimeout(() => { queued = false; place(); }, 200);
    }).observe(document.body, { childList: true, subtree: true });
    place();
})();
