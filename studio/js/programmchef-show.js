// @ts-check
// KI-Programmchef Teil 5 – Moderierte Sendung für laut.fm: Musik aus dem laut.fm-Bestand, eigene Songs dazwischen,
// Ansagen passend zum nächsten Titel. Server: src/server/services/programmchef-show.ts.

import { formDialog, h, run, status } from './ui.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const ROLE = /** @type {Record<string, string>} */ ({ intro: 'Begrüßung', break: 'Ansage', outro: 'Verabschiedung' });
const SOURCE = /** @type {[string, string][]} */ ([['ai', 'KI wählt nach Musikwunsch'], ['pool_genre', 'zufällig nach Genre'], ['artists', 'bestimmte Interpreten'], ['chart_de', 'Deutsche Charts']]);

/** @param {[string, string][]} opts @param {string} val */
const select = (opts, val) => /** @type {HTMLSelectElement} */ (h('select', {}, ...opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l))));
const input = (/** @type {Record<string, any>} */ a) => /** @type {HTMLInputElement} */ (h('input', a));
const list = (/** @type {string} */ s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const when = (/** @type {number} */ t) => new Date(t).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/**
 * @param {{ api: any, url: (p: string) => string }} ctx
 * @param {(title: string, ...body: any[]) => HTMLElement} card
 */
export async function showSection(ctx, card) {
  /** @type {any} */ let v = await ctx.api.get(ctx.url('/programmchef/show'));
  const c = v.config;
  const on = input({ type: 'checkbox', checked: !!c.enabled });
  const name = input({ value: c.name, placeholder: 'Name der Sendung', 'aria-label': 'Name der Sendung' });
  const days = DAYS.map((d, i) => /** @type {[number, HTMLInputElement, string]} */ ([i + 1, input({ type: 'checkbox', checked: c.days.includes(i + 1) }), d]));
  const from = select(Array.from({ length: 24 }, (_, i) => /** @type {[string, string]} */ ([String(i), `ab ${i} Uhr`])), String(c.from));
  const hours = select([1, 2, 3, 4].map((n) => /** @type {[string, string]} */ ([String(n), n === 1 ? '1 Stunde' : `${n} Stunden`])), String(c.hours));
  const source = select(SOURCE, c.source);
  const wish = input({ value: c.wish, placeholder: 'Musikwunsch, z. B. „melodischer Deutschrock, eher unbekannte Bands, keine Schlager“', 'aria-label': 'Musikwunsch' });
  const genres = input({ value: c.genres.join(', '), placeholder: 'Genres, z. B. Pop, Rock', 'aria-label': 'Genres' });
  const artists = input({ value: c.artists.join(', '), placeholder: 'Interpreten, mit Komma getrennt', 'aria-label': 'Interpreten' });
  const minY = input({ type: 'number', min: '1950', max: '2100', value: c.minYear ?? '', placeholder: 'Jahr von', 'aria-label': 'Jahr von', style: 'width:110px' });
  const maxY = input({ type: 'number', min: '1950', max: '2100', value: c.maxYear ?? '', placeholder: 'Jahr bis', 'aria-label': 'Jahr bis', style: 'width:110px' });
  const ownEvery = select([0, 1, 2, 3, 4, 5, 6, 8, 10].map((n) => /** @type {[string, string]} */ ([String(n), n === 0 ? 'keine eigenen Songs' : n === 1 ? 'zuerst nur eigene Songs' : `jeder ${n}. Titel ein eigener Song`])), String(c.ownEvery));
  const ownArtists = input({ value: c.ownArtists.join(', '), placeholder: 'nur diese Interpreten (leer = alle eigenen Uploads)', 'aria-label': 'Interpreten der eigenen Songs' });
  const every = select([1, 2, 3, 4, 5].map((n) => /** @type {[string, string]} */ ([String(n), n === 1 ? 'Ansage vor jedem Titel' : `Ansage alle ${n} Titel`])), String(c.every));
  const approval = input({ type: 'checkbox', checked: !!c.approval });

  const hostMode = select([['rotate', 'im Wechsel, jeder allein'], ['duo', 'Gespräch bei Begrüßung, Themen und Verabschiedung'], ['duo_all', 'immer zu zweit im Gespräch']], c.hostMode);
  hostMode.style.maxWidth = '100%';
  /** @type {any[]} */ const hosts = c.hosts.map((/** @type {any} */ x) => ({ ...x, voice: { ...x.voice } }));
  const hostBox = h('div', {});
  /** @type {Map<string, { id: string, name: string }[]>} */ const voiceLists = new Map(v.voices.map((/** @type {any} */ p) => [p.id, p.voices]));
  const loadVoices = async (/** @type {string} */ id) => {
    const p = v.voices.find((/** @type {any} */ x) => x.id === id);
    if (p?.kind !== 'elevenlabs' || voiceLists.get(id)?.length) return;
    voiceLists.set(id, await ctx.api.get(`/ai/providers/${encodeURIComponent(id)}/voices`).catch(() => []));
  };
  const renderHosts = () => {
    hostMode.hidden = hosts.length < 2;
    hostBox.replaceChildren(...hosts.map((x, i) => {
      const known = voiceLists.get(x.voice.providerId) ?? [];
      const prov = select([['', 'Stimme aus dem KI-Studio'], ...v.voices.map((/** @type {any} */ p) => /** @type {[string, string]} */ ([p.id, p.name]))], x.voice.providerId);
      prov.setAttribute('aria-label', 'Sprachanbieter');
      prov.addEventListener('change', () => run(async () => { x.voice = { providerId: prov.value, voice: '' }; await loadVoices(prov.value); renderHosts(); }));
      const voice = !x.voice.providerId ? null : known.length
        ? select([['', '– Stimme wählen –'], ...known.map((k) => /** @type {[string, string]} */ ([k.id, k.name])), ...(x.voice.voice && !known.some((k) => k.id === x.voice.voice) ? [/** @type {[string, string]} */ ([x.voice.voice, x.voice.voice])] : [])], x.voice.voice)
        : input({ value: x.voice.voice, placeholder: 'Name der Stimme beim Anbieter' });
      voice?.setAttribute('aria-label', 'Stimme');
      voice?.addEventListener('change', () => { x.voice.voice = voice.value; });
      const model = x.voice.providerId && v.voices.find((/** @type {any} */ p) => p.id === x.voice.providerId)?.kind !== 'piper'
        ? input({ value: x.voice.model ?? '', placeholder: 'Sprachmodell (optional)', 'aria-label': 'Sprachmodell', oninput: (/** @type {Event} */ e) => (x.voice.model = /** @type {HTMLInputElement} */ (e.target).value) }) : null;
      return h('div', { class: 'row-btns' },
        input({ value: x.name, placeholder: 'Name', 'aria-label': 'Name des Moderators', style: 'max-width:140px', oninput: (/** @type {Event} */ e) => (x.name = /** @type {HTMLInputElement} */ (e.target).value) }),
        input({ value: x.persona, placeholder: 'Art, z. B. „frech, herzlich, liebt Drag und 80er“', 'aria-label': 'Art und Stil', oninput: (/** @type {Event} */ e) => (x.persona = /** @type {HTMLInputElement} */ (e.target).value) }),
        prov, voice, model,
        h('button', { class: 'btn small ghost', 'aria-label': 'Moderator entfernen', onclick: () => { hosts.splice(i, 1); renderHosts(); } }, '✕'));
    }), h('div', { class: 'row-btns' },
      hosts.length < 6 ? h('button', { class: 'btn small', onclick: () => { hosts.push({ name: '', persona: '', voice: { providerId: '', voice: '' } }); renderHosts(); } }, '＋ Moderator') : null, hostMode),
      h('p', { class: 'muted small' }, hosts.length ? 'Gib jedem eine eigene Stimme, sonst klingen Gespräche wie Selbstgespräche.' : 'Ohne eigene Moderatoren gelten Persona und Stimme aus dem KI-Studio.'));
  };
  renderHosts();
  void Promise.all(hosts.map((x) => loadVoices(x.voice.providerId))).then(renderHosts);

  const topics = select([0, 1, 2, 3, 4, 6, 8].map((n) => /** @type {[string, string]} */ ([String(n), n === 0 ? 'keine aktuellen Themen' : n === 1 ? '1 Thema je Sendung' : `${n} Themen je Sendung`])), String(c.topics));
  const notes = /** @type {HTMLTextAreaElement} */ (h('textarea', { rows: 3, placeholder: 'Eigene Themen, eine Zeile je Thema, z. B. „Am Samstag ist Queerer Stammtisch im Kulturhaus, Beginn 19 Uhr“', 'aria-label': 'Eigene Themen' }, c.notes));
  const topicWish = input({ value: c.topicWish, placeholder: 'Worauf achten? z. B. „queere Kultur, CSD, gute Nachrichten“', 'aria-label': 'Vorgabe für die Themenauswahl' });
  /** @type {{ name: string, url: string }[]} */ const feeds = c.feeds.map((/** @type {any} */ f) => ({ ...f }));
  const feedBox = h('div', {});
  const renderFeeds = () => feedBox.replaceChildren(...feeds.map((f, i) => h('div', { class: 'row-btns' },
    input({ value: f.name, placeholder: 'Name, wie er angesagt wird', 'aria-label': 'Name der Quelle', oninput: (/** @type {Event} */ e) => (f.name = /** @type {HTMLInputElement} */ (e.target).value) }),
    input({ value: f.url, placeholder: 'https://… (RSS-Feed)', 'aria-label': 'Feed-Adresse', oninput: (/** @type {Event} */ e) => (f.url = /** @type {HTMLInputElement} */ (e.target).value) }),
    h('button', { class: 'btn small ghost', 'aria-label': 'Quelle entfernen', onclick: () => { feeds.splice(i, 1); renderFeeds(); } }, '✕'))),
    h('div', { class: 'row-btns' },
      h('button', { class: 'btn small', onclick: () => { feeds.push({ name: '', url: '' }); renderFeeds(); } }, '＋ Nachrichtenfeed'),
      feeds.some((f) => f.url.includes('queer.de')) ? null : h('button', { class: 'btn small', onclick: () => {
        if (!confirm('queer.de gibt den Feed nur als Ticker auf Webseiten frei. Für andere Verwendungen, also auch im Radio, ist eine Absprache nötig (info@queer.de).\n\nLiegt dir das Einverständnis vor?')) return;
        feeds.push({ name: 'queer.de', url: 'https://www.queer.de/rss/newsticker2.0.komplett.xml' }); renderFeeds();
      } }, '＋ queer.de')));
  renderFeeds();
  const topicRow = h('div', {}, notes, feedBox, topicWish, h('p', { class: 'muted small' }, 'Eigene Themen kommen zuerst, dann passende Meldungen der letzten drei Tage. Die Quelle wird genannt. Viele Medien erlauben die Verwendung ihrer Feeds im Radio nur nach Absprache. Prüfe die Ansagen vor der Freigabe: Die KI kann Meldungen falsch wiedergeben.'));

  const wishRow = h('div', {}, wish);
  const genreRow = h('div', {}, genres);
  const artistRow = h('div', {}, artists);
  const toggle = () => {
    wishRow.hidden = source.value !== 'ai';
    artistRow.hidden = source.value !== 'artists';
    genreRow.hidden = source.value === 'artists';
    genres.placeholder = source.value === 'pool_genre' ? 'Genres, z. B. Pop, Rock' : 'Genre zum Auffüllen, falls Titel fehlen, z. B. Pop';
    topicRow.hidden = topics.value === '0';
    ownArtists.hidden = ownEvery.value === '0';
  };
  source.addEventListener('change', toggle);
  ownEvery.addEventListener('change', toggle);
  topics.addEventListener('change', toggle);
  toggle();

  const box = h('div', {});
  /** @type {string} */ let objUrl = '';
  const play = (/** @type {any} */ it, /** @type {HTMLElement} */ holder) => run(async () => {
    const blob = await ctx.api.blob(ctx.url(`/programmchef/show/talks/${it.id}/audio`));
    if (objUrl) URL.revokeObjectURL(objUrl);
    objUrl = URL.createObjectURL(blob);
    const a = /** @type {HTMLAudioElement} */ (h('audio', { controls: true, style: 'width:100%' }));
    a.src = objUrl;
    holder.replaceChildren(a);
    await a.play().catch(() => undefined);
  });
  const edit = (/** @type {any} */ it) => run(async () => {
    const r = await formDialog(`${ROLE[it.role] ?? 'Ansage'} ändern`, [{ name: 'text', label: it.hosts?.length === 2 ? 'Gespräch, je Zeile „Name: Text“ (leer = weglassen)' : 'Text (leer = Ansage weglassen)', type: 'textarea', value: it.text ?? '' }], 'Neu sprechen', it.next ? { subtitle: `Danach läuft: ${it.next.artist} – ${it.next.title}` } : undefined);
    if (!r) return;
    status('Ansage wird neu gesprochen …');
    v = await ctx.api.put(ctx.url(`/programmchef/show/talks/${it.id}`), { text: r.text ?? '' });
    status('Ansage geändert');
    render();
  });
  const post = (/** @type {string} */ path, /** @type {string} */ msg) => run(async () => {
    v = await ctx.api.post(ctx.url(`/programmchef/show/${path}`));
    status(msg);
    render();
    void watch();
  });

  const render = () => {
    const d = v.draft;
    const ready = d?.status === 'ready' && !v.busy;
    const state = !d ? '' : d.status === 'preparing' ? `wird vorbereitet – ${d.step}` : d.status === 'publishing' ? `wird übertragen – ${d.step}` : d.status === 'published' ? 'bei laut.fm eingeplant ✔'
      : d.status === 'failed' ? 'Vorbereitung fehlgeschlagen' : d.approved || !v.config.approval ? 'vorbereitet und freigegeben' : 'vorbereitet – wartet auf deine Freigabe';
    box.replaceChildren(...[
      v.next ? h('p', {}, `Nächste Sendung: ${when(v.next.start)} Uhr · wird ab ${when(v.next.prepareAt)} vorbereitet und ab ${when(v.next.publishAt)} zu laut.fm übertragen.`) : null,
      d ? h('h3', {}, `Sendung ${when(d.start)}: ${state}`) : null,
      d?.error ? h('p', { class: 'err' }, d.error) : null,
      d?.note ? h('p', { class: 'muted small' }, d.note) : null,
      d && ready && v.config.approval && !d.approved ? h('p', { class: 'muted small' }, 'Ohne Freigabe läuft die Sendung nur mit Musik.') : null,
      v.config.enabled ? h('div', { class: 'row-btns' },
        ready && v.config.approval && !d.approved ? h('button', { class: 'btn primary', onclick: () => post('approve', 'Ansagen freigegeben') }, 'Ansagen freigeben') : null,
        ready ? h('button', { class: 'btn', onclick: () => { if (confirm('Sendung jetzt zu laut.fm übertragen? Die Playlist „Moderierte Sendung“ wird ersetzt und in den Sendeplan eingetragen.')) post('publish', 'Sendung wird übertragen …'); } }, 'Jetzt übertragen') : null,
        !v.busy ? h('button', { class: 'btn', onclick: () => { if (!d || confirm('Neu vorbereiten? Titel und Ansagen werden neu ausgesucht.')) post('prepare', 'Sendung wird vorbereitet …'); } }, d ? 'Neu vorbereiten' : 'Jetzt vorbereiten') : null) : null,
      d?.items.length ? h('ol', { class: 'pc-list' }, ...d.items.map((/** @type {any} */ it) => {
        if (it.type === 'song') return h('li', {}, `${it.song.artist} – ${it.song.title}`, it.song.own ? h('span', { class: 'tag' }, 'eigener Song') : null);
        const holder = h('div', {});
        return h('li', {}, h('strong', {}, `🎙 ${ROLE[it.role] ?? 'Ansage'}${it.hosts?.length ? ` · ${it.hosts.map((/** @type {any} */ x) => x.name).join(' & ')}` : ''}: `), it.hosts?.length === 2 ? h('div', { style: 'white-space:pre-line' }, it.text) : it.text, it.error ? h('span', { class: 'err' }, ` (${it.error})`) : null,
          it.topic ? h('div', { class: 'muted small' }, `Thema: ${it.topic.title} · `, it.topic.link ? h('a', { href: it.topic.link, target: '_blank', rel: 'noopener noreferrer' }, `Meldung bei ${it.topic.source} prüfen`) : it.topic.source || 'eigenes Thema') : null,
          h('div', { class: 'row-btns' }, it.audio ? h('button', { class: 'btn small', onclick: () => play(it, holder) }, 'Anhören') : null, ready ? h('button', { class: 'btn small', onclick: () => edit(it) }, 'Ändern') : null), holder);
      })) : null,
    ].filter((x) => x !== null));
  };
  let watching = false;
  const watch = async () => {
    if (watching) return;
    watching = true;
    try {
      while (v.busy) {
        await new Promise((r) => setTimeout(r, 2500));
        if (!box.isConnected) return;
        v = await ctx.api.get(ctx.url('/programmchef/show')).catch(() => v);
        render();
      }
    } finally { watching = false; }
  };
  render();
  if (v.busy) setTimeout(watch, 1000);

  const save = (/** @type {Record<string, boolean>} */ extra = {}) => run(async () => {
    const body = {
      enabled: on.checked, name: name.value, days: days.filter(([, b]) => b.checked).map(([d]) => d), from: Number(from.value), hours: Number(hours.value), source: source.value, wish: wish.value,
      genres: list(genres.value), artists: list(artists.value), minYear: minY.value ? Number(minY.value) : null, maxYear: maxY.value ? Number(maxY.value) : null,
      ownEvery: Number(ownEvery.value), ownArtists: list(ownArtists.value), every: Number(every.value), approval: approval.checked,
      topics: Number(topics.value), notes: notes.value, topicWish: topicWish.value, hosts, hostMode: hostMode.value, feeds: feeds.filter((f) => f.url.trim()), ...extra,
    };
    try {
      v = await ctx.api.put(ctx.url('/programmchef/show'), body);
    } catch (e) {
      const err = /** @type {any} */ (e);
      if (err.code === 'adopt_needed' && confirm(`${err.message}\n\nVorhandene Playlist verwenden?`)) return save({ ...extra, adopt: true });
      if (err.code === 'conflict' && confirm(`${err.message}\n\nDiese Stunden mit der Sendung belegen? Beim Ausschalten kommt die bisherige Playlist zurück.`)) return save({ ...extra, replace: true });
      throw e;
    }
    render();
    status(on.checked ? 'Moderierte Sendung gespeichert' : 'Gespeichert (Sendung aus)');
  });

  return card('Moderierte Sendung',
    h('p', { class: 'muted' }, 'Eine Sendung mit festem Ablauf: Titel aus dem laut.fm-Bestand, deine eigenen Songs dazwischen und Ansagen, die genau zum nächsten Titel passen. Die Playlist wird vor jeder Sendung neu gebaut, die Ansagen werden danach bei laut.fm gelöscht.'),
    !v.voice ? h('p', {}, '⚠ Noch keine Stimme eingerichtet – unter „KI-Studio & Anbieter“ einen Sprachanbieter wählen.') : null,
    !v.text ? h('p', { class: 'muted' }, 'Ohne Text-KI werden die Ansagen nach festen Vorlagen gesprochen.') : null,
    h('div', { class: 'row-btns' }, h('label', { class: 'chk' }, on, 'Sendung an'), name),
    h('div', { class: 'row-btns' }, ...days.map(([, b, l]) => h('label', { class: 'chk' }, b, l)), from, hours),
    h('h3', {}, 'Musik'), h('div', { class: 'row-btns' }, source, minY, maxY), wishRow, artistRow, genreRow,
    h('div', { class: 'row-btns' }, ownEvery, ownArtists),
    h('h3', {}, 'Ansagen'), h('div', { class: 'row-btns' }, every, h('label', { class: 'chk' }, approval, 'erst nach meiner Freigabe senden')),
    h('h3', {}, 'Moderatoren'), hostBox,
    h('h3', {}, 'Aktuelle Themen'), h('div', { class: 'row-btns' }, topics), topicRow,
    h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => save() }, 'Speichern')),
    box);
}
