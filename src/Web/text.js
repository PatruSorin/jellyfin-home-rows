/* Home Rows: every text of the plugin, in one place. Loaded before the other scripts.
   A word that Jellyfin has itself comes from Jellyfin's own translations; only the rest is written here.
   To add a language, copy the "en" block and translate it. */
(function () {
    'use strict';
    if (window.HomeRows) return;

    // Our name -> the name in Jellyfin's translation files.
    const JELLYFIN = {
        movie: 'Movie', tv: 'Series', movies: 'Movies', series: 'TypeOptionPluralSeries', because: 'RecommendationBecauseYouWatched', send: 'ButtonSend', close: 'ButtonClose', more: 'ButtonMore', edit: 'Edit',
        all: 'All', downloads: 'DownloadManager', specials: 'OptionSpecialEpisode', get: 'Download', name: 'LabelName', save: 'Save', cancel: 'ButtonCancel', genre: 'Genre',
        language: 'LabelOriginalLanguage', addOne: 'Add', copy: 'Copy', copied: 'Copied', back: 'ButtonBack', 'delete': 'Delete'
    };

    const TEXT = {
        en: {
            common: {
                loading: 'Loading…', ai: 'Create with AI', failed: 'That did not work. Try again in a moment.'
            },
            home: {
                latest: 'Recently added', trending: 'Trending now', lists: 'Top lists', request: 'Request', requested: 'Requested', onServer: 'On the server', cancel: 'Remove request',
                cancelTitle: 'Remove this request?', cancelNo: 'Keep it', cancelAsk: '“{0}” will no longer be downloaded.',
                adminOnly: 'This request is already approved, or was made by someone else. An administrator can cancel it.', empty: 'Nothing to show here.',
                error: 'Could not load this list from Seerr.', needUpdate: 'This list needs Jellyfin Enhanced 12.20 or newer.', topMovies: 'Top 100 movies', topShows: 'Top 100 shows',
                popMovies: 'Popular movies', popShows: 'Popular shows', gems: 'Hidden gems', recent: 'Best of the 2020s', d2010: 'Best of the 2010s', d2000: 'Best of the 2000s',
                d1990: 'Best of the 1990s', classics: 'Classics before 1980', waiting: '“{0}” is waiting for approval in Seerr.',
                added: 'Seerr did not pass “{0}” on, so it was added directly.', notAdded: '“{0}” is not being downloaded.',
                thinksHas: 'Seerr thinks “{0}” is already on the server, so it will not be downloaded. An administrator can add it.', romanian: 'Romanian films', moreOf: 'More: {0}',
                openIn: 'Open in {0}'
            },
            requests: {
                title: 'Requests', refresh: 'Check downloads', problem: 'Needs attention', active: 'Downloading', missing: 'Missing', waiting: 'Waiting', nothing: 'Nothing here. All good.',
                setup: 'Add your Radarr and Sonarr addresses in Dashboard > Plugins > Home Rows to see downloads.', noSeerr: 'Seerr could not be read, so who requested what is not shown.',
                health: '{0} reports', unmatched: 'Downloads that do not match any title', by: 'Requested by {0}', direct: 'Added directly', lastSearch: 'Last search {0}',
                never: 'Never searched', missingEps: '{0} episodes missing', sApproval: 'Waiting for approval', sDeclined: 'Declined', sNotSent: 'Approved, but not in {0}',
                sGone: 'Seerr thinks it is on the server', sFailed: 'Download has a problem', sImport: 'Downloaded, but could not be added', sPaused: 'Paused in the download client',
                sQueued: 'Queued', sImporting: 'Adding to library', sUnmonitored: 'Not monitored', sUnreleased: 'Not released yet', sNotFound: 'No suitable release found',
                dApproval: 'Approve this request to start looking for it.',
                // For users who are not administrators.
                uApproval: 'An administrator has to approve this first.', uProblem: 'An administrator has to look at this.', uMissing: 'No download has been found yet.',
                uSetup: 'Downloads cannot be shown yet. An administrator has to connect Radarr and Sonarr.', uNoSeerr: 'Your requests could not be loaded. Try again later.',
                uDown: '{0} cannot be reached right now, so some of your requests may be missing here.',
                dGone: 'Seerr closed this request as finished, but the title is not in {0} or in your library. Try again adds it to {0} directly and starts a search.',
                dNotSent: 'Seerr approved this, but {0} does not have it. Try again adds it to {0} directly and starts a search. If this keeps happening, check the {0} settings in Seerr.',
                dFailed: 'This download is stuck or failed. Try another release: this one is removed and blocked, and a new search starts.',
                dImport: 'The files arrived, but {0} could not add them. The message below says why.', dDown: 'Nothing to do. It is added to your library when it finishes.',
                dPaused: 'Resume it in your download client, or try another release.', dQueued: 'It starts when the download client has a free slot.',
                dUnmonitored: '{0} ignores this title until monitoring is on.', dUnreleased: 'It is searched automatically once it is released.',
                dNever: 'No search has run for this title. Start one now.',
                dNotFound: 'The last search found nothing that fits your quality rules. Search again, or see what is available and choose a release yourself.', search: 'Search now',
                releases: 'Choose a release', monitor: 'Turn on monitoring', approve: 'Approve', retry: 'Try another release', remove: 'Remove download', sure: 'Confirm?',
                working: 'Working…', searchStarted: 'Search started. New downloads appear here within a minute or so.', done: 'Done.', approved: 'Approved.',
                pack: 'This affects every episode in the same download.', history: 'History', noHistory: 'Nothing has been tried yet.', season: 'Season {0}', allSeasons: 'All seasons',
                asking: 'Asking your indexers. This can take a minute…', noReleases: 'No releases found.', seeders: '{0} seeders', days: '{0} days old', left: '{0} left',
                find: 'Search titles', noMatch: 'No titles match your search.', notices: 'Notifications', again: 'Try again',
                againHint: 'Removes and blocks this download, then searches for another release', hintSearch: 'Searches your indexers again',
                hintMonitor: 'Turns on monitoring, then searches', hintAdd: 'Adds this title to {0} and searches for it', added: 'Added with the {0} profile. The search has started.',
                grabbed: 'Sent to download client', downloadFailed: 'Download failed', downloadIgnored: 'Download ignored', imported: 'Added to library', fileDeleted: 'File deleted',
                fileRenamed: 'File renamed'
            },
            lists: {
                title: 'Edit top lists', add: 'New list', json: 'Edit as JSON', reset: 'Standard lists', resetSure: 'Replace all lists?', up: 'Move up', down: 'Move down', drag: 'Drag to move',
                none: 'There are no lists. The Top lists row is hidden until you add one.', saved: 'Saved.', saving: 'Saving…',
                broken: 'The JSON file on the server has a mistake, so the standard lists are shown. Saving here replaces the file; a copy is kept. The mistake: {0}',
                nameNeeded: 'Give the list a name first.', auto: 'Automatic', chosen: 'Chosen titles', discard: 'Discard changes?', numbered: 'Number the titles 1, 2, 3…',
                autoHint: 'Fills itself from these rules and stays up to date.', chosenHint: 'Contains exactly the titles you add.', media: 'Show', order: 'Order', best: 'Best rated',
                popular: 'Most popular', newest: 'Newest', from: 'From year', to: 'To year', any: 'Any', minVotes: 'At least … votes', maxVotes: 'At most … votes', minRating: 'Rating from',
                maxRuntime: 'Longest, in minutes', votesHint: 'More votes means better known titles.', preview: 'Preview', nothing: 'No titles match these rules.',
                outdated: 'This needs Jellyfin Enhanced 12.20 or newer.', find: 'Search for a movie or series', added: 'Added', noFound: 'Nothing found.', paste: 'Paste a list',
                pasteHint: 'One title per line, best with the year: Heat (1995). A list from an AI chat or JSON works too.', pasteAdd: 'Add these', looking: 'Looking up {0}…',
                addedCount: 'Added: {0}.', notFound: 'Not found, still in the box: {0}. Check the spelling and the year.', titles: 'Titles ({0})',
                noTitles: 'No titles yet. Search above or paste a list.', titleKind: '{0} titles', upTo: 'until {0}', since: 'since {0}', votes: '{0}+ votes',
                jsonHint: 'This is the file {0}. Changing it here checks it first. Titles need only a name and a year; the rest is looked up when you save.',
                badJson: 'This is not valid JSON: {0}', missing: 'Not found and left out: {0}.',
                newChat: 'New chat', useList: 'Use this list', thinking: 'Thinking… This can take up to a minute.', chatLabel: 'Your message',
                askSearch: 'Ask AI: “{0}”', findTitle: 'Find with AI', findExample: 'For example: it was older, and in black and white',
                findHint: 'Describe what you remember or what you feel like watching. Your messages are sent to {0}.',
                chatExample: 'For example: 20 heist films, best first, nothing before 1990',
                chatHint: 'Describe the list you want, then keep talking to change it. Your messages are sent to {0}.',
                chatSave: '“Use this list” opens it in the editor; nothing is saved until you save it there.', showTitles: 'Show titles'
            },
            settings: {
                intro: 'The home rows use the Seerr connection of Jellyfin Enhanced. Radarr and Sonarr are needed for the Requests page.',
                keys: 'Leave the address and API key empty to use the ones already saved in Jellyfin Enhanced. To use others, fill in both; the API keys are under Settings > General in each app.',
                local: 'Use your server\'s own address, such as http://192.168.1.10:7878. "localhost" usually does not work from inside a container.', address: '{0} address',
                apiKey: '{0} API key', publicUrl: 'Address for the "Open in {0}" button, only if your browser needs a different one', homePage: 'Home page', genreRows: 'Genre rows',
                becauseRows: '"Because you watched" rows', perRow: 'Titles per row', hideGenres: 'Genres to hide, separated by commas', saveTest: 'Save and test connections',
                testing: 'Testing connections…', notSetUp: '{0}: not set up here or in Jellyfin Enhanced', connected: '{0}: connected to {1} (version {2})',
                fromEnhanced: 'the settings come from Jellyfin Enhanced', manyServers: 'it has {0} servers, the first one is used', noConnection: 'could not connect',
                notSaved: 'The settings could not be saved.', aiTitle: 'AI chat', aiKey: '{0} API key', aiService: 'Who answers', aiGroq: 'Groq (has a free plan)', aiClaude: 'Claude (each answer is billed)',
                aiIntro: 'Optional. With a key, every user can have lists of titles made from a description; only administrators can save them as top lists. Get a key for Groq at console.groq.com, or for Claude at platform.claude.com. All users share the limits and the costs of that account.',
                aiReady: '{0}: connected', aiOff: '{0}: no API key, so the AI chat is off'
            },
            errors: {
                needsBoth: '{0} needs both an address and an API key in the Home Rows settings.', badAddress: 'The {0} address is not valid. It should look like http://192.168.1.10:7878',
                refusedKey: '{0} refused the API key.', itemGone: '{0} could not find that item. It may have been removed.',
                redirected: '{0} redirected the request. Check the address, including any URL base.', answered: '{0} answered with an error ({1}). {2}',
                tooSlow: '{0} took too long to answer.', noConnection: 'Could not connect to {0}. Check that it is running and that the address is right.',
                badAnswer: '{0} did not send a valid answer. Check the address, including any URL base.', chooseSeason: 'Choose a season first.',
                noTvdb: 'Seerr has no TVDB number for this show, so it has to be added in Sonarr itself.', noTitle: '{0} could not find this title.',
                noProfile: '{0} has no quality profile or root folder to add this title with.',
                hasFile: '{0} has already downloaded this title, so it was left as it is. It can be removed in {0}.',
                changed: 'The lists were changed somewhere else in the meantime. Open this page again to see them.', cannotRead: 'Jellyfin could not read the file with the lists.',
                cannotWrite: 'Jellyfin could not write the file with the lists. Check the permissions of its configurations folder.', badJson: 'invalid JSON on line {0}.',
                notArray: 'This has to be a JSON array of lists.', tooManyLists: 'There can be at most {0} lists.', noName: 'List {0} has no name.',
                tooManyTitles: '“{0}” has more than {1} titles.', needsContent: '“{0}” needs either "titles" or a "rule".',
                noAiKey: 'The AI chat is not set up. An administrator can add an API key in Dashboard > Plugins > Home Rows.', aiRefused: 'The AI declined this request. Try describing it differently.',
                aiNoAnswer: 'The AI did not give a usable answer. Try again, or ask for a shorter list.', aiTooLong: 'This conversation has become too long. Start a new chat.',
                aiBusy: 'The AI is too busy, or the limit of the account is reached. Try again in a minute.', aiNoConnection: 'Jellyfin could not connect to the AI. Check the internet connection of the server.'
            }
        },
        ro: {
            common: {
                loading: 'Se încarcă…', ai: 'Creează cu AI', failed: 'Nu a funcționat. Încearcă din nou peste câteva momente.'
            },
            home: {
                latest: 'Adăugate recent', trending: 'În tendințe acum', lists: 'Topuri', request: 'Solicită', requested: 'Solicitat', onServer: 'Pe server', cancel: 'Renunță la solicitare',
                cancelTitle: 'Renunți la solicitare?', cancelNo: 'Păstrează', cancelAsk: '„{0}” nu va mai fi descărcat.',
                adminOnly: 'Solicitarea este deja aprobată sau a fost făcută de altcineva. O poate anula un administrator.', empty: 'Nimic de afișat aici.',
                error: 'Lista nu a putut fi încărcată din Seerr.', needUpdate: 'Lista necesită Jellyfin Enhanced 12.20 sau mai nou.', topMovies: 'Top 100 filme',
                topShows: 'Top 100 seriale', popMovies: 'Filme populare', popShows: 'Seriale populare', gems: 'Comori ascunse', recent: 'Cele mai bune din anii 2020',
                d2010: 'Cele mai bune din anii 2010', d2000: 'Cele mai bune din anii 2000', d1990: 'Cele mai bune din anii 1990', classics: 'Clasice de dinainte de 1980',
                waiting: '„{0}” așteaptă aprobarea în Seerr.', added: 'Seerr nu a trimis mai departe „{0}”, așa că a fost adăugat direct.', notAdded: '„{0}” nu se descarcă.',
                thinksHas: 'Seerr crede că „{0}” este deja pe server, deci nu va fi descărcat. Îl poate adăuga un administrator.', romanian: 'Filme românești', moreOf: 'Mai multe: {0}',
                openIn: 'Deschide în {0}'
            },
            requests: {
                title: 'Solicitări', refresh: 'Verifică descărcările', problem: 'Necesită atenție', active: 'Se descarcă', missing: 'Lipsesc', waiting: 'În așteptare',
                nothing: 'Nimic aici. Totul e în regulă.', setup: 'Adaugă adresele Radarr și Sonarr în Panou de control > Pluginuri > Home Rows pentru a vedea descărcările.',
                noSeerr: 'Seerr nu a putut fi citit, deci nu se vede cine a făcut solicitările.', health: '{0} raportează', unmatched: 'Descărcări care nu corespund niciunui titlu',
                by: 'Solicitat de {0}', direct: 'Adăugat direct', lastSearch: 'Ultima căutare {0}', never: 'Necăutat', missingEps: '{0} episoade lipsă', sApproval: 'Așteaptă aprobarea',
                sDeclined: 'Respins', sNotSent: 'Aprobat, dar lipsește din {0}', sGone: 'Seerr crede că e pe server', sFailed: 'Descărcarea are o problemă',
                sImport: 'Descărcat, dar nu a putut fi adăugat', sPaused: 'În pauză în clientul de descărcare', sQueued: 'În coadă', sImporting: 'Se adaugă în bibliotecă',
                sUnmonitored: 'Nemonitorizat', sUnreleased: 'Încă nelansat', sNotFound: 'Nicio versiune potrivită', dApproval: 'Aprobă solicitarea pentru a începe căutarea.',
                uApproval: 'Un administrator trebuie să aprobe mai întâi solicitarea.', uProblem: 'Un administrator trebuie să verifice acest titlu.',
                uMissing: 'Nu s-a găsit încă nicio descărcare.', uSetup: 'Descărcările nu pot fi afișate încă. Un administrator trebuie să conecteze Radarr și Sonarr.',
                uNoSeerr: 'Solicitările tale nu au putut fi încărcate. Încearcă mai târziu.', uDown: '{0} nu poate fi contactat acum, așa că unele solicitări ar putea lipsi de aici.',
                dGone: 'Seerr a închis solicitarea ca finalizată, dar titlul nu este nici în {0}, nici în biblioteca ta. „Încearcă din nou” îl adaugă direct în {0} și pornește o căutare.',
                dNotSent: 'Seerr a aprobat titlul, dar {0} nu îl are. „Încearcă din nou” îl adaugă direct în {0} și pornește o căutare. Dacă se repetă, verifică setările {0} din Seerr.',
                dFailed: 'Descărcarea e blocată sau a eșuat. Încearcă altă versiune: aceasta e ștearsă și blocată, apoi pornește o nouă căutare.',
                dImport: 'Fișierele au sosit, dar {0} nu le-a putut adăuga. Mesajul de mai jos spune de ce.', dDown: 'Nu e nimic de făcut. Se adaugă în bibliotecă la final.',
                dPaused: 'Reia descărcarea în client sau încearcă altă versiune.', dQueued: 'Pornește când clientul are un loc liber.',
                dUnmonitored: '{0} ignoră titlul până când pornești monitorizarea.', dUnreleased: 'Va fi căutat automat după lansare.',
                dNever: 'Titlul nu a fost căutat încă. Pornește o căutare.',
                dNotFound: 'Ultima căutare nu a găsit nimic potrivit cu regulile tale de calitate. Caută din nou sau alege chiar tu o versiune.', search: 'Caută acum',
                releases: 'Alege o versiune', monitor: 'Pornește monitorizarea', approve: 'Aprobă', retry: 'Încearcă altă versiune', remove: 'Șterge descărcarea', sure: 'Confirmi?',
                working: 'Se lucrează…', searchStarted: 'Căutarea a pornit. Descărcările noi apar aici în circa un minut.', done: 'Gata.', approved: 'Aprobat.',
                pack: 'Afectează toate episoadele din aceeași descărcare.', history: 'Istoric', noHistory: 'Nu s-a încercat nimic încă.', season: 'Sezonul {0}',
                allSeasons: 'Toate sezoanele', asking: 'Se întreabă indexatoarele. Poate dura un minut…', noReleases: 'Nicio versiune găsită.', seeders: '{0} seederi',
                days: 'vechime {0} zile', left: 'mai sunt {0}', find: 'Caută titluri', noMatch: 'Niciun titlu nu corespunde căutării.', notices: 'Notificări', again: 'Încearcă din nou',
                againHint: 'Șterge și blochează această descărcare, apoi caută altă versiune', hintSearch: 'Caută din nou în indexatoare', hintMonitor: 'Pornește monitorizarea, apoi caută',
                hintAdd: 'Adaugă titlul în {0} și îl caută', added: 'Adăugat cu profilul {0}. Căutarea a pornit.', grabbed: 'Trimis la descărcare', downloadFailed: 'Descărcare eșuată',
                downloadIgnored: 'Descărcare ignorată', imported: 'Adăugat în bibliotecă', fileDeleted: 'Fișier șters', fileRenamed: 'Fișier redenumit'
            },
            lists: {
                title: 'Editează topurile', add: 'Listă nouă', json: 'Editează ca JSON', reset: 'Listele standard', resetSure: 'Înlocuiești toate listele?', up: 'Mută în sus', drag: 'Trage pentru a muta',
                down: 'Mută în jos', none: 'Nu există liste. Rândul Topuri rămâne ascuns până adaugi una.', saved: 'Salvat.', saving: 'Se salvează…',
                broken: 'Fișierul JSON de pe server are o greșeală, așa că se afișează listele standard. Salvarea de aici înlocuiește fișierul; se păstrează o copie. Greșeala: {0}',
                nameNeeded: 'Dă-i mai întâi un nume listei.', auto: 'Automat', chosen: 'Titluri alese', discard: 'Renunți la modificări?', numbered: 'Numerotează titlurile 1, 2, 3…',
                autoHint: 'Se completează singură după aceste reguli și rămâne la zi.', chosenHint: 'Conține exact titlurile pe care le adaugi.', media: 'Arată', order: 'Ordine',
                best: 'Cele mai bine notate', popular: 'Cele mai populare', newest: 'Cele mai noi', from: 'Din anul', to: 'Până în anul', any: 'Oricare', minVotes: 'Cel puțin … voturi',
                maxVotes: 'Cel mult … voturi', minRating: 'Notă de la', maxRuntime: 'Cel mult, în minute', votesHint: 'Mai multe voturi înseamnă titluri mai cunoscute.',
                preview: 'Previzualizare', nothing: 'Niciun titlu nu corespunde regulilor.', outdated: 'Necesită Jellyfin Enhanced 12.20 sau mai nou.', find: 'Caută un film sau un serial',
                added: 'Adăugat', noFound: 'Nu s-a găsit nimic.', paste: 'Lipește o listă',
                pasteHint: 'Câte un titlu pe rând, ideal cu anul: Heat (1995). Merge și o listă dintr-un chat AI sau JSON.', pasteAdd: 'Adaugă-le', looking: 'Se caută {0}…',
                addedCount: 'Adăugate: {0}.', notFound: 'Negăsite, au rămas în casetă: {0}. Verifică numele și anul.', titles: 'Titluri ({0})',
                noTitles: 'Încă nu sunt titluri. Caută mai sus sau lipește o listă.', titleKind: '{0} titluri', upTo: 'până în {0}', since: 'din {0}', votes: 'peste {0} voturi',
                jsonHint: 'Acesta este fișierul {0}. Modificările de aici sunt verificate întâi. Titlurile au nevoie doar de nume și an; restul se caută la salvare.',
                badJson: 'Nu este JSON valid: {0}', missing: 'Negăsite și omise: {0}.',
                newChat: 'Conversație nouă', useList: 'Folosește lista', thinking: 'Se gândește… Poate dura până la un minut.', chatLabel: 'Mesajul tău',
                askSearch: 'Întreabă AI: „{0}”', findTitle: 'Găsește cu AI', findExample: 'De exemplu: era mai vechi și alb-negru',
                findHint: 'Descrie ce îți amintești sau ce ai chef să vezi. Mesajele tale sunt trimise la {0}.',
                chatExample: 'De exemplu: 20 de filme cu jafuri, cele mai bune primele, nimic dinainte de 1990',
                chatHint: 'Descrie lista dorită, apoi continuă conversația pentru a o schimba. Mesajele tale sunt trimise la {0}.',
                chatSave: '„Folosește lista” o deschide în editor; nimic nu se salvează până nu salvezi acolo.', showTitles: 'Arată titlurile'
            },
            settings: {
                intro: 'Rândurile de pe pagina principală folosesc conexiunea Seerr din Jellyfin Enhanced. Radarr și Sonarr sunt necesare pentru pagina Solicitări.',
                keys: 'Lasă goale adresa și cheia API pentru a le folosi pe cele salvate deja în Jellyfin Enhanced. Pentru altele, completează ambele câmpuri; cheile API se găsesc în fiecare aplicație la Settings > General.',
                local: 'Folosește adresa serverului tău, de exemplu http://192.168.1.10:7878. „localhost” de obicei nu funcționează din interiorul unui container.', address: 'Adresa {0}',
                apiKey: 'Cheia API {0}', publicUrl: 'Adresa pentru butonul „Deschide în {0}”, doar dacă browserul tău are nevoie de alta', homePage: 'Pagina principală',
                genreRows: 'Rânduri cu genuri', becauseRows: 'Rânduri „Pentru că ai vizionat”', perRow: 'Titluri pe rând', hideGenres: 'Genuri de ascuns, separate prin virgulă',
                saveTest: 'Salvează și testează conexiunile', testing: 'Se testează conexiunile…', notSetUp: '{0}: neconfigurat aici sau în Jellyfin Enhanced',
                connected: '{0}: conectat la {1} (versiunea {2})', fromEnhanced: 'setările vin din Jellyfin Enhanced', manyServers: 'are {0} servere, se folosește primul',
                noConnection: 'nu s-a putut conecta', notSaved: 'Setările nu au putut fi salvate.', aiTitle: 'Chat AI', aiKey: 'Cheia API {0}', aiService: 'Cine răspunde', aiGroq: 'Groq (are un plan gratuit)', aiClaude: 'Claude (fiecare răspuns se plătește)',
                aiIntro: 'Opțional. Cu o cheie, orice utilizator poate crea liste de titluri dintr-o descriere; doar administratorii le pot salva ca topuri. Cheia pentru Groq se obține de la console.groq.com, iar pentru Claude de la platform.claude.com. Toți utilizatorii împart limitele și costurile acelui cont.',
                aiReady: '{0}: conectat', aiOff: '{0}: fără cheie API, deci chatul AI este oprit'
            },
            errors: {
                needsBoth: '{0} are nevoie și de adresă, și de cheia API în setările Home Rows.', badAddress: 'Adresa {0} nu este validă. Ar trebui să arate ca http://192.168.1.10:7878',
                refusedKey: '{0} a refuzat cheia API.', itemGone: '{0} nu a găsit elementul. Poate a fost șters.',
                redirected: '{0} a redirecționat cererea. Verifică adresa, inclusiv „URL base”.', answered: '{0} a răspuns cu o eroare ({1}). {2}', tooSlow: '{0} a răspuns prea greu.',
                noConnection: 'Conectarea la {0} nu a reușit. Verifică dacă rulează și dacă adresa este corectă.',
                badAnswer: '{0} nu a trimis un răspuns valid. Verifică adresa, inclusiv „URL base”.', chooseSeason: 'Alege mai întâi un sezon.',
                noTvdb: 'Seerr nu are numărul TVDB al serialului, așa că trebuie adăugat direct în Sonarr.', noTitle: '{0} nu a găsit acest titlu.',
                noProfile: '{0} nu are un profil de calitate sau un folder rădăcină cu care să adauge titlul.',
                hasFile: '{0} a descărcat deja titlul, așa că a rămas neschimbat. Poate fi șters din {0}.',
                changed: 'Listele au fost modificate între timp în altă parte. Deschide din nou pagina pentru a le vedea.', cannotRead: 'Jellyfin nu a putut citi fișierul cu liste.',
                cannotWrite: 'Jellyfin nu a putut scrie fișierul cu liste. Verifică permisiunile folderului de configurări.', badJson: 'JSON nevalid pe linia {0}.',
                notArray: 'Trebuie să fie un șir JSON de liste.', tooManyLists: 'Pot fi cel mult {0} liste.', noName: 'Lista {0} nu are nume.',
                tooManyTitles: '„{0}” are mai mult de {1} titluri.', needsContent: '„{0}” are nevoie fie de „titles”, fie de „rule”.',
                noAiKey: 'Chatul AI nu este configurat. Un administrator poate adăuga o cheie API în Panou de control > Pluginuri > Home Rows.', aiRefused: 'AI-ul a refuzat cererea. Încearcă să o formulezi altfel.',
                aiNoAnswer: 'AI-ul nu a dat un răspuns utilizabil. Încearcă din nou sau cere o listă mai scurtă.', aiTooLong: 'Conversația a devenit prea lungă. Începe una nouă.',
                aiBusy: 'AI-ul este prea solicitat sau s-a atins limita contului. Încearcă din nou peste un minut.', aiNoConnection: 'Jellyfin nu s-a putut conecta la AI. Verifică conexiunea la internet a serverului.'
            }
        }
    };

    // TMDB's genres: number -> name in each language.
    const GENRES = {
        en: { 12: 'Adventure', 14: 'Fantasy', 16: 'Animation', 18: 'Drama', 27: 'Horror', 28: 'Action', 35: 'Comedy', 36: 'History', 37: 'Western', 53: 'Thriller', 80: 'Crime', 99: 'Documentary', 878: 'Science Fiction', 9648: 'Mystery', 10402: 'Music', 10749: 'Romance', 10751: 'Family', 10752: 'War', 10759: 'Action & Adventure', 10762: 'Kids', 10763: 'News', 10764: 'Reality-TV', 10765: 'Sci-Fi & Fantasy', 10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics', 10770: 'TV Movie' },
        ro: { 12: 'Aventuri', 14: 'Fantastic', 16: 'Animație', 18: 'Dramă', 27: 'Groază', 28: 'Acțiune', 35: 'Comedie', 36: 'Istoric', 37: 'Western', 53: 'Thriller', 80: 'Crimă', 99: 'Documentar', 878: 'SF', 9648: 'Mister', 10402: 'Muzică', 10749: 'Romantic', 10751: 'Familie', 10752: 'Război', 10759: 'Acțiune și aventuri', 10762: 'Copii', 10763: 'Știri', 10764: 'Reality-TV', 10765: 'SF și fantastic', 10766: 'Telenovelă', 10767: 'Talk-show', 10768: 'Război și politică', 10770: 'Film TV' }
    };

    // Jellyfin's translator is not public, so it is looked up among its modules by what it can do.
    let translator = null, searched = false;
    function jellyfin() {
        if (!translator && !searched && window.webpackChunk) {
            searched = true;
            try {
                window.webpackChunk.push([['home-rows'], {}, load => {
                    for (const id in load.m) {
                        const code = String(load.m[id]);
                        if (!code.includes('translateHtml:') || !code.includes('getCurrentLocale:')) continue;
                        translator = Object.values(load(id)).find(x => x && typeof x.translate === 'function' && x.getCurrentLocale) || null;
                        if (translator) return;
                    }
                }]);
            } catch (e) { console.warn('[Home Rows] Jellyfin translations', e); }
            if (!translator) console.warn('[Home Rows] Jellyfin translations were not found');
        }
        return translator;
    }

    // Jellyfin writes the language it uses on the page: the user's own setting, or else the browser's.
    const locale = () => document.documentElement.lang || navigator.language || 'en';
    const ours = all => all[locale().slice(0, 2).toLowerCase()] || all.en;
    const fill = (text, args) => text.replace(/\{(\d)\}/g, (all, n) => args[n] === undefined ? all : args[n]);

    // The word from Jellyfin; if that ever fails, a readable English one made from its name.
    function word(key) {
        const name = JELLYFIN[key], found = jellyfin() && translator.translate(name);
        if (found && found !== name) return found;
        return key === 'because' ? 'Because you watched {0}' : name.replace(/^(Button|Label|Option|TypeOption)/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
    }
    function find(section, key) {
        for (const all of [ours(TEXT), TEXT.en]) for (const s of [section, 'common']) if (all[s] && Object.hasOwn(all[s], key)) return all[s][key];
        return Object.hasOwn(JELLYFIN, key) ? word(key) : null;
    }

    // Texts of one page; an unknown name is shown as it is.
    const texts = section => (key, ...args) => fill(find(section, key) || String(key), args);

    // What the server answered: { key, args } for the plugin's own errors, plain text from other apps.
    const message = e => !e ? '' : typeof e === 'string' ? e : e.key ? texts('errors')(e.key, ...(e.args || [])).trim() : '';

    // Shown once Jellyfin has loaded its words for the current language.
    let readyFor = '', loading = '';
    function ready(then) {
        const now = locale();
        if (readyFor === now || !jellyfin() || !translator.loadStrings || !translator.defaultModule) return true;
        if (loading !== now) {
            loading = now;
            const done = () => { readyFor = now; loading = ''; then(); };
            Promise.resolve(translator.loadStrings(translator.defaultModule())).then(done, done);
        }
        return false;
    }

    const dates = () => (jellyfin() && translator.getCurrentDateTimeLocale && translator.getCurrentDateTimeLocale()) || locale();
    const number = (n, digits) => new Intl.NumberFormat(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

    // A genre's number from its name in any language above, as the library may have stored it.
    const plain = name => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const numbers = { 'sci-fi': 878 };
    for (const names of Object.values(GENRES)) for (const id in names) numbers[plain(names[id])] = Number(id);

    window.HomeRows = {
        texts, message, ready, locale, dates, number,
        genreName: (id, language) => (language ? GENRES[language] : ours(GENRES))[id] || GENRES.en[id] || '',
        genreId: name => numbers[plain(name)]
    };
})();
