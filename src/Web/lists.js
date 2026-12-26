/* Home Rows: the page where administrators add, edit, reorder and delete the top lists. */
(function () {
    'use strict';
    const HR = window.HomeRows;
    if (!HR || HR.editLists) return;
    const { el, button, api } = HR;

    const TEXT = {
        en: {
            title: 'Edit top lists', add: 'New list', json: 'Edit as JSON', reset: 'Standard lists', resetSure: 'Replace all lists?', loading: 'Loading…', edit: 'Edit', open: 'Open', remove: 'Delete', sure: 'Delete?',
            up: 'Move up', down: 'Move down', none: 'There are no lists. The Top lists row is hidden until you add one.', saved: 'Saved.', saving: 'Saving…', failed: 'That did not work. Try again in a moment.',
            broken: 'The JSON file on the server has a mistake, so the standard lists are shown. Saving here replaces the file; a copy is kept. The mistake: {0}',
            newList: 'New list', name: 'Name', nameNeeded: 'Give the list a name first.', auto: 'Automatic', chosen: 'Chosen titles', save: 'Save', cancel: 'Cancel', discard: 'Discard changes?', numbered: 'Number the titles 1, 2, 3…',
            autoHint: 'Fills itself from these rules and stays up to date.', chosenHint: 'Contains exactly the titles you add.',
            media: 'Show', movies: 'Movies', series: 'Series', order: 'Order', best: 'Best rated', popular: 'Most popular', newest: 'Newest', from: 'From year', to: 'To year', genre: 'Genre', language: 'Original language', any: 'Any',
            minVotes: 'At least … votes', maxVotes: 'At most … votes', minRating: 'Rating from', maxRuntime: 'Longest, in minutes', votesHint: 'More votes means better known titles.', preview: 'Preview', nothing: 'No titles match these rules.', outdated: 'This needs Jellyfin Enhanced 12.20 or newer.',
            find: 'Search for a movie or series', addOne: 'Add', added: 'Added', noFound: 'Nothing found.', paste: 'Paste a list', pasteHint: 'One title per line, best with the year: Heat (1995). A list from an AI chat or JSON works too.', pasteAdd: 'Add these', looking: 'Looking up {0}…',
            addedCount: 'Added: {0}.', notFound: 'Not found, still in the box: {0}. Check the spelling and the year.', titles: 'Titles ({0})', noTitles: 'No titles yet. Search above or paste a list.',
            ruleKind: 'Automatic', titleKind: '{0} titles', upTo: 'until {0}', since: 'since {0}', votes: '{0}+ votes', jsonHint: 'This is the file {0}. Changing it here checks it first. Titles need only a name and a year; the rest is looked up when you save.', copy: 'Copy', copied: 'Copied.', badJson: 'This is not valid JSON: {0}', missing: 'Not found and left out: {0}.', back: 'Back'
        },
        ro: {
            title: 'Editează topurile', add: 'Listă nouă', json: 'Editează ca JSON', reset: 'Listele standard', resetSure: 'Înlocuiești toate listele?', loading: 'Se încarcă…', edit: 'Editează', open: 'Deschide', remove: 'Șterge', sure: 'Ștergi?',
            up: 'Mută în sus', down: 'Mută în jos', none: 'Nu există liste. Rândul Topuri rămâne ascuns până adaugi una.', saved: 'Salvat.', saving: 'Se salvează…', failed: 'Nu a funcționat. Încearcă din nou peste câteva momente.',
            broken: 'Fișierul JSON de pe server are o greșeală, așa că se afișează listele standard. Salvarea de aici înlocuiește fișierul; se păstrează o copie. Greșeala: {0}',
            newList: 'Listă nouă', name: 'Nume', nameNeeded: 'Dă-i mai întâi un nume listei.', auto: 'Automat', chosen: 'Titluri alese', save: 'Salvează', cancel: 'Renunță', discard: 'Renunți la modificări?', numbered: 'Numerotează titlurile 1, 2, 3…',
            autoHint: 'Se completează singură după aceste reguli și rămâne la zi.', chosenHint: 'Conține exact titlurile pe care le adaugi.',
            media: 'Arată', movies: 'Filme', series: 'Seriale', order: 'Ordine', best: 'Cele mai bine notate', popular: 'Cele mai populare', newest: 'Cele mai noi', from: 'Din anul', to: 'Până în anul', genre: 'Gen', language: 'Limba originală', any: 'Oricare',
            minVotes: 'Cel puțin … voturi', maxVotes: 'Cel mult … voturi', minRating: 'Notă de la', maxRuntime: 'Cel mult, în minute', votesHint: 'Mai multe voturi înseamnă titluri mai cunoscute.', preview: 'Previzualizare', nothing: 'Niciun titlu nu corespunde regulilor.', outdated: 'Necesită Jellyfin Enhanced 12.20 sau mai nou.',
            find: 'Caută un film sau un serial', addOne: 'Adaugă', added: 'Adăugat', noFound: 'Nu s-a găsit nimic.', paste: 'Lipește o listă', pasteHint: 'Câte un titlu pe rând, ideal cu anul: Heat (1995). Merge și o listă dintr-un chat AI sau JSON.', pasteAdd: 'Adaugă-le', looking: 'Se caută {0}…',
            addedCount: 'Adăugate: {0}.', notFound: 'Negăsite, au rămas în casetă: {0}. Verifică numele și anul.', titles: 'Titluri ({0})', noTitles: 'Încă nu sunt titluri. Caută mai sus sau lipește o listă.',
            ruleKind: 'Automat', titleKind: '{0} titluri', upTo: 'până în {0}', since: 'din {0}', votes: 'peste {0} voturi', jsonHint: 'Acesta este fișierul {0}. Modificările de aici sunt verificate întâi. Titlurile au nevoie doar de nume și an; restul se caută la salvare.', copy: 'Copiază', copied: 'Copiat.', badJson: 'Nu este JSON valid: {0}', missing: 'Negăsite și omise: {0}.', back: 'Înapoi'
        }
    };
    const lang = () => (document.documentElement.lang || navigator.language || 'en').slice(0, 2) === 'ro' ? 'ro' : 'en';
    const t = (key, arg) => TEXT[lang()][key].replaceAll('{0}', () => arg);

    // TMDB's genres; movies and series have different ones.
    const GENRES = {
        movie: { 28: ['Action', 'Acțiune'], 12: ['Adventure', 'Aventuri'], 16: ['Animation', 'Animație'], 35: ['Comedy', 'Comedie'], 80: ['Crime', 'Crimă'], 99: ['Documentary', 'Documentar'], 18: ['Drama', 'Dramă'], 10751: ['Family', 'Familie'], 14: ['Fantasy', 'Fantastic'], 36: ['History', 'Istoric'], 27: ['Horror', 'Groază'], 10402: ['Music', 'Muzică'], 9648: ['Mystery', 'Mister'], 10749: ['Romance', 'Romantic'], 878: ['Science Fiction', 'SF'], 53: ['Thriller', 'Thriller'], 10752: ['War', 'Război'], 37: ['Western', 'Western'] },
        tv: { 10759: ['Action & Adventure', 'Acțiune și aventuri'], 16: ['Animation', 'Animație'], 35: ['Comedy', 'Comedie'], 80: ['Crime', 'Crimă'], 99: ['Documentary', 'Documentar'], 18: ['Drama', 'Dramă'], 10751: ['Family', 'Familie'], 10762: ['Kids', 'Copii'], 9648: ['Mystery', 'Mister'], 10764: ['Reality', 'Reality'], 10765: ['Sci-Fi & Fantasy', 'SF și fantastic'], 10768: ['War & Politics', 'Război și politică'], 37: ['Western', 'Western'] }
    };
    const LANGUAGES = ['en', 'ro', 'fr', 'de', 'it', 'es', 'pt', 'nl', 'da', 'sv', 'no', 'fi', 'pl', 'cs', 'hu', 'el', 'tr', 'ru', 'uk', 'he', 'ar', 'fa', 'hi', 'ja', 'ko', 'zh', 'cn', 'th'];
    const languageName = code => { if (code === 'cn') return lang() === 'ro' ? 'Cantoneză' : 'Cantonese'; try { const n = new Intl.DisplayNames([lang()], { type: 'language' }).of(code); return n[0].toUpperCase() + n.slice(1); } catch (e) { return code; } };

    // ---------- Server ----------
    let state = null, draft = null;
    const changed = r => { state = r; HR.listsChanged(r); };
    async function send(options) {
        try { return await api().ajax(Object.assign({ dataType: 'json' }, options)); } catch (e) { throw new Error(await HR.reason(e) || t('failed')); }
    }
    // One save after the other, each on top of the one before.
    let line = Promise.resolve();
    function save(lists) {
        const run = line.catch(() => { /* reported there */ }).then(async () => {
            changed(await send({ type: 'POST', url: api().getUrl('/HomeRows/Lists'), contentType: 'application/json', data: JSON.stringify({ revision: state.revision, lists }) }));
        });
        line = run;
        return run;
    }

    // ---------- Building blocks ----------
    const say = (out, text, bad) => { out.className = 'hr-note' + (bad ? ' hr-error' : ''); out.textContent = text; };
    const noteEl = () => { const n = el('p', 'hr-note'); n.setAttribute('aria-live', 'polite'); return n; };
    // Asks on the button itself; a second press within a few seconds does it.
    function confirmed(b, ask, run) {
        const label = b.textContent;
        let timer = 0;
        b.onclick = () => {
            if (timer) { clearTimeout(timer); timer = 0; b.classList.remove('hr-armed'); b.textContent = label; run(); return; }
            b.classList.add('hr-armed'); b.textContent = ask;
            timer = setTimeout(() => { timer = 0; b.classList.remove('hr-armed'); b.textContent = label; }, 4000);
        };
    }
    function iconButton(name, label, run) {
        const b = button('hr-icon'), i = el('span', 'material-icons ' + name);
        i.setAttribute('aria-hidden', 'true');
        b.append(i); b.title = label; b.setAttribute('aria-label', label); b.onclick = run;
        return b;
    }
    function field(label, input, hint) {
        const box = el('label', 'hr-field');
        box.append(el('span', '', label), input);
        if (hint) box.append(el('small', 'hr-dim', hint));
        return box;
    }
    function segments(options, value, pick) {
        const box = el('div', 'hr-segments');
        const draw = () => box.replaceChildren(...options.map(([key, label]) => {
            const b = button('hr-segment', label);
            b.setAttribute('aria-pressed', String(key === value));
            b.onclick = () => { if (key === value) return; value = key; draw(); box.querySelector('[aria-pressed=true]').focus(); pick(key); };
            return b;
        }));
        draw();
        return box;
    }
    const image = path => {
        const box = el('span', 'hr-thumb');
        if (path) { const i = el('img'); i.src = HR.imageBase.replace('w342', 'w154') + path; i.alt = ''; i.loading = 'lazy'; i.onerror = () => i.remove(); box.append(i); }
        return box;
    };
    const move = (list, from, to) => { const copy = list.slice(); copy.splice(to, 0, ...copy.splice(from, 1)); return copy; };

    function describe(l) {
        if (l.titles) return t('titleKind', l.titles.length);
        const r = l.rule, g = r.genre && GENRES[r.media][r.genre];
        return [t('ruleKind'), t(r.media === 'tv' ? 'series' : 'movies'), t(r.order === 'new' ? 'newest' : r.order), g && g[lang() === 'ro' ? 1 : 0], r.language && languageName(r.language),
            r.from && r.to ? r.from + '–' + r.to : r.from ? t('since', r.from) : r.to ? t('upTo', r.to) : '', r.minVotes && t('votes', r.minVotes)].filter(Boolean).join('  ·  ');
    }

    // ---------- All lists ----------
    async function manager(message) {
        const note = noteEl(), list = el('div', 'hr-list'), tools = el('div', 'hr-tools hr-start');
        say(note, t('loading'));
        HR.showPage(t('title'), [tools, note, list]);
        try { changed(await send({ type: 'GET', url: api().getUrl('/HomeRows/Lists') })); } catch (e) { return say(note, e.message, true); }
        if (!note.isConnected) return;
        say(note, message || '');
        if (state.error) say(note, t('broken', state.error), true);

        const add = button('hr-pill hr-primary', t('add')), json = button('hr-pill', t('json')), reset = button('hr-pill', t('reset'));
        add.onclick = () => editor(-1);
        json.onclick = asJson;
        confirmed(reset, t('resetSure'), async () => {
            try { changed(await send({ type: 'DELETE', url: api().getUrl('/HomeRows/Lists', { revision: state.revision }) })); lists = state.lists; draw(); reset.hidden = true; say(note, t('saved')); } catch (e) { say(note, e.message, true); }
        });
        reset.hidden = !state.custom;
        tools.append(add, json, reset);

        let lists = state.lists;
        const change = async (next, focus) => {
            lists = next;
            draw(focus);
            say(note, t('saving'));
            try { await save(next); if (lists === next) { say(note, t('saved')); reset.hidden = false; } } catch (e) { say(note, e.message, true); lists = state.lists; draw(); }
        };
        const draw = focus => {
            list.replaceChildren(...lists.map((l, i) => {
                const row = el('div', 'hr-item'), text = button('hr-open'), main = el('span', 'hr-itemmain'), side = el('div', 'hr-rowside hr-rowactions');
                main.append(el('span', 'hr-itemtitle', HR.listName(l)), el('span', 'hr-dim hr-small', describe(l)));
                text.append(main);
                text.onclick = () => editor(i);
                const up = iconButton('arrow_upward', t('up') + ': ' + HR.listName(l), () => change(move(lists, i, i - 1), [i - 1, 0]));
                const down = iconButton('arrow_downward', t('down') + ': ' + HR.listName(l), () => change(move(lists, i, i + 1), [i + 1, 1]));
                up.disabled = !i; down.disabled = i === lists.length - 1;
                const edit = button('hr-pill hr-again', t('edit')), remove = button('hr-pill hr-again hr-danger', t('remove'));
                edit.onclick = () => editor(i);
                confirmed(remove, t('sure'), () => change(lists.filter((_, n) => n !== i)));
                side.append(up, down, edit, remove);
                row.append(text, side);
                return row;
            }));
            if (!lists.length) list.append(el('p', 'hr-line hr-dim', t('none')));
            if (focus) { const b = list.children[focus[0]].querySelectorAll('.hr-icon'); (b[focus[1]].disabled ? b[1 - focus[1]] : b[focus[1]]).focus(); }
        };
        draw();
    }

    // ---------- One list ----------
    // What was not saved yet survives closing the page: opening it again continues there.
    function editor(index) {
        const from = index < 0 ? { name: '', rule: { media: 'movie', order: 'best', minVotes: 500 } } : state.lists[index];
        draft = {
            index, was: from, name: index < 0 ? '' : HR.listName(from), kind: from.titles ? 'chosen' : 'auto', ranked: !!from.ranked,
            rule: Object.assign({ media: 'movie', order: 'best' }, from.rule), titles: (from.titles || []).slice(), paste: ''
        };
        draft.start = JSON.stringify(result());
        drawEditor();
    }
    const clean = r => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== '' && v != null));
    function result() {
        const l = {}, name = draft.name.trim();
        // A standard list keeps its translated name for as long as nobody renames it.
        if (draft.was.preset && !draft.was.name && name === HR.listName(draft.was)) l.preset = draft.was.preset; else l.name = name;
        if (draft.ranked) l.ranked = true;
        if (draft.kind === 'chosen') l.titles = draft.titles; else l.rule = clean(draft.rule);
        return l;
    }

    function drawEditor() {
        const mine = draft, note = noteEl(), body = el('div');
        const name = el('input', 'hr-input');
        name.type = 'text'; name.maxLength = 80; name.value = mine.name; name.oninput = () => { mine.name = name.value; if (note.textContent === t('nameNeeded')) say(note, ''); };
        const kind = segments([['auto', t('auto')], ['chosen', t('chosen')]], mine.kind, k => { mine.kind = k; drawBody(); });
        const ranked = el('input'), rankedBox = el('label', 'hr-check');
        ranked.type = 'checkbox'; ranked.checked = mine.ranked; ranked.onchange = () => { mine.ranked = ranked.checked; };
        rankedBox.append(ranked, el('span', '', t('numbered')));
        const saveIt = button('hr-pill hr-primary', t('save')), cancel = button('hr-pill', t('cancel'));
        saveIt.onclick = async () => {
            if (!mine.name.trim()) { say(note, t('nameNeeded'), true); name.focus(); return; }
            const lists = state.lists.slice(), list = result();
            if (mine.index < 0) lists.push(list); else lists[mine.index] = list;
            saveIt.disabled = true;
            say(note, t('saving'));
            try { await save(lists); if (draft === mine) draft = null; if (note.isConnected) manager(t('saved')); } catch (e) { say(note, e.message, true); }
            saveIt.disabled = false;
        };
        const leave = () => { draft = null; manager(); };
        cancel.onclick = () => {
            if (JSON.stringify(result()) === mine.start) return leave();
            confirmed(cancel, t('discard'), leave);
            cancel.click();
        };
        const top = el('div', 'hr-tools hr-start'), hint = el('p', 'hr-note'), actions = el('div', 'hr-tools hr-start hr-stick');
        top.append(field(t('name'), name), kind, rankedBox);
        actions.append(saveIt, cancel, note);
        const drawBody = () => { hint.textContent = t(mine.kind === 'auto' ? 'autoHint' : 'chosenHint'); body.replaceChildren(...(mine.kind === 'auto' ? ruleForm(mine) : titleForm(mine))); };
        HR.showPage(mine.index < 0 ? t('newList') : mine.name, [actions, top, hint, body]);
        drawBody();
        if (mine.index < 0) name.focus();
    }

    // ----- Automatic -----
    function ruleForm(mine) {
        const r = mine.rule, form = el('div', 'hr-form'), note = noteEl(), grid = HR.gridEl();
        let timer = 0, turn = 0;
        const preview = () => {
            clearTimeout(timer);
            const now = ++turn;
            timer = setTimeout(async () => {
                say(note, t('loading'));
                try {
                    const found = await HR.loadRule(clean(r), 1);
                    if (now !== turn) return;
                    say(note, found.outdated ? t('outdated') : found.cards.length ? '' : t('nothing'));
                    grid.replaceChildren(...found.cards.map(HR.gridCard));
                } catch (e) { if (now === turn) { grid.replaceChildren(); say(note, t('failed'), true); } }
            }, 500);
        };
        const choice = (key, options) => {
            const s = el('select', 'hr-input');
            for (const [value, label] of options) { const o = el('option', '', label); o.value = value; s.append(o); }
            s.value = r[key] || '';
            s.onchange = () => { r[key] = key === 'genre' ? Number(s.value) || '' : s.value; if (key === 'media') { r.genre = ''; draw(); form.querySelector('select').focus(); } preview(); };
            return s;
        };
        const number = (key, min, max, step) => {
            const i = el('input', 'hr-input');
            i.type = 'number'; i.min = min; i.max = max; i.step = step || 1; i.value = r[key] || '';
            i.oninput = () => { const n = Number(i.value); const ok = !i.value || (n >= min && n <= max); i.classList.toggle('hr-invalid', !ok); r[key] = i.value && ok ? n : ''; if (ok) preview(); };
            return i;
        };
        const draw = () => {
            const own = lang() === 'ro' ? 1 : 0, genres = Object.entries(GENRES[r.media]).map(([id, n]) => [id, n[own]]).sort((a, b) => a[1].localeCompare(b[1]));
            const languages = LANGUAGES.concat(r.language && !LANGUAGES.includes(r.language) ? r.language : []).map(c => [c, languageName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
            form.replaceChildren(
                field(t('media'), choice('media', [['movie', t('movies')], ['tv', t('series')]])),
                field(t('order'), choice('order', [['best', t('best')], ['popular', t('popular')], ['new', t('newest')]])),
                field(t('genre'), choice('genre', [['', t('any')], ...genres])),
                field(t('language'), choice('language', [['', t('any')], ...languages])),
                field(t('from'), number('from', 1870, 2100)), field(t('to'), number('to', 1870, 2100)),
                field(t('minRating'), number('minRating', 1, 10, .1)), field(t('maxRuntime'), number('maxRuntime', 1, 999)),
                field(t('minVotes'), number('minVotes', 1, 999999), t('votesHint')), field(t('maxVotes'), number('maxVotes', 1, 999999)));
        };
        draw();
        preview();
        return [form, el('h2', 'hr-grouptitle', t('preview')), note, grid];
    }

    // ----- Chosen titles -----
    // Takes lines such as "1. **Heat** (1995) - why", plain JSON, or JSON inside an AI's answer.
    function parse(text) {
        const block = /```(?:json)?\s*([\s\S]*?)```/.exec(text), raw = (block ? block[1] : text).trim();
        if (/^[[{]/.test(raw)) {
            try {
                const data = JSON.parse(raw), list = Array.isArray(data) ? data : data.titles || data.movies || data.films || data.lists || [];
                const all = list.flatMap(x => x && x.titles ? x.titles : [x]);
                return all.map(x => typeof x === 'string' ? oneLine(x) : x && { title: String(x.title || x.name || ''), year: Number(x.year) || 0, type: x.type === 'tv' || x.type === 'movie' ? x.type : undefined, tmdb: Number(x.tmdb) || undefined }).filter(x => x && (x.title || x.tmdb));
            } catch (e) { /* then line by line */ }
        }
        return raw.split(/\r?\n/).filter(x => !/[:：]\s*$/.test(x)).map(oneLine).filter(Boolean);   // "Here is your list:"
    }
    function oneLine(text) {
        const s = text.replace(/[*_`]{1,3}/g, '').replace(/^\s*(?:[-•–]|\d{1,3}[.)])\s+/, '').trim();
        const m = /^["“„]?(.+?)["”]?\s*[([]((?:18|19|20)\d\d)(?:\s*[-–].*?)?[)\]]/.exec(s);
        return m ? { title: m[1], year: Number(m[2]) } : s ? { title: s.replace(/^["“„]|["”]$/g, '') } : null;
    }
    const written = x => (x.title || 'TMDB ' + x.tmdb) + (x.year ? ' (' + x.year + ')' : '');
    const same = (a, b) => a.tmdb === b.tmdb && a.type === b.type;

    function titleForm(mine) {
        const find = el('input', 'hr-input'), results = el('div', 'hr-list hr-results'), list = el('div', 'hr-list'), heading = el('h2', 'hr-grouptitle');
        const line = (x, ...actions) => {
            const row = el('div', 'hr-item hr-compact'), main = el('span', 'hr-itemmain'), side = el('div', 'hr-rowside hr-rowactions');
            main.append(el('span', 'hr-itemtitle', x.title || 'TMDB ' + x.tmdb), el('span', 'hr-dim hr-small', [x.year, x.type && HR.t(x.type), x.rating && '★ ' + x.rating].filter(Boolean).join('  ·  ')));
            side.append(...actions);
            row.append(image(x.poster), main, side);
            return row;
        };
        const drawList = focus => {
            heading.textContent = t('titles', mine.titles.length);
            list.replaceChildren(...mine.titles.map((x, i) => {
                const up = iconButton('arrow_upward', t('up') + ': ' + x.title, () => { mine.titles = move(mine.titles, i, i - 1); drawList([i - 1, 0]); });
                const down = iconButton('arrow_downward', t('down') + ': ' + x.title, () => { mine.titles = move(mine.titles, i, i + 1); drawList([i + 1, 1]); });
                up.disabled = !i; down.disabled = i === mine.titles.length - 1;
                return line(x, up, down, iconButton('close', t('remove') + ': ' + x.title, () => { mine.titles = mine.titles.filter((_, n) => n !== i); drawList([Math.min(i, mine.titles.length - 1), 2]); drawResults(); }));
            }));
            if (!mine.titles.length) list.append(el('p', 'hr-line hr-dim', t('noTitles')));
            else if (focus) { const b = list.children[focus[0]].querySelectorAll('.hr-icon'); (b[focus[1]].disabled ? b[1 - focus[1]] : b[focus[1]]).focus(); }
        };

        let found = null, timer = 0, turn = 0;
        const drawResults = () => {
            results.hidden = !found;
            if (!found) return;
            results.replaceChildren(...found.map(x => {
                const has = mine.titles.some(y => same(x, y)), b = button('hr-pill hr-again', t(has ? 'added' : 'addOne'));
                b.disabled = has;
                b.setAttribute('aria-label', b.textContent + ': ' + written(x));
                b.onclick = () => { mine.titles = mine.titles.concat(x); drawList(); drawResults(); find.focus(); };
                return line(x, b);
            }));
            if (!found.length) results.append(el('p', 'hr-line hr-dim', t('noFound')));
        };
        find.type = 'search'; find.placeholder = t('find'); find.setAttribute('aria-label', t('find'));
        find.oninput = () => {
            clearTimeout(timer);
            const now = ++turn, text = find.value.trim();
            if (text.length < 2) { found = null; drawResults(); return; }
            timer = setTimeout(async () => {
                try { const all = await HR.search(text); if (now !== turn) return; found = all.slice(0, 8).map(HR.toSaved); drawResults(); } catch (e) {
                    if (now === turn) { found = null; results.hidden = false; results.replaceChildren(el('p', 'hr-line hr-red', t('failed'))); }
                }
            }, 350);
        };

        const box = el('details', 'hr-paste'), area = el('textarea', 'hr-input'), go = button('hr-pill', t('pasteAdd')), note = noteEl();
        area.rows = 7; area.value = mine.paste; area.setAttribute('aria-label', t('paste')); area.placeholder = 'Heat (1995)\nInside Man (2006)';
        area.oninput = () => { mine.paste = area.value; };
        go.onclick = async () => {
            const wanted = parse(area.value).slice(0, 500);
            if (!wanted.length) { area.focus(); return; }
            go.disabled = area.disabled = true;
            say(note, t('looking', '0/' + wanted.length));
            try {
                const r = await HR.findTitles(wanted, (n, all) => say(note, t('looking', n + '/' + all))), before = mine.titles.length;
                for (const x of r.titles) if (!mine.titles.some(y => same(x, y))) mine.titles = mine.titles.concat(x);
                area.value = mine.paste = r.missing.map(written).join('\n');
                say(note, t('addedCount', mine.titles.length - before) + (r.missing.length ? ' ' + t('notFound', r.missing.length) : ''));
                drawList(); drawResults();
            } catch (e) { say(note, t('failed'), true); }
            go.disabled = area.disabled = false;
        };
        box.append(el('summary', 'hr-sidetitle', t('paste')), el('p', 'hr-note', t('pasteHint')), area, go, note);
        box.open = !!mine.paste || !mine.titles.length;
        drawList(); drawResults();
        const search = el('div', 'hr-finder');
        search.append(find, results);
        const columns = el('div', 'hr-two'), left = el('div'), right = el('div');
        left.append(search, box);
        right.append(heading, list);
        columns.append(left, right);
        return [columns];
    }

    // ---------- Everything as JSON ----------
    function asJson() {
        const area = el('textarea', 'hr-input hr-code'), note = noteEl(), tools = el('div', 'hr-tools hr-start hr-stick');
        area.value = JSON.stringify(state.lists, null, 2);
        area.spellcheck = false;
        area.setAttribute('aria-label', 'JSON');
        const saveIt = button('hr-pill hr-primary', t('save')), copy = button('hr-pill', t('copy')), back = button('hr-pill', t('back'));
        const start = area.value;
        saveIt.onclick = async () => {
            let data;
            try { data = JSON.parse(area.value); } catch (e) { say(note, t('badJson', e.message), true); return; }
            const lists = Array.isArray(data) ? data : data && data.lists;
            saveIt.disabled = area.disabled = true;
            try {
                const missing = [];
                for (const l of Array.isArray(lists) ? lists : []) {
                    if (!l || !Array.isArray(l.titles)) continue;
                    const r = await HR.findTitles(l.titles.map(x => typeof x === 'string' ? oneLine(x) : x).filter(Boolean), (n, all) => say(note, t('looking', n + '/' + all)));
                    l.titles = r.titles;
                    missing.push(...r.missing.map(written));
                }
                say(note, t('saving'));
                await save(lists);
                if (note.isConnected) manager(t('saved') + (missing.length ? ' ' + t('missing', missing.join(', ')) : ''));
            } catch (e) { say(note, e.message, true); }
            saveIt.disabled = area.disabled = false;
        };
        // navigator.clipboard only exists on https pages.
        copy.onclick = () => { area.select(); document.execCommand('copy'); say(note, t('copied')); };
        back.onclick = () => { if (area.value === start) return manager(); confirmed(back, t('discard'), () => manager()); back.click(); };
        tools.append(saveIt, copy, back, note);
        HR.showPage(t('json'), [tools, el('p', 'hr-note', t('jsonHint', state.file)), area]);
    }

    HR.editLists = async () => {
        if (!await HR.isAdmin()) return;
        if (!draft || JSON.stringify(result()) === draft.start) return manager();
        // The lists may have changed since: find the one being edited again, or save it as a new one.
        try { changed(await send({ type: 'GET', url: api().getUrl('/HomeRows/Lists') })); } catch (e) { /* saving will tell */ }
        if (draft.index >= 0) draft.index = state.lists.findIndex(l => JSON.stringify(l) === JSON.stringify(draft.was));
        drawEditor();
    };
})();
