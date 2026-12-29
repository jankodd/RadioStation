// Aktuelle Themen für die moderierte Sendung: Feeds lesen (mit Datum und richtigem Zeichensatz), Themen auf die
// Ansagen verteilen. Rein funktional, ohne Netz.

import { createHash } from 'node:crypto';

export interface Topic {
  /** stabile Kennung, damit ein Thema nicht in zwei Sendungen kommt; eigene Themen haben keine */
  key: string;
  title: string;
  text: string;
  source: string;
  link: string;
  /** Veröffentlichung (0 = unbekannt) */
  at: number;
}

/** Feed-Bytes in Text wandeln: Zeichensatz aus dem HTTP-Kopf oder der XML-Zeile (viele Feeds sind ISO-8859-1). */
export function decodeFeed(data: Uint8Array, contentType = ''): string {
  const head = new TextDecoder('latin1').decode(data.subarray(0, 200));
  const cs = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? /encoding=["']([\w-]+)["']/i.exec(head)?.[1] ?? 'utf-8';
  try { return new TextDecoder(cs).decode(data); } catch { return new TextDecoder().decode(data); }
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', ndash: '–', mdash: '—', bdquo: '„', ldquo: '“', rdquo: '”', hellip: '…' };
const entities = (s: string) => s.replace(/&(?:#(\d{1,6})|#x([0-9a-f]{1,5})|(\w+));/gi, (all, dec, hex, name) => {
  const n = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0;
  return n ? (n <= 0x10ffff ? String.fromCodePoint(n) : ' ') : NAMED[name as string] ?? all;
});
const clean = (s: string) => entities(entities(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]+>/g, ' ')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const field = (item: string, name: string) => clean(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(item)?.[1] ?? '');

/** RSS-/Atom-Einträge, höchstens maxAgeMs alt (ohne Datum gilt ein Eintrag als aktuell). */
export function parseTopics(xml: string, source: string, now: number, maxAgeMs = 3 * 86400_000): Topic[] {
  const out: Topic[] = [];
  for (const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const it = m[2]!;
    const title = field(it, 'title').slice(0, 200);
    if (!title) continue;
    const at = Date.parse(field(it, 'pubDate') || field(it, 'published') || field(it, 'updated') || field(it, 'dc:date')) || 0;
    if (at && now - at > maxAgeMs) continue;
    const link = field(it, 'link') || (/<link\b[^>]*href=["']([^"']+)/i.exec(it)?.[1] ?? '');
    out.push({ key: createHash('sha1').update(link || title).digest('hex').slice(0, 16), title, text: (field(it, 'description') || field(it, 'summary')).slice(0, 500), source, link: /^https?:\/\//i.test(link) ? link.slice(0, 500) : '', at });
    if (out.length >= 30) break;
  }
  return out;
}

/** Eigene Themen: eine Zeile je Thema. */
export function ownTopics(notes: string): Topic[] {
  return notes.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l) => ({ key: '', title: l.slice(0, 80), text: l.slice(0, 500), source: '', link: '', at: 0 }));
}

/** Welche der `slots` Ansagen bekommt ein Thema? Gleichmäßig verteilt: Position der Ansage → Nummer des Themas. */
export function spreadTopics(slots: number, topics: number): Map<number, number> {
  const k = Math.min(slots, topics);
  const out = new Map<number, number>();
  for (let j = 0; j < k; j++) out.set(Math.floor(((j + 0.5) * slots) / k), j);
  return out;
}

/** Thema nach Vorlage (ohne Text-KI): eigene Themen wörtlich, Meldungen nur mit Überschrift und Quelle. */
export function plainTopic(t: Topic): string {
  const dot = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
  return t.source ? `Ein aktuelles Thema bei ${t.source}: ${dot(t.title)}` : dot(t.text);
}
