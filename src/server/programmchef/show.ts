// Moderierte Sendung für laut.fm (Teil 5 des KI-Programmchefs), reine Logik ohne Netz: Sendeablauf aus Titeln und
// Ansagen, Zumischen eigener Songs, Ansagetexte ohne KI und die Prüfung, ob eine Ansage den richtigen Titel nennt.

import { norm } from './match.ts';

export interface ShowSong { id: number; artist: string; title: string; duration: number; /** eigener Upload des Senders */ own?: boolean }

export type TalkRole = 'intro' | 'break' | 'outro';
export interface TalkSlot { type: 'talk'; role: TalkRole; prev: ShowSong | null; next: ShowSong[] }
export interface SongSlot { type: 'song'; song: ShowSong }

/** Ohne Längenangabe gerechnete Titellänge und geschätzte Länge einer Ansage (Sekunden) */
const SONG_S = 210;
const TALK_S = 18;
/** Reserve je Stunde für Werbung/Nachrichten von laut.fm und Musik nach der Verabschiedung (Sekunden) */
const RESERVE_S = 180;
const TAIL_S = 600;

const secs = (s: ShowSong) => (s.duration > 0 ? s.duration : SONG_S);

/** So viele Titel braucht eine Sendung ungefähr (mit Musik nach der Verabschiedung). */
export function songsNeeded(hours: number): number {
  return Math.ceil((hours * 3600 + TAIL_S) / 190) + 2;
}

/** Eigene Songs einstreuen: jeder n-te Titel (0 = keine). Doppelte fallen weg, übrige eigene Songs entfallen. */
export function mixOwn(pool: ShowSong[], own: ShowSong[], every: number): ShowSong[] {
  const seen = new Set<number>();
  const uniq = (l: ShowSong[]) => l.filter((s) => !seen.has(s.id) && seen.add(s.id));
  const mine = every > 0 ? uniq(own) : [];
  const rest = uniq(pool);
  const out: ShowSong[] = [];
  while (rest.length || (mine.length && every === 1)) {
    const s = every > 0 && mine.length && (out.length + 1) % every === 0 ? mine.shift() : rest.shift();
    if (!s) break;
    out.push(s);
  }
  return out;
}

/**
 * Sendeablauf: Begrüßung → Titel … Ansage nach je `every` Titeln … → Verabschiedung → Musik zum Ausklang. Die
 * Verabschiedung liegt etwas vor dem Ende (Werbung verschiebt den Ablauf), danach reicht die Musik über das Ende hinaus:
 * sonst begänne laut.fm die Playlist von vorn, und die Begrüßung liefe ein zweites Mal.
 */
export function buildRundown(songs: ShowSong[], every: number, hours: number, talkS = TALK_S): { slots: (TalkSlot | SongSlot)[]; enough: boolean } {
  const goodbye = hours * (3600 - RESERVE_S) - 120;
  const full = hours * 3600 + TAIL_S;
  let end = songs.length;
  for (let i = 0, t = talkS; i < songs.length; i++) {
    if (t >= goodbye) { end = i; break; }
    t += secs(songs[i]!) + (i && i % every === 0 ? talkS : 0);
  }
  const slots: (TalkSlot | SongSlot)[] = [];
  let t = 0;
  for (let i = 0; i < songs.length && t < full; i++) {
    const role: TalkRole | null = i === 0 ? 'intro' : i === end ? 'outro' : i < end && i % every === 0 ? 'break' : null;
    if (role) {
      // nur ankündigen, was bis zur nächsten Ansage wirklich läuft
      slots.push({ type: 'talk', role, prev: songs[i - 1] ?? null, next: songs.slice(i, role === 'outro' ? i + 1 : Math.min(i + every, end)) });
      t += talkS;
    }
    slots.push({ type: 'song', song: songs[i]! });
    t += secs(songs[i]!);
  }
  return { slots, enough: t >= full };
}

const spoken = (s: ShowSong) => (s.artist ? `${s.artist} mit „${s.title}“` : `„${s.title}“`);

/** Ansagetext nach Vorlage – ohne Text-KI oder wenn deren Antwort unbrauchbar ist. */
export function plainTalk(slot: TalkSlot, station: string, show: string, n = 0): string {
  const first = slot.next[0];
  const then = slot.next[1];
  const coming = first ? `${spoken(first)}${then ? `, und danach ${spoken(then)}` : ''}` : '';
  if (slot.role === 'intro') return `Hallo und willkommen bei ${show} auf ${station}! ${coming ? `Los geht es mit ${coming}.` : ''}`.trim();
  if (slot.role === 'outro') return `Das war ${show} auf ${station}. Danke fürs Zuhören! ${first ? `Zum Ausklang gibt es noch Musik: ${spoken(first)}.` : ''}`.trim();
  const start = [`Das war ${slot.prev ? spoken(slot.prev) : 'Musik'}. Weiter geht es mit`, `${station}, schön, dass du dabei bist. Jetzt kommt`, 'Und hier ist schon'][n % 3]!;
  return `${start} ${coming}.`;
}

/** Nennt der Text den nächsten Titel? (Schreibweise und Zusätze egal) */
export function namesSong(text: string, s: ShowSong): boolean {
  const t = ` ${norm(text)} `;
  const title = norm(s.title);
  return title ? t.includes(` ${title} `) : text.toLowerCase().includes(s.title.toLowerCase());
}

/** Fehlt der nächste Titel im Text der KI, wird er angehängt – die Ansage passt so immer zum Titel danach. */
export function ensureNamed(text: string, slot: TalkSlot): string {
  const s = slot.next[0];
  return !s || namesSong(text, s) ? text : `${text.replace(/\s+$/, '')} Hier ist ${spoken(s)}.`;
}
