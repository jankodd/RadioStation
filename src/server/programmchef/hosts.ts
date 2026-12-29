// Moderatoren der moderierten Sendung: wer spricht welche Ansage (im Wechsel oder zu zweit), Gesprächstexte lesen und
// Gespräche ohne KI. Rein funktional.

export interface Host {
  id: string;
  name: string;
  /** Art und Stil, z. B. „trocken-humorvoll, liebt Schlager“ */
  persona: string;
  /** leer = Stimme aus dem KI-Studio */
  voice: { providerId: string; voice: string; model?: string; speed?: number };
}

/** rotate = abwechselnd allein · duo = Begrüßung, Themen und Verabschiedung zu zweit · duo_all = alles zu zweit */
export type HostMode = 'rotate' | 'duo' | 'duo_all';

export interface Line { host: Host; text: string }

/** Moderator(en) der n-ten Ansage; leer = Persona und Stimme aus dem KI-Studio. */
export function castTalk(hosts: Host[], mode: HostMode, n: number, special: boolean): Host[] {
  if (!hosts.length) return [];
  const a = hosts[n % hosts.length]!;
  return hosts.length > 1 && (mode === 'duo_all' || (mode === 'duo' && special)) ? [a, hosts[(n + 1) % hosts.length]!] : [a];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Gespräch lesen: „Name: Text“, auch ohne Zeilenumbrüche. lead = Text vor dem ersten Namen. */
export function parseDialog(text: string, hosts: Host[]): { lead: string; lines: Line[] } {
  const byName = new Map(hosts.map((x) => [x.name.toLowerCase(), x]));
  const names = [...hosts].sort((a, b) => b.name.length - a.name.length).map((x) => esc(x.name)).join('|');
  const marks = [...text.matchAll(new RegExp(`(?<=^|\\s|\\*)(${names})\\s*\\**\\s*:\\s*\\**`, 'giu'))];
  const lines: Line[] = [];
  marks.forEach((m, i) => {
    const t = text.slice(m.index + m[0].length, marks[i + 1]?.index ?? text.length).replace(/[*\s]+/g, ' ').trim();
    const host = byName.get(m[1]!.toLowerCase())!;
    const last = lines.at(-1);
    if (!t) return;
    if (last?.host === host) last.text += ` ${t}`;
    else lines.push({ host, text: t });
  });
  return { lead: text.slice(0, marks[0]?.index ?? text.length).replace(/[*\s]+/g, ' ').trim(), lines };
}

export const formatDialog = (lines: Line[]): string => lines.map((l) => `${l.host.name}: ${l.text}`).join('\n');

/** Gespräch nach Vorlage: die eine Stimme eröffnet (oder bringt das Thema), die andere kündigt den Titel an. */
export function plainDialog(pair: Host[], role: 'intro' | 'break' | 'outro', talk: string, topic: string): Line[] {
  const [a, b] = pair as [Host, Host];
  const open = topic || (role === 'intro' ? `Hallo zusammen, hier sind ${a.name} und ${b.name}.` : role === 'outro' ? `So, ${b.name}, das war es schon wieder für heute.` : `Na ${b.name}, was hast du als Nächstes für uns?`);
  return [{ host: a, text: open }, { host: b, text: topic ? `Danke, ${a.name}. ${talk}` : talk }];
}
