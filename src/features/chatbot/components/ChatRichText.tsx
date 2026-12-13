import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Route } from 'lucide-react';
import { nodeById, type Destination } from '../../../mocks/destinos';
import { ChatDestinoCard } from './ChatDestinoCard';

/**
 * Safe renderer for assistant text (no raw HTML). Understands a small
 * markdown subset: `#` headings, `-`/`1.` lists, `> ` highlights,
 * **bold** and [links](/internal). Only internal paths become links,
 * as before. Destinations the answer links to get a card with their
 * real photo/category; a link to /rutas gets a route call-out.
 */

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/;
const TOKENS = /(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g;

function inline(text: string, onNavigate: () => void): ReactNode[] {
  return text.split(TOKENS).map((part, i) => {
    if (!part) return null;
    const link = part.match(LINK);
    if (link) {
      const [, label, href] = link;
      return href!.startsWith('/') ? (
        <Link key={i} to={href!} onClick={onNavigate}>
          {label}
        </Link>
      ) : (
        <Fragment key={i}>{label}</Fragment>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type Block =
  | { kind: 'p'; lines: string[] }
  | { kind: 'h'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] };

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const last = blocks[blocks.length - 1];
    if (!line) {
      blocks.push({ kind: 'p', lines: [] }); // paragraph break marker (empty blocks dropped below)
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^#{1,4}\s+(.*)$/))) blocks.push({ kind: 'h', text: m[1]! });
    else if ((m = line.match(/^>\s?(.*)$/))) blocks.push({ kind: 'quote', text: m[1]! });
    else if ((m = line.match(/^[-*•]\s+(.*)$/))) {
      if (last?.kind === 'ul') last.items.push(m[1]!);
      else blocks.push({ kind: 'ul', items: [m[1]!] });
    } else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
      if (last?.kind === 'ol') last.items.push(m[1]!);
      else blocks.push({ kind: 'ol', items: [m[1]!] });
    } else if (last?.kind === 'p' && last.lines.length) last.lines.push(line);
    else blocks.push({ kind: 'p', lines: [line] });
  }
  return blocks.filter((b) => b.kind !== 'p' || b.lines.length > 0);
}

/** Destinations linked as /destinos/<id> that exist in the static data (max 3). */
function linkedDestinos(text: string): Destination[] {
  const ids = [...text.matchAll(/\]\(\/destinos\/([a-z0-9-]+)\)/g)].map((m) => m[1]!);
  return [...new Set(ids)]
    .map((id) => nodeById(id))
    .filter((d): d is Destination => Boolean(d))
    .slice(0, 3);
}

export function ChatRichText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const blocks = parse(text);
  const cards = linkedDestinos(text);
  const mentionsRoutes = /\]\(\/rutas(?:[?#][^)]*)?\)/.test(text);

  return (
    <>
      <div className="qcb-rich">
        {blocks.map((b, i) => {
          switch (b.kind) {
            case 'h':
              return <h4 key={i}>{inline(b.text, onNavigate)}</h4>;
            case 'quote':
              return <p key={i} className="qcb-rich__note">{inline(b.text, onNavigate)}</p>;
            case 'ul':
            case 'ol': {
              const List = b.kind;
              return (
                <List key={i}>
                  {b.items.map((it, j) => (
                    <li key={j}>{inline(it, onNavigate)}</li>
                  ))}
                </List>
              );
            }
            default:
              return (
                <p key={i}>
                  {b.lines.map((l, j) => (
                    <Fragment key={j}>
                      {j > 0 && <br />}
                      {inline(l, onNavigate)}
                    </Fragment>
                  ))}
                </p>
              );
          }
        })}
      </div>
      {cards.length > 0 && (
        <div className="qcb-attach">
          {cards.map((d) => (
            <ChatDestinoCard key={d.id} node={d} onNavigate={onNavigate} />
          ))}
        </div>
      )}
      {mentionsRoutes && (
        <Link className="qcb-route" to="/rutas" onClick={onNavigate}>
          <Route size={16} aria-hidden="true" />
          <span>
            <strong>Rutas y conexiones</strong>
            <span>Consulta las conexiones de referencia entre destinos</span>
          </span>
        </Link>
      )}
    </>
  );
}
