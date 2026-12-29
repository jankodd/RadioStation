// KI-Programmchef Teil 5: Moderierte Sendung gegen einen Radioadmin- und KI-Nachbau – Titel aus dem Bestand, eigene
// Songs, Ansagen passend zum nächsten Titel, Freigabe, Übertragen in fester Reihenfolge, Sendeplan, Aufräumen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRundown, ensureNamed, mixOwn, namesSong, plainTalk, songsNeeded, type ShowSong, type TalkSlot } from '../src/server/programmchef/show.ts';
import { castTalk, formatDialog, parseDialog, plainDialog, type Host } from '../src/server/programmchef/hosts.ts';
import { decodeFeed, ownTopics, parseTopics, plainTopic, spreadTopics } from '../src/server/programmchef/topics.ts';

const s = (id: number, duration = 200): ShowSong => ({ id, artist: `Band ${id}`, title: `Lied ${id}`, duration });

test('Sendeablauf: Ansagen kündigen genau die folgenden Titel an, Musik reicht über das Ende hinaus', () => {
  const songs = Array.from({ length: songsNeeded(1) }, (_, i) => s(i + 1));
  const { slots, enough } = buildRundown(songs, 2, 1);
  assert.equal(enough, true);
  const talks = slots.filter((x): x is TalkSlot => x.type === 'talk');
  assert.equal(talks[0]!.role, 'intro');
  assert.equal(talks.at(-1)!.role, 'outro');
  assert.equal(talks.filter((t) => t.role === 'outro').length, 1);
  slots.forEach((x, i) => {
    if (x.type !== 'talk') return;
    const after = slots.slice(i + 1, i + 1 + x.next.length).map((y) => (y.type === 'song' ? y.song.id : 0));
    assert.deepEqual(x.next.map((n) => n.id), after, 'angekündigt = gespielt');
    const before = slots[i - 1];
    assert.equal(x.prev?.id, before?.type === 'song' ? before.song.id : undefined);
  });
  const secs = slots.reduce((a, x) => a + (x.type === 'song' ? x.song.duration : 0), 0);
  assert.ok(secs > 3900, 'läuft nicht vor dem Ende der Stunde leer');
  const i = slots.indexOf(talks.at(-1)!);
  assert.ok(slots.slice(0, i).reduce((a, x) => a + (x.type === 'song' ? x.song.duration : 18), 0) < 3600, 'Verabschiedung vor dem Ende');
  assert.equal(buildRundown(songs.slice(0, 5), 2, 1).enough, false);
});

test('Eigene Songs einstreuen, Vorlagentexte und Titelprüfung', () => {
  assert.deepEqual(mixOwn([s(1), s(2), s(3), s(4), s(1)], [s(90), s(91)], 3).map((x) => x.id), [1, 2, 90, 3, 4]);
  assert.deepEqual(mixOwn([s(1), s(2)], [s(90)], 0).map((x) => x.id), [1, 2]);
  const slot: TalkSlot = { type: 'talk', role: 'break', prev: s(1), next: [s(2), s(3)] };
  assert.match(plainTalk(slot, 'Radio X', 'Show'), /Lied 1.*Lied 2.*Lied 3/);
  assert.equal(namesSong('Jetzt Band 2 mit Lied 2!', s(2)), true);
  assert.equal(namesSong('Jetzt Band 2 mit Lied 22!', s(2)), false);
  assert.match(ensureNamed('Schön, dass du da bist!', slot), /da bist! Hier ist Band 2 mit „Lied 2“\.$/);
  assert.equal(ensureNamed('Hier kommt Lied 2.', slot), 'Hier kommt Lied 2.');
});

const DAY = new Date(2026, 10, 13, 12, 0);
const RSS = `<?xml version="1.0" encoding="ISO-8859-1"?><rss><channel><title>Kanal</title>
<item><title>K\u00f6ln feiert CSD &amp; Kultur</title><link>https://news.example/1</link><description><![CDATA[(Kultur) <b>Gro\u00dfe</b> Parade &uuml;ber den Rhein]]></description><pubDate>${DAY.toUTCString()}</pubDate></item>
<item><title>Uralt</title><link>https://news.example/2</link><pubDate>Tue, 01 Sep 2026 10:00:00 GMT</pubDate></item>
<item><title>Neuer Film</title><link>javascript:alert(1)</link></item></channel></rss>`;

