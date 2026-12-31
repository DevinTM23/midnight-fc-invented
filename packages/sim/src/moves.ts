import type { Card } from './squad.ts';

/** Signature moves, based on what each player is known for. `wall` and `reader` work on their own when defending. */
export type MoveId = 'burst' | 'curler' | 'rocket' | 'elastico' | 'glide' | 'laser' | 'wall' | 'reader';
export interface Move { id: MoveId; name: string; what: string; how: string }
const TAP = 'Press M, or tap the gold button,';
export const MOVES: Record<MoveId, Move> = {
  burst: { id: 'burst', name: 'Knock and run', what: 'Pushes the ball past the defender and outruns them.', how: `${TAP} when there is open grass ahead.` },
  curler: { id: 'curler', name: 'Far-post curler', what: 'Bends a shot around the keeper into the far corner.', how: `${TAP} within 28 m of goal, from an angle.` },
  rocket: { id: 'rocket', name: 'Rocket', what: 'A thunderbolt that keepers struggle to hold.', how: `${TAP} within 38 m of goal.` },
  elastico: { id: 'elastico', name: 'Elastico', what: 'Flicks the ball one way then the other and leaves nearby defenders on the floor.', how: `${TAP} when a defender gets close.` },
  glide: { id: 'glide', name: 'Glued to the foot', what: 'Keeps the ball so close that nobody can tackle them for a moment.', how: `${TAP} when you are surrounded.` },
  laser: { id: 'laser', name: 'Laser pass', what: 'Threads a pass to the most advanced teammate who is onside. Defenders cannot cut it out.', how: `${TAP} when someone is running in behind.` },
  wall: { id: 'wall', name: 'Brick wall', what: 'Reaches shots that other keepers cannot.', how: 'Works by itself when your team defends.' },
  reader: { id: 'reader', name: 'Reads the game', what: 'Cuts out far more passes than other defenders.', how: 'Works by itself when your team defends.' },
};
const WHO: Record<MoveId, string> = {
  burst: 'Thibault Boisvert|Ewan Eastlake|Corentin Aubertin|Duarte Viana|Torsten Hellström|Jamal Othmani|Diogo Cordeiro|Thiago Escudero|Clemens Heidkamp|Edmund Kingsmere|Gilles Corbeau|Yannick Montclair|Bakary Kouyaté|Danilo Paiva|Édouard Boisvert|Babacar Akinola|Tadeo Alcorta|Joel Ravenhill|Quentin Prévost|Édouard Carpentier|Lewin Fairbrook|Freek Schouten|Kieran Fenwright',
  curler: 'Hassan Saadi|Eom Min-ho|Ricardo Peixoto|Stanley Shawcross|Lucien Desjardins|Armand Vasseur|Nahuel Olivares|Joaquín Orellana|Davor Filipek|Volker Kaltenbach|Owen Hawksley|Fabricio Manrique|Serkan Aksoy|Cédric Rochefort|Lorenz Steinbrück|Leonel Lozada|Masaru Ogawa|Hadi Darwish|Bastien Delorme',
  rocket: 'Halvor Sundby|Marcos Quintana|Danil Melnik|Alfie Birchall|Kwame Diatta|Miles Whitlock|Aleksei Antonov|Olivier Lafleur|Anders Hellström|Anders Solheim|Leonel Quintana|Quentin Blackmere|Dieter Birkholz|Kerem Doğan|Ebuka Uzoma|Thiago Peralta|Einar Askeland|Kristoffer Westlund|Corey Garside|Benicio Corrales|Clément Aubertin',
  elastico: 'Fábio Sampaio|Octavio Quintana|Florian Beaumont|Igor Paiva|Marcos Urrutia|Corey Netherby|Gaspard Marchand|Breno Magno|Jérôme Villeneuve|Henrique Meireles|Ricardo Caldeira|Mounir Idrissi|Tiago Valadares',
  glide: 'Ramiro Corrales|Vicente Varela|Anselm Steinbrück|Bastian Rautenberg|Reece Merrick|Hendrik Veenstra|Alfie Wainscott|Tobias Marlowe|Ned Whitlock|Damián Bermejo|Vicente Camargo|Valentín Cienfuegos|Gareth Langthorne|Alain Larivière|Agustín Arriaga|Maxi Urrutia|Reda Zahrani|Davor Sokol|Kwame Kouyaté|Joost Boersma',
  laser: 'Maxence Rochefort|Goran Urbanek|Damián Calderón|Igor Leal|Birger Ulvestad|Marcelo Bragança|Archie Wainscott|Valentín Zubiría|Lorenz Hartwig|Leonel Escudero|Owen Ravenhill|Ozan Korkut|Claudio Mancuso|Cauã Moura|Thiago Cantero|Adrián Zubiría|Leandro Bonfiglio|Carsten Falkenrath|Dieter Birkholz|Bastian Weidenfeld|Emilio Alcorta|Bae Seo-jun|Kerem Doğan|Albrecht Wolfram|Julio Valverdes',
  wall: 'Pascal Bonnefoy|Amedeo Tedeschi|Wesley Varela|Danilo Cardoso|Vojtech Pavlenko|Ramiro Cienfuegos|Álex Villalobos|Armand Lafleur|Adrian Pfeifer|Albrecht Niedermann|Amin Darwish|Arturo Rebolledo|Ricardo Pimentel|Anselm Brückner|Archie Carrow|Radek Cermak|Barnaby Blackmere|Hamish Kingsmere|Rodrigo Montenegro|Marcel Lavigne',
  reader: 'Hendrik Wouters|Gaspard Boisvert|Volker Gerlach|Martim Bragança|Ricardo Brandão|Gustavo Moura|Thiago Valverdes|Elio Calvani|Nahuel Alcorta|Daan Aalders|Maxence Desjardins|Adrien Rochefort|Clément Lamontagne|Octavio Rincón|Ewan Garside|Noh Ho-jin|Roman Petrovic|Souleymane Uzoma|Malte Tannhäuser|Sönke Rosenau|Arne Falkenrath|Joris Corbeau|Ricardo Falcão|Tobías Figueroa|Gonzalo Villalobos|Nahuel Bermejo|Afonso Magno|Owen Blackmere|Cauã Brandão',
};
const BY_NAME = new Map<string, MoveId>();
for (const [id, names] of Object.entries(WHO) as [MoveId, string][]) for (const n of names.split('|')) if (!BY_NAME.has(n)) BY_NAME.set(n, id);

/** Wonderkids get one too, chosen by position. */
export function moveOf(c: Pick<Card, 'name' | 'made' | 'pos' | 'id' | 'potential'>): Move | null {
  if (c.made) return c.potential < 9 ? null : MOVES[c.pos === 'GK' ? 'wall' : c.pos === 'DF' ? 'reader' : (['elastico', 'burst', 'curler', 'glide'] as const)[c.id % 4]!];
  const id = BY_NAME.get(c.name);
  // Two players can share a name; a keeper's move only ever goes to a keeper.
  return id && (id === 'wall') === (c.pos === 'GK') ? MOVES[id] : null;
}
