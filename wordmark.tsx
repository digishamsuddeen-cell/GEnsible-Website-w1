import { SYMBOL, WORDMARK } from "@/lib/wordmark";
type P = { className?: string; title?: string };
const draw = (a: { width: number; height: number; d: string }, { className, title = "GENSIBLE" }: P) => (
  <svg viewBox={`0 0 ${a.width} ${a.height}`} className={className} role="img" aria-label={title} fill="currentColor"><path fillRule="evenodd" d={a.d} /></svg>
);
export const Wordmark = (p: P) => draw(WORDMARK, p);
export const Symbol = (p: P) => draw(SYMBOL, p);