test('Aktuelle Themen: Zeichensatz, Alter, Verteilung, Vorlage', () => {
  const t = parseTopics(decodeFeed(new Uint8Array(Buffer.from(RSS, 'latin1')), 'text/xml'), 'Testmagazin', DAY.getTime());
  assert.deepEqual(t.map((x) => [x.title, x.text, x.link]), [['K\u00f6ln feiert CSD & Kultur', '(Kultur) Gro\u00dfe Parade \u00fcber den Rhein', 'https://news.example/1'], ['Neuer Film', '', '']]);
  assert.deepEqual([...spreadTopics(6, 2)], [[1, 0], [4, 1]]);
  assert.equal(spreadTopics(2, 5).size, 2);
  assert.equal(plainTopic(t[0]!), 'Ein aktuelles Thema bei Testmagazin: K\u00f6ln feiert CSD & Kultur.');
  assert.equal(plainTopic(ownTopics('\nStammtisch am Samstag\n')[0]!), 'Stammtisch am Samstag.');
});

const mod = (name: string, voice = ''): Host => ({ id: name, name, persona: '', voice: { providerId: voice ? 'tts' : '', voice } });

test('Moderatoren: Wechsel, Duo und Gesprächstexte', () => {
  const [a, b, c] = [mod('Alex'), mod('Kim'), mod('Alexa')];
  assert.deepEqual([0, 1, 2].map((n) => castTalk([a, b], 'rotate', n, true).map((x) => x.name)), [['Alex'], ['Kim'], ['Alex']]);
  assert.equal(castTalk([a, b], 'duo', 1, false).length, 1);
  assert.deepEqual(castTalk([a, b], 'duo', 1, true).map((x) => x.name), ['Kim', 'Alex']);
  assert.equal(castTalk([a], 'duo_all', 0, true).length, 1, 'allein gibt es kein Gespräch');
  const d = parseDialog('Klar, hier der Dialog\n**Alex:** Hallo!\nAlexa: Na du? Kim: Und ich?\nkim: Auch da.', [a, b, c]);
  assert.equal(d.lead, 'Klar, hier der Dialog');
  assert.equal(formatDialog(d.lines), 'Alex: Hallo!\nAlexa: Na du?\nKim: Und ich? Auch da.');
  assert.match(formatDialog(plainDialog([a, b], 'break', 'Jetzt Lied 2.', 'Stammtisch.')), /^Alex: Stammtisch\.\nKim: Danke, Alex\. Jetzt Lied 2\.$/);
});

const TOKEN = 'abcd1234-efgh-5678-ijkl-9012mnop3456';
const ST = 7;
interface T { id: number; artist: { name: string }; title: string; type: string; duration: number; private?: boolean }
const tr = (id: number, artist: string, title: string, type = 'song'): T => ({ id, artist: { name: artist }, title, type, duration: 200 });
const pool: T[] = [...Array.from({ length: 80 }, (_, i) => tr(600 + i, `Gruppe ${i}`, `Popsong ${i}`)), tr(599, 'X', 'Fremdjingle', 'jingle')];
let own: T[] = [tr(303, 'NachBeben', 'Eigenes C'), tr(302, 'NachBeben', 'Eigenes B'), tr(301, 'ErBeben', 'Eigenes A'), tr(300, 'Sender', 'Jingle', 'jingle')];
const lists = new Map<number, { id: number; title: string; shuffled: boolean; tracks: number[] }>([[1, { id: 1, title: 'Basis', shuffled: true, tracks: [600] }], [2, { id: 2, title: 'Abend', shuffled: true, tracks: [601] }]]);
let schedule = { base_playlist_id: 1, entries: [{ playlist_id: 2, slot: 4 * 24 + 20, duration: 1 }] };
let nextOwn = 900;
let nextPl = 20;
let refuse = 0;
let reverse = false;
let textDown = false;
const log: string[] = [];
let wav: Buffer | null = null;
const spokenBy: string[] = [];
const prompts: string[] = [];

