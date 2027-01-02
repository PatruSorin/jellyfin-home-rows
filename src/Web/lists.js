/* Home Rows: the page where administrators add, edit, reorder and delete the top lists, and the AI chat for everyone, which also helps to find a title from the search page. */
(function () {
    'use strict';
    const HR = window.HomeRows;
    if (!HR || !HR.el || HR.editLists) return;
    const { el, button, api } = HR;

    const t = HR.texts('lists');


    // The genres of TMDB that movies and series have.
    const GENRES = {
        movie: [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53, 10752, 37],
        tv: [10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10764, 10765, 10768, 37]
    };
    const LANGUAGES = ['en', 'ro', 'fr', 'de', 'it', 'es', 'pt', 'nl', 'da', 'sv', 'no', 'fi', 'pl', 'cs', 'hu', 'el', 'tr', 'ru', 'uk', 'he', 'ar', 'fa', 'hi', 'ja', 'ko', 'zh', 'cn', 'th'];
    // TMDB says "cn" for Cantonese.
    const languageName = code => { try { const n = new Intl.DisplayNames([HR.locale()], { type: 'language' }).of(code === 'cn' ? 'yue' : code); return n[0].toUpperCase() + n.slice(1); } catch (e) { return code; } };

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

    // The handle at the start of a row. For the keyboard there are the arrow buttons.
    const grip = () => { const g = el('span', 'material-icons hr-grip drag_indicator'); g.title = t('drag'); g.setAttribute('aria-hidden', 'true'); return g; };
    // Lets the rows of a list be dragged: with a mouse anywhere on the row, by touch on its handle, so that swiping still scrolls.
    function sortable(list, moved) {
        list.classList.add('hr-sortable');
        list.ondragstart = e => e.preventDefault();   // the browser's own dragging of pictures
        list.onpointerdown = e => {
            const row = e.target.closest('.hr-item'), held = e.target.closest('.hr-grip');
            if (!row || e.button || !e.isPrimary || (!held && (e.pointerType !== 'mouse' || e.target.closest('.hr-rowactions')))) return;
            const page = row.closest('.hr-page'), from = [...list.children].indexOf(row), id = e.pointerId, startY = e.clientY, start = row.offsetTop - startY - page.scrollTop;
            let y = startY, on = false, frame = 0;
            // The others make way and the row itself stays in the page, otherwise the browser would let go of it.
            const place = () => {
                const first = list.firstElementChild.offsetTop, last = list.lastElementChild;
                const top = Math.min(Math.max(start + y + page.scrollTop, first), last.offsetTop + last.offsetHeight - row.offsetHeight);
                for (let n = row.nextElementSibling; n && top + row.offsetHeight > n.offsetTop + n.offsetHeight / 2; n = row.nextElementSibling) row.before(n);
                for (let p = row.previousElementSibling; p && top < p.offsetTop + p.offsetHeight / 2; p = row.previousElementSibling) row.after(p);
                row.style.transform = 'translateY(' + (top - row.offsetTop) + 'px)';
            };
            const step = () => {
                if (!row.isConnected) return end();
                const above = (parseFloat(page.style.paddingTop) || 0) + 110 - y, below = y - window.innerHeight + 70;   // near an edge the page scrolls along
                if (above > 0) page.scrollTop -= Math.min(above / 5, 18); else if (below > 0) page.scrollTop += Math.min(below / 5, 18);
                place();
                frame = requestAnimationFrame(step);
            };
            const move = k => {
                if (k.pointerId !== id) return;
                y = k.clientY;
                if (on || (!held && Math.abs(y - startY) < 6)) return;
                on = true;
                row.classList.add('hr-dragged');
                step();
            };
            const end = k => {
                if (k && k.pointerId !== undefined && k.pointerId !== id) return;
                cancelAnimationFrame(frame);
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', end);
                window.removeEventListener('pointercancel', end);
                window.removeEventListener('keydown', key, true);
                if (!on) return;
                on = false;
                if (row.isConnected && k && k.type === 'pointerup') place();
                row.classList.remove('hr-dragged');
                row.style.transform = '';
                // Letting go is not a click on the row.
                const no = c => { c.stopPropagation(); c.preventDefault(); };
                window.addEventListener('click', no, true);
                setTimeout(() => window.removeEventListener('click', no, true));
                if (!row.isConnected) return;
                const to = [...list.children].indexOf(row);
                if (k && k.type === 'pointerup') { if (to !== from) moved(from, to); return; }
                row.remove();   // given up: back to where it was
                list.insertBefore(row, list.children[from] || null);
            };
            const key = k => { if (on && k.key === 'Escape') { k.stopPropagation(); k.preventDefault(); end(k); } };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', end);
            window.addEventListener('pointercancel', end);
            window.addEventListener('keydown', key, true);
        };
    }

    function describe(l) {
        if (l.titles) return t('titleKind', l.titles.length);
        const r = l.rule;
        return [t('auto'), t(r.media === 'tv' ? 'series' : 'movies'), t(r.order === 'new' ? 'newest' : r.order), r.genre && HR.genreName(r.genre), r.language && languageName(r.language),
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
        if (state.error) say(note, t('broken', HR.message(state.error)), true);

        const add = button('hr-pill hr-primary', t('add')), ai = button('hr-pill', t('ai')), json = button('hr-pill', t('json')), reset = button('hr-pill', t('reset'));
        add.onclick = () => editor(-1);
        ai.onclick = () => chatPage();
        json.onclick = asJson;
        confirmed(reset, t('resetSure'), async () => {
            try { changed(await send({ type: 'DELETE', url: api().getUrl('/HomeRows/Lists', { revision: state.revision }) })); lists = state.lists; draw(); reset.hidden = true; say(note, t('saved')); } catch (e) { say(note, e.message, true); }
        });
        reset.hidden = !state.custom;
        tools.append(add, ai, json, reset);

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
                const edit = button('hr-pill hr-again', t('edit')), remove = button('hr-pill hr-again hr-danger', t('delete'));
                edit.onclick = () => editor(i);
                confirmed(remove, t('delete') + '?', () => change(lists.filter((_, n) => n !== i)));
                side.append(up, down, edit, remove);
                row.append(grip(), text, side);
                return row;
            }));
            if (!lists.length) list.append(el('p', 'hr-line hr-dim', t('none')));
            if (focus) { const b = list.children[focus[0]].querySelectorAll('.hr-icon'); (b[focus[1]].disabled ? b[1 - focus[1]] : b[focus[1]]).focus(); }
        };
        sortable(list, (from, to) => change(move(lists, from, to)));
        draw();
    }

    // ---------- One list ----------
    // What was not saved yet survives closing the page: opening it again continues there.
    // made: a list from the AI chat. It counts as not saved yet, and leaving it leads back to the chat.
    function editor(index, made) {
        const from = made || (index < 0 ? { name: '', rule: { media: 'movie', order: 'best', minVotes: 500 } } : state.lists[index]);
        draft = {
            index, was: from, name: made ? made.name : index < 0 ? '' : HR.listName(from), made: !!made, kind: from.titles ? 'chosen' : 'auto', ranked: !!from.ranked,
            rule: Object.assign({ media: 'movie', order: 'best' }, from.rule), titles: (from.titles || []).slice(), paste: ''
        };
        draft.start = made ? '' : JSON.stringify(result());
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
        const leave = () => { draft = null; if (mine.made) chatPage(); else manager(); };
        cancel.onclick = () => {
            if (JSON.stringify(result()) === mine.start) return leave();
            confirmed(cancel, t('discard'), leave);
            cancel.click();
        };
        const top = el('div', 'hr-tools hr-start'), hint = el('p', 'hr-note'), actions = el('div', 'hr-tools hr-start hr-stick');
        top.append(field(t('name'), name), kind, rankedBox);
        actions.append(saveIt, cancel, note);
        const drawBody = () => { hint.textContent = t(mine.kind === 'auto' ? 'autoHint' : 'chosenHint'); body.replaceChildren(...(mine.kind === 'auto' ? ruleForm(mine) : titleForm(mine))); };
        HR.showPage(mine.index < 0 ? t('add') : mine.name, [actions, top, hint, body]);
        drawBody();
        if (mine.index < 0 && !mine.made) name.focus();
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
            const genres = GENRES[r.media].map(id => [id, HR.genreName(id)]).sort((a, b) => a[1].localeCompare(b[1]));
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
            main.append(el('span', 'hr-itemtitle', x.title || 'TMDB ' + x.tmdb), el('span', 'hr-dim hr-small', [x.year, x.type && HR.t(x.type), x.rating && '★ ' + HR.number(x.rating, 1)].filter(Boolean).join('  ·  ')));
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
                const row = line(x, up, down, iconButton('close', t('delete') + ': ' + x.title, () => { mine.titles = mine.titles.filter((_, n) => n !== i); drawList([Math.min(i, mine.titles.length - 1), 2]); drawResults(); }));
                row.prepend(grip());
                return row;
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
        sortable(list, (from, to) => { mine.titles = move(mine.titles, from, to); drawList(); });
        drawList(); drawResults();
        const search = el('div', 'hr-finder');
        search.append(find, results);
        const columns = el('div', 'hr-two'), left = el('div'), right = el('div');
        left.append(search, box);
        right.append(heading, list);
        columns.append(left, right);
        return [columns];
    }

    // ---------- Chatting with an AI, to make a list or to find a title ----------
    // The conversation stays until the page is reloaded. The server keeps nothing, so all of it goes along each time.
    // Both kinds have their own conversation; chat is the one on the page.
    const chats = {};
    const newChat = (find, question) => chats[find ? 'find' : 'list'] = { who: api().getCurrentUserId(), find, question, turns: [], text: question || '', note: '', busy: false };
    let chat = null, redraw = () => { /* no chat on the page */ };

    async function ask(mine) {
        const text = mine.text.trim(), last = mine.turns[mine.turns.length - 1];
        if (!text || mine.busy) return;
        const missing = last && last.missing.length ? '\n\n[Not found: ' + last.missing.map(written).join(', ') + ']' : '';
        const turn = { mine: true, text, sent: text + missing };
        const show = (note, bad) => { mine.note = note; mine.bad = bad; if (chat === mine) redraw(); };
        mine.turns.push(turn);
        mine.text = '';
        mine.busy = true;
        show(t('thinking'));
        try {
            const a = await send({
                type: 'POST', url: api().getUrl('/HomeRows/Chat'), contentType: 'application/json',
                data: JSON.stringify({ find: mine.find, messages: mine.turns.map(x => ({ role: x.mine ? 'user' : 'assistant', text: x.sent })) })
            });
            // Only titles that exist are shown; the lookup also brings their posters.
            const r = a.titles.length ? await HR.findTitles(a.titles, (n, all) => show(t('looking', n + '/' + all))).catch(() => { throw new Error(t('failed')); }) : { titles: [], missing: [] };
            const titles = r.titles.filter((x, i) => r.titles.findIndex(y => same(x, y)) === i);
            mine.turns.push({ text: a.reply, sent: JSON.stringify(a), name: a.name, ranked: a.ranked, titles, missing: r.missing });
            mine.busy = false;
            show('');
        } catch (e) {
            // The question goes back into the box, so that it can be sent again.
            mine.turns.pop();
            mine.text = mine.text || text;
            mine.busy = false;
            show(e.message, true);
        }
    }

    // question: what was typed in the search box. Asking the same again leads back to its conversation.
    async function chatPage(find = false, question = '') {
        const boss = !find && await HR.isAdmin(), old = chats[find ? 'find' : 'list'];
        const same = old && old.who === api().getCurrentUserId() && (!question || (old.question === question && (old.busy || old.turns.length)));   // nobody sees what another user wrote
        chat = same ? old : newChat(find, question);
        const thread = el('div', 'hr-chat'), note = noteEl(), form = el('form', 'hr-chatform'), area = el('textarea', 'hr-input');
        const go = el('button', 'hr-pill hr-primary', t('send')), fresh = button('hr-pill', t('newChat')), back = button('hr-pill', t('back')), tools = el('div', 'hr-tools hr-start');
        thread.setAttribute('role', 'log');
        go.type = 'submit';
        area.rows = 2; area.maxLength = 4000; area.placeholder = t(find ? 'findExample' : 'chatExample'); area.setAttribute('aria-label', t('chatLabel'));
        area.oninput = () => { chat.text = area.value; };
        area.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(chat); } };
        form.onsubmit = e => { e.preventDefault(); ask(chat); area.focus(); };
        back.hidden = !boss;
        back.onclick = () => manager();
        let hint = '';
        send({ type: 'GET', url: api().getUrl('/HomeRows/Settings') }).then(s => { hint = s.ai ? t(find ? 'findHint' : 'chatHint', s.ai) + (boss ? ' ' + t('chatSave') : '') : HR.message({ key: 'noAiKey' }); draw(); }, () => { /* sending will tell */ });
        fresh.onclick = () => { chat = newChat(find); draw(); area.focus(); };

        // The last question goes to the top, with its answer below it.
        const toLast = () => { const all = thread.querySelectorAll('.hr-mine'); if (all.length) all[all.length - 1].scrollIntoView(); };
        const bubble = x => {
            const box = el('div', 'hr-turn' + (x.mine ? ' hr-mine' : ''));
            if (x.text) box.append(el('p', 'hr-bubble', x.text));
            if (x.mine || !(x.titles.length || x.missing.length)) return box;
            if (find) {
                // Jellyfin's own cards: to play what is on the server and request what is not.
                const grid = HR.gridEl();
                grid.classList.add('hr-found');
                if (x.titles.length) HR.cardsFor(x.titles).then(cards => { grid.append(...cards.map(HR.gridCard)); if (thread.lastChild === box) toLast(); }, e => { console.warn('[Home Rows] cards', e); box.append(el('p', 'hr-note hr-error', t('failed'))); });
                if (x.titles.length) box.append(grid);
                if (x.missing.length) box.append(el('p', 'hr-note', t('missing', x.missing.map(written).join(', '))));
                return box;
            }
            const list = el('div', 'hr-list hr-chatlist');
            list.append(...x.titles.map((y, i) => {
                const row = el('div', 'hr-item hr-compact'), main = el('span', 'hr-itemmain');
                main.append(el('span', 'hr-itemtitle', (x.ranked ? i + 1 + '. ' : '') + y.title), el('span', 'hr-dim hr-small', [y.year, HR.t(y.type), y.rating && '★ ' + HR.number(y.rating, 1)].filter(Boolean).join('  ·  ')));
                row.append(image(y.poster), main);
                return row;
            }));
            if (x.titles.length) {
                const made = { name: x.name || t('ai'), ranked: x.ranked, titles: x.titles }, actions = el('div', 'hr-actions');
                const open = button('hr-pill' + (boss ? '' : ' hr-primary'), t('showTitles')), use = button('hr-pill hr-primary', t('useList'));
                open.onclick = () => HR.openPage(made);
                use.onclick = () => editor(-1, made);
                actions.append(...(boss ? [use, open] : [open]));
                box.append(el('h2', 'hr-grouptitle', [x.name, t('titleKind', x.titles.length)].filter(Boolean).join('  ·  ')), list, actions);
            }
            if (x.missing.length) box.append(el('p', 'hr-note', t('missing', x.missing.map(written).join(', '))));
            return box;
        };
        let shown = null;
        const draw = () => {
            if (!thread.isConnected) return;
            // Only what is new is added, so that lists scrolled halfway stay where they are.
            if (shown !== chat || thread.children.length > chat.turns.length) thread.replaceChildren();
            shown = chat;
            const added = chat.turns.slice(thread.children.length).map(bubble);
            thread.append(...added);
            if (area.value !== chat.text) area.value = chat.text;
            go.disabled = chat.busy;
            fresh.hidden = !chat.turns.length;
            say(note, chat.note || (chat.turns.length ? '' : hint), chat.bad);
            if (added.length) toLast();
        };
        redraw = draw;
        tools.append(back, fresh);
        form.append(area, go);
        HR.showPage(t(find ? 'findTitle' : 'ai'), [tools, thread, note, form]);
        draw();
        area.focus();
        if (!same && question) ask(chat);
    }

    // ---------- The way to the chat from the search page ----------
    // Under the search box; Jellyfin's results and those of Jellyfin Enhanced stay as they are.
    let aiFor = '', aiOn = null, queued = false;
    function hasAi() {
        const id = api() && api().getCurrentUserId();
        if (!id) return Promise.resolve(false);
        if (aiFor !== id) {
            aiFor = id;
            aiOn = send({ type: 'GET', url: api().getUrl('/HomeRows/Settings') }).then(s => !!s.ai, () => { aiFor = ''; return false; });
        }
        return aiOn;
    }
    async function offer() {
        const fields = document.querySelector('#searchPage:not(.hide) .searchFields'), input = fields && fields.querySelector('#searchTextInput');
        if (!input || !HR.ready(offer) || !await hasAi() || !fields.isConnected) return;
        const text = input.value.trim().slice(0, 1000);
        let b = fields.querySelector('.hr-asksearch');
        if (!b) {
            b = button('hr-asksearch');
            const icon = el('span', 'material-icons auto_awesome');
            icon.setAttribute('aria-hidden', 'true');
            b.append(icon, el('span'));
            b.onclick = () => chatPage(true, input.value.trim().slice(0, 1000));
            fields.append(b);
        }
        const label = t('askSearch', text);
        if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
        b.hidden = text.length < 2;
    }
    const offerSoon = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; offer(); }, 150); } };
    new MutationObserver(offerSoon).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('input', e => { if (e.target.id === 'searchTextInput') offerSoon(); }, true);
    offerSoon();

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

    HR.askAi = () => chatPage();
    HR.editLists = async () => {
        if (!await HR.isAdmin()) return;
        if (!draft || JSON.stringify(result()) === draft.start) return manager();
        // The lists may have changed since: find the one being edited again, or save it as a new one.
        try { changed(await send({ type: 'GET', url: api().getUrl('/HomeRows/Lists') })); } catch (e) { /* saving will tell */ }
        if (draft.index >= 0) draft.index = state.lists.findIndex(l => JSON.stringify(l) === JSON.stringify(draft.was));
        drawEditor();
    };
})();
