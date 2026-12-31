/** The badge: an original pixel shield and ball. g gold, n navy, w white, k black. */
const ART = [
  'gggggggggggggggg', 'gnnnnnnnnnnnnnng', 'gnnnnwwwwwwnnnng', 'gnnnwwwkkwwwnnng', 'gnnwwwkkkkwwwnng', 'gnnwwwkkkkwwwnng', 'gnnwkwwkkwwkwnng', 'gnnkkwwwwwwkknng',
  'gnnwkwwwwwwkwnng', 'gnnwwwkwwkwwwnng', 'gnnnwwkwwkwwnnng', 'ggnnnwwwwwwnnngg', '.ggnnnnnnnnnngg.', '..ggnnnnnnnngg..', '...gggnnnnggg...', '.....gggggg.....',
];
const COLORS: Record<string, string> = { g: '#ffd23f', n: '#1f2f86', w: '#ffffff', k: '#15151c' };
const NS = 'http://www.w3.org/2000/svg';

export function logo(size: number): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', String(size)); svg.setAttribute('height', String(size));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  ART.forEach((row, y) => {
    // One rectangle per run of the same color.
    for (let x = 0; x < row.length;) {
      let end = x + 1;
      while (row[end] === row[x]) end++;
      const fill = COLORS[row[x]!];
      if (fill) {
        const r = document.createElementNS(NS, 'rect');
        for (const [k, v] of Object.entries({ x, y, width: end - x, height: 1, fill })) r.setAttribute(k, String(v));
        svg.append(r);
      }
      x = end;
    }
  });
  return svg;
}