const mock = createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on('data', (d: Buffer) => chunks.push(d));
  req.on('end', () => {
    const raw = Buffer.concat(chunks);
    const send = (code: number, body?: unknown) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
    const u = new URL(req.url!, 'http://x');
    if (u.pathname === '/v1/chat/completions') {
      if (textDown) return send(500, {});
      const msg = String(JSON.parse(raw.toString()).messages.at(-1).content);
      if (/wählst aktuelle Themen/.test(raw.toString())) return send(200, { choices: [{ message: { content: '{"picks":["1"]}' } }] });
      prompts.push(msg);
      if (/Gespräch zwischen/.test(msg)) return send(200, { choices: [{ message: { content: 'Alex: Na Kim, alles gut?\nKim: Bestens, ich freue mich auf den Abend.' } }] });
      // jede zweite Antwort vergisst den Titel – der Server muss ihn ergänzen
      const t = / – (Popsong \d+|Eigenes [A-C])/.exec(/Direkt nach der Ansage.*/.exec(msg)?.[0] ?? '')?.[1];
      return send(200, { choices: [{ message: { content: prompts.length % 2 && t ? `Schön, dass ihr dabei seid, hier kommt ${t}.` : 'Schön, dass ihr dabei seid.' } }] });
    }
    if (u.pathname === '/v1/audio/speech') spokenBy.push(String(JSON.parse(raw.toString()).voice));
    if (u.pathname === '/v1/audio/speech' && wav) { res.writeHead(200, { 'Content-Type': 'audio/mpeg' }); return res.end(wav); }
    if (u.pathname === '/v1/audio/speech') { res.writeHead(200, { 'Content-Type': 'audio/mpeg' }); return res.end(Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x64]), Buffer.alloc(2048)])); }
    if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(401, {});
    const p = u.pathname.replace(`/stations/${ST}`, '');
    const body = raw.length && /json/.test(String(req.headers['content-type'])) ? JSON.parse(raw.toString()) : {};
    if (req.method !== 'GET') log.push(`${req.method} ${p}`);
    let m: RegExpExecArray | null;
    if (p === '/playlists' && req.method === 'GET') return send(200, [...lists.values()].map(({ tracks: _t, ...l }) => l));
    if (p === '/playlists') { const id = nextPl++; lists.set(id, { id, title: body.title, shuffled: !!body.shuffled, tracks: [] }); return send(201, { id }); }
    if ((m = /^\/playlists\/(\d+)\/tracks$/.exec(p))) { const l = lists.get(Number(m[1]))!.tracks; return send(200, { tracks: (reverse ? [...l].reverse() : l).map((id) => ({ id })) }); }
    if ((m = /^\/playlists\/(\d+)\/entries\/(\d+)$/.exec(p))) { const l = lists.get(Number(m[1]))!; l.tracks = l.tracks.filter((x) => x !== Number(m![2])); return send(200, {}); }
    if ((m = /^\/playlists\/(\d+)$/.exec(p))) {
      const l = lists.get(Number(m[1]))!;
      if (req.method === 'PATCH') { Object.assign(l, body); return send(200, l); }
      if (body.track_id === refuse || l.tracks.includes(body.track_id)) return send(422, {});
      l.tracks.push(body.track_id);
      return send(200, {});
    }
    if (p === '/schedule') { if (req.method === 'PATCH') schedule = body; return send(200, [schedule]); }
    if (p === '/tracks' && req.method === 'POST') { const id = nextOwn++; setTimeout(() => own.unshift(tr(id, '', 'upload', 'song')), 5); return send(201, { id: -1 }); }
    if (p === '/tracks' && u.searchParams.get('own') === 'true') return send(200, { tracks: own.filter((t) => !u.searchParams.get('artist') || t.artist.name === u.searchParams.get('artist')) });
    if (p === '/tracks') { const pg = Number(u.searchParams.get('page')); return send(200, { tracks: pool.slice((pg - 1) * 20, pg * 20), _paging: { total_pages: 5, next_page: pg < 5 ? pg + 1 : null } }); }
    if ((m = /^\/tracks\/(\d+)$/.exec(p))) {
      const id = Number(m[1]);
      if (req.method === 'PATCH') { const t = own.find((x) => x.id === id); if (t) t.type = body.type; return send(200, {}); }
      own = own.filter((x) => x.id !== id);
      return send(204);
    }
    if (p === '/tracks/stats/24h') return send(200, []);
    send(404, { p });
  });
});
await new Promise<void>((r) => mock.listen(0, '127.0.0.1', r));
const mockUrl = `http://127.0.0.1:${(mock.address() as { port: number }).port}`;
process.env.ANMACHA_CAST_RADIOADMIN_URL = mockUrl;
process.env.ANMACHA_CAST_LAUTFM_API_URL = mockUrl;
const { AnMaChaCastApp } = await import('../src/server/app.ts');

test('Moderierte Sendung: vorbereiten → freigeben → übertragen → aufräumen, mit Rückfällen', { timeout: 60_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'anmachacast-show-'));
  const app = new AnMaChaCastApp(dir, { stableMs: 0, ffmpeg: null });
  const admin = { id: 'admin', tokenId: 't', roles: ['admin'], stationIds: ['*'], scopes: ['*'] };
  const show = app.svc.show;
  const draft = () => (show.view('main') as { draft: import('../src/server/services/programmchef-show.ts').ShowDraft | null }).draft!;
  const fri = 4 * 24 + 20;
  let now = new Date(2026, 10, 13, 17, 0); // Freitag 17 Uhr
  show.now = () => now;
  try {
    app.secrets.set('lautfm:main', TOKEN);
    app.rt('main').data.lautfm = { stationId: ST, stationName: 'mein-radio', origin: 'http://studio.local' };
    app.svc.spots.pollMs = 10;
    app.svc.pflege.gapMs = 0;
    const cfg = { enabled: true, name: 'Freitagsshow', days: [5], from: 20, hours: 1, source: 'pool_genre', genres: ['Pop'], ownEvery: 4, every: 2, approval: true };
    await assert.rejects(show.save(admin, 'main', cfg), /Stimme/);
    app.ai.update({ providers: [
      { id: 'ki', name: 'KI', role: 'text', kind: 'openai_compat', baseUrl: `${mockUrl}/v1`, local: true },
      { id: 'tts', name: 'TTS', role: 'voice', kind: 'openai_compat', baseUrl: `${mockUrl}/v1`, local: true },
    ] });
    app.svc.ai.setAiConfig(admin, 'main', { text: { providerId: 'ki', model: 'm' }, voice: { providerId: 'tts', voice: 'v', model: 'tts' } });
    await assert.rejects(show.save(admin, 'main', cfg), /Fr 20 Uhr/);
    await assert.rejects(show.save(admin, 'main', { ...cfg, feeds: [{ name: 'x', url: 'http://127.0.0.1/feed' }] }), /öffentlich/);
    let feedCalls = 0;
    show.fetchFn = (async () => { feedCalls++; return new Response(Buffer.from(RSS, 'latin1'), { headers: { 'content-type': 'text/xml' } }); }) as typeof fetch;
    await show.save(admin, 'main', { ...cfg, replace: true, topics: 2, notes: 'Stammtisch am Samstag im Kulturhaus', feeds: [{ name: 'Testmagazin', url: 'https://news.example/rss' }] });
    assert.deepEqual(log, [], 'Speichern ändert bei laut.fm noch nichts');
    await show.tick('main');
    assert.equal(draft(), null, 'drei Stunden vorher noch nichts');

    // Vorbereiten: alles lokal
    now = new Date(2026, 10, 13, 18, 30);
    await show.tick('main');
    let d = draft();
    assert.equal(d.status, 'ready', d.error ?? '');
    assert.deepEqual(log, [], 'Vorbereiten lädt nichts hoch');
    const songs = d.items.filter((x) => x.song);
    assert.ok(!songs.some((x) => x.song!.id === 599 || x.song!.id === 300), 'keine Jingles als Musik');
    assert.deepEqual(songs.filter((x) => x.song!.own).map((x) => x.song!.id).sort(), [301, 302, 303], 'eigene Uploads ohne Interpretenangabe gefunden');
    assert.equal(songs[3]!.song!.own, true, 'jeder vierte Titel');
    d.items.forEach((x, i) => {
      if (x.type !== 'talk') return;
      assert.equal(d.items[i + 1]!.song!.id, x.next!.id);
      assert.ok(namesSong(x.text!, x.next!), `„${x.text}“ nennt ${x.next!.title}`);
    });
    assert.ok(prompts.some((x) => /Musik vom Macher dieses Senders/.test(x)));
    assert.ok(show.audioPath('main', d.items[0]!.id).endsWith('.mp3'));
    assert.throws(() => show.audioPath('main', '../../x'), /nicht/);
    const topical = d.items.filter((x) => x.topic);
    assert.equal(feedCalls, 1);
    assert.deepEqual(topical.map((x) => x.topic!.title), ['Stammtisch am Samstag im Kulturhaus', 'K\u00f6ln feiert CSD & Kultur']);
    assert.ok(topical.every((x) => x.role === 'break'));
    assert.match(topical[1]!.text ?? '', /Testmagazin/, 'Quelle wird genannt');
    const n = d.items.filter((x) => x.type === 'talk').length;
    await show.editTalk(admin, 'main', d.items[0]!.id, 'Moin, hier ist meine eigene Begrüßung.');
    await show.editTalk(admin, 'main', draft().items.find((x) => x.role === 'break')!.id, '');
    d = draft();
    assert.equal(d.items.filter((x) => x.type === 'talk').length, n - 1);
    show.approve(admin, 'main');

    // Übertragen; ein angekündigter Titel wird von laut.fm abgelehnt → seine Ansage fällt weg
    const at = d.items.findIndex((x) => x.role === 'break');
    refuse = d.items[at + 1]!.song!.id;
    now = new Date(2026, 10, 13, 19, 35);
    await show.tick('main');
    d = draft();
    assert.equal(d.status, 'published', d.error ?? '');
    const pl = [...lists.values()].find((x) => x.title === 'Moderierte Sendung')!;
    assert.equal(pl.shuffled, false);
    assert.deepEqual(pl.tracks, d.items.filter((_, i) => i !== at && i !== at + 1).map((x) => x.song?.id ?? x.trackId), 'Reihenfolge wie geplant');
    assert.match(d.items[at]!.error ?? '', /fehlt bei laut\.fm/);
    refuse = 0;
    assert.equal(schedule.entries.find((e) => e.slot === fri)!.playlist_id, pl.id);
    assert.ok(own.filter((x) => x.id >= 900).every((x) => x.type === 'jingle'));

    // während der Sendung keine zusätzlichen Moderationen, danach aufräumen
    now = new Date(2026, 10, 13, 20, 30);
    assert.equal(show.onAir('main'), true);
    assert.equal(await show.cleanup('main'), 0);
    now = new Date(2026, 10, 13, 21, 15);
    await show.tick('main');
    assert.ok(!own.some((x) => x.id >= 900), 'Ansagen bei laut.fm gelöscht');
    assert.ok(pl.tracks.length && pl.tracks.every((id) => id < 900), 'Musik bleibt als Rückfall');

    // Woche darauf: Text-KI fällt aus → Vorlagen; keine Freigabe → nur Musik; Titel wechseln
    const first = new Set(songs.filter((x) => !x.song!.own).map((x) => x.song!.id));
    textDown = true;
    now = new Date(2026, 10, 20, 18, 30);
    await show.tick('main');
    d = draft();
    assert.equal(d.status, 'ready', d.error ?? '');
    assert.match(d.items[0]!.text ?? '', /willkommen bei Freitagsshow/);
    assert.ok(d.items.every((x) => !x.song || x.song.own || !first.has(x.song.id)), 'andere Titel als letzte Woche');
    // ohne Text-KI keine Meldungen aus Feeds, eigene Themen nach Vorlage
    assert.deepEqual(d.items.filter((x) => x.topic).map((x) => x.topic!.source), ['']);
    assert.match(d.items.find((x) => x.topic)!.text ?? '', /^Stammtisch am Samstag im Kulturhaus\. /);
    // laut.fm speichert anders → nicht als übertragen melden, später erneut versuchen
    reverse = true;
    now = new Date(2026, 10, 20, 19, 31);
    await show.tick('main');
    assert.equal(draft().status, 'ready');
    assert.match(draft().error ?? '', /anderer Reihenfolge/);
    reverse = false;
    await show.tick('main');
    assert.equal(draft().status, 'ready', 'erst nach Wartezeit erneut');
    now = new Date(2026, 10, 20, 19, 40);
    await show.tick('main');
    assert.equal(draft().status, 'published');
    assert.ok(pl.tracks.every((id) => id < 900), 'ohne Freigabe keine Ansagen');

    // Ausschalten: die frühere Playlist bekommt ihre Stunde zurück
    await show.save(admin, 'main', { enabled: false });
    assert.equal(schedule.entries.find((e) => e.slot === fri)!.playlist_id, 2);
  } finally {
    app.shutdown();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Gespräch zu zweit: eigene Stimmen, zusammengefügte Aufnahme, Text ändern', { timeout: 60_000 }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'anmachacast-duo-'));
  const app = new AnMaChaCastApp(dir, { stableMs: 0 });
  const admin = { id: 'admin', tokenId: 't', roles: ['admin'], stationIds: ['*'], scopes: ['*'] };
  const show = app.svc.show;
  show.now = () => new Date(2026, 10, 27, 17, 0);
  textDown = false;
  const ff = app.ffmpeg?.ffmpeg;
  if (ff) wav = spawnSync(ff, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=d=1', '-ar', '22050', '-ac', '1', '-f', 'mp3', 'pipe:1']).stdout;
  try {
    app.secrets.set('lautfm:main', TOKEN);
    app.rt('main').data.lautfm = { stationId: ST, stationName: 'mein-radio', origin: 'http://studio.local' };
    app.ai.update({ providers: [
      { id: 'ki', name: 'KI', role: 'text', kind: 'openai_compat', baseUrl: `${mockUrl}/v1`, local: true },
      { id: 'tts', name: 'TTS', role: 'voice', kind: 'openai_compat', baseUrl: `${mockUrl}/v1`, local: true },
      { id: 'pip', name: 'Piper', role: 'voice', kind: 'piper', binPath: '/x/piper', local: true },
    ] });
    app.svc.ai.setAiConfig(admin, 'main', { text: { providerId: 'ki', model: 'm' } });
    const cfg = { enabled: true, days: [5], from: 20, hours: 1, source: 'pool_genre', genres: ['Pop'], every: 3, hostMode: 'duo', adopt: true, replace: true };
    await assert.rejects(show.save(admin, 'main', { ...cfg, hosts: [mod('Alex', 'a'), mod('alex', 'b')] }), /doppelt/);
    await assert.rejects(show.save(admin, 'main', { ...cfg, hosts: [{ name: 'Alex', voice: { providerId: 'pip', voice: '/etc/passwd' } }] }), /nicht installiert/);
    await assert.rejects(show.save(admin, 'main', { ...cfg, hosts: [mod('Alex')] }), /Stimme/, 'ohne Stimme im KI-Studio braucht jeder eine eigene');
    await show.save(admin, 'main', { ...cfg, hosts: [mod('Alex', 'stimme-a'), mod('Kim', 'stimme-k')] });
    spokenBy.length = 0;
    await show.prepare('main');
    const items = () => (show.view('main') as { draft: import('../src/server/services/programmchef-show.ts').ShowDraft }).draft.items;
    const intro = items()[0]!;
    assert.equal(intro.error, undefined);
    assert.deepEqual(intro.hosts!.map((x) => x.name), ['Alex', 'Kim']);
    assert.match(intro.text ?? '', /^Alex: Na Kim, alles gut\?\nKim: Bestens.* Hier ist .*$/, 'Titel im letzten Satz ergänzt');
    assert.deepEqual(spokenBy.slice(0, 2), ['stimme-a', 'stimme-k']);
    assert.ok(items().filter((x) => x.role === 'break').every((x) => x.hosts!.length === 1), 'dazwischen allein');
    if (ff) {
      const probe = spawnSync(ff, ['-hide_banner', '-i', show.audioPath('main', intro.id), '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
      const [, sec] = /Duration: 00:00:(\d+\.\d+)/.exec(probe)!;
      assert.ok(Math.abs(Number(sec) - 2.25) < 0.25, `zwei Teile und Pause: ${sec} s`);
      assert.match(probe, /44100 Hz, stereo/);
    } else t.diagnostic('ohne ffmpeg: Zusammenfügen nicht geprüft');
    await show.editTalk(admin, 'main', intro.id, 'Kim: Moin!\nAlex: Los geht es.');
    assert.equal(items()[0]!.text, 'Kim: Moin!\nAlex: Los geht es.');
    assert.deepEqual(spokenBy.slice(-2), ['stimme-k', 'stimme-a']);
  } finally {
    wav = null;
    app.shutdown();
    rmSync(dir, { recursive: true, force: true });
  }
});

test.after(() => new Promise<void>((r) => mock.close(() => r())));
