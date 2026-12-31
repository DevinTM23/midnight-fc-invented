/**
 * Every team in the game. Names are plain text and kits are simple colors: no badges, real players or
 * third-party ratings. Strengths are our own rough tiers. To rename everything, change only this file.
 */
export interface Team {
  id: number; name: string; short: string; comp: CompId;
  /** 1 to 10 */
  attack: number; defense: number; keeper: number;
  shirt: string; shorts: string;
}
export type CompId = 'ENG' | 'ESP' | 'ITA' | 'GER' | 'FRA' | 'USA' | 'EUR' | 'NAT';
export const COMPS: readonly { id: CompId; name: string; pick: boolean }[] = [
  { id: 'ENG', name: 'English League', pick: true }, { id: 'ESP', name: 'Spanish League', pick: true },
  { id: 'ITA', name: 'Italian League', pick: true }, { id: 'GER', name: 'German League', pick: true },
  { id: 'FRA', name: 'French League', pick: true }, { id: 'USA', name: 'North American League', pick: true },
  { id: 'EUR', name: 'Rest of Europe', pick: false }, { id: 'NAT', name: 'Countries', pick: true },
];

// name | code | attack defense keeper | shirt shorts
const DATA: Record<CompId, string> = {
  ENG: `London Lanterns|LLA|9 9 8|e0202c ffffff
Birmingham Owlets|BIO|7 7 8|7a1f3d 9bc9ea
Bournemouth Otters|BOO|6 5 5|c8202c 15151c
London Embers|LOE|6 5 5|e23b3b 15151c
Brighton Anchors|BRI|6 6 5|1f6fd6 ffffff
London Moths|LOM|8 7 6|1c3fa8 1c3fa8
Coventry Badgers|COB|4 4 4|7cc0ea 7cc0ea
London Stargazers|LOS|6 7 7|2a4bb0 c8202c
Liverpool Drummers|LID|5 6 7|1d47b5 ffffff
London Kestrels|LOK|5 5 6|f4f4f4 15151c
Hull Larks|HLA|4 3 4|f29a1f 15151c
Ipswich Foxgloves|IPF|4 4 4|2456c4 ffffff
Leeds Firebrands|LEF|5 5 4|f6f6f6 f6f6f6
Liverpool Lynxes|LIL|9 7 8|c4141f c4141f
Manchester Jackdaws|MAJ|9 8 8|7ab8e6 ffffff
Manchester Nightjars|MAN|8 7 7|d01c26 ffffff
Newcastle Hedgehogs|NEH|7 7 7|2a2a30 15151c
Nottingham Moonrakers|NOM|6 6 7|d6202a ffffff
Sunderland Voyagers|SUV|5 5 6|e43a42 15151c
London Stags|LON|7 6 7|f5f5f8 1a2350`,
  ESP: `Vitoria Meteors|VIM|4 5 5|2b5fc0 ffffff
Bilbao Pathfinders|BIP|7 7 8|d8242e 15151c
Madrid Ferrymen|MAF|8 8 9|d02a38 23397e
Vigo Lamplighters|VIL|6 5 5|8cc6ec ffffff
A Coruña Corsairs|ACC|4 4 4|2f62c8 2f62c8
Elche Harriers|ELH|4 4 4|f0f4ee 1f8a4a
Barcelona Kites|BAK|5 5 6|2f74d0 ffffff
Barcelona Cranes|BAC|10 8 7|8c1d40 1f3a86
Getafe Comets|GEC|4 6 6|2450b0 2450b0
Valencia Beacons|LEK|4 4 4|9a2246 2450a0
Málaga Bison|MAB|4 4 4|5fb0e6 ffffff
Santander Nomads|SAN|4 3 4|f2f4f0 15151c
Pamplona Clockmakers|PAC|5 5 6|c01c2c 1b2a56
Madrid Puffins|MAP|5 5 6|f4f4f4 f4f4f4
Seville Wildcats|SEW|7 6 6|1c9a55 ffffff
Madrid Herons|MAH|10 8 9|fafafa fafafa
San Sebastián Lanterns|SAL|6 6 7|2a63c4 ffffff
Seville Owlets|SEO|5 5 5|f7f4f2 c8242c
Valencia Otters|VAO|5 5 5|f5f5f0 15151c
Villarreal Embers|VEM|7 6 6|f6dc2a f6dc2a`,
  ITA: `Bergamo Anchors|BEA|7 7 7|2566bd 15151c
Bologna Moths|BOM|6 7 6|a8202e 22366e
Cagliari Badgers|CAB|4 4 5|a62034 23376e
Como Stargazers|COS|7 7 6|2a5cc0 2a5cc0
Florence Drummers|FLD|6 5 6|6b34a4 6b34a4
Frosinone Kestrels|FRK|3 4 4|f2d53a 2450a8
Genoa Larks|GEL|5 5 5|b01f30 1c2c58
Milan Foxgloves|MIF|9 8 8|1f55b8 15151c
Turin Firebrands|TUF|7 8 7|f1f1f1 15151c
Rome Lynxes|ROL|6 6 6|94cdf0 ffffff
Lecce Jackdaws|LEJ|3 4 6|f0c830 b8202e
Milan Nightjars|MIN|8 7 8|c41f2b 15151c
Monza Hedgehogs|MOH|4 4 4|d8303a ffffff
Naples Moonrakers|NAM|8 8 7|27a0e0 ffffff
Parma Voyagers|PAV|4 5 6|f5f3ea 1b1b22
Rome Stags|ROS|7 8 8|94202e 94202e
Reggio Emilia Meteors|REM|5 4 4|2a9a58 15151c
Turin Pathfinders|TUP|5 5 5|7c2634 ffffff
Udine Ferrymen|UDF|5 5 5|efefef 15151c
Venice Lamplighters|VEL|4 4 4|1e4a3a e07a2a`,
  GER: `Cologne Corsairs|COC|5 4 5|f4f4f4 d42430
Sinsheim Harriers|SIH|6 5 6|2562c4 2562c4
Leverkusen Kites|LEK|7 7 7|d8242a 15151c
Munich Cranes|MUC|10 9 8|d4142a d4142a
Dortmund Comets|DOC|8 7 8|f8dc1a 15151c
Mönchengladbach Beacons|MOB|5 5 5|f2f4f0 15151c
Frankfurt Bison|FRB|7 5 5|26262c 26262c
Augsburg Nomads|AUN|4 5 6|f2f2f0 b8283a
Spiesen Clockmakers|SPC|3 3 4|2a2a30 f0f0f0
Hamburg Puffins|HAP|5 5 5|f4f4f8 d2242e
Mainz Wildcats|MAW|5 5 5|d2202e ffffff
Paderborn Herons|PAH|3 3 4|2466c0 15151c
Leipzig Lanterns|LEL|7 7 7|f6f6f8 d8283a
Freiburg Owlets|FRO|6 6 6|cc242e 15151c
Gelsenkirchen Otters|GEO|5 5 5|1f56b8 ffffff
Berlin Embers|BEE|5 6 5|d8262e ffffff
Stuttgart Anchors|STA|7 6 6|f8f6f4 f8f6f4
Bremen Moths|BRM|5 5 5|1f9a5a ffffff`,
  FRA: `Angers Badgers|ANB|3 4 5|26262a f2f2f2
Monaco Stargazers|MOS|7 6 5|e23a42 ffffff
Auxerre Drummers|AUD|4 4 5|f4f6fa 2a5ab0
Lorient Kestrels|LKE|4 4 4|f07a28 15151c
Le Havre Larks|LEH|3 4 4|7ab4de 1f3a78
Le Mans Foxgloves|LFO|3 3 4|c83a30 e8b83a
Lille Firebrands|LIF|7 7 6|d2283a 24366c
Nice Lynxes|NIL|5 5 5|cc2a34 15151c
Marseille Jackdaws|MJA|8 6 6|f6f8fa f6f8fa
Lyon Nightjars|LYN|7 6 6|f4f4f8 24408c
Paris Hedgehogs|PHE|5 4 5|24346a 24346a
Paris Moonrakers|PAM|10 9 8|1f2f66 d8283a
Lens Voyagers|LEV|7 7 6|e8c02a c8202e
Strasbourg Stags|STS|6 6 6|3a9ae0 ffffff
Brest Meteors|BRE|5 5 5|dc2c36 ffffff
Rennes Pathfinders|REP|6 5 6|d42a34 15151c
Toulouse Ferrymen|TOF|5 5 5|6a4aa8 ffffff
Troyes Lamplighters|TRL|3 3 4|2f6ac0 ffffff`,
  USA: `Atlanta Corsairs|ATC|5 4 5|a8202e 15151c
Austin Harriers|AUH|4 5 5|1fb04a 15151c
Montréal Kites|MOK|3 3 4|2a3a6a 2a3a6a
Charlotte Cranes|CHC|5 5 5|2f9adc 15151c
Chicago Comets|CCO|5 4 4|c8262e 1f2c58
Commerce City Beacons|COM|4 4 4|8a2440 7ab8e0
Columbus Bison|CBI|6 5 5|f4e03a 15151c
Washington Nomads|WAN|3 3 4|2a2a2e c8242c
Cincinnati Clockmakers|CIC|6 5 5|f07a2a 24408c
Frisco Puffins|FRP|4 4 4|d0283a 24407c
Houston Wildcats|HOW|4 4 5|f48a2a f48a2a
Miami Herons|MIH|7 5 5|f4a8c4 15151c
Carson Lanterns|CAL|5 4 4|f6f6f8 1f3a78
Los Angeles Owlets|LOO|7 6 6|2a2a2e c8a84a
Saint Paul Otters|SAO|5 5 5|5a6a74 8ac8e8
Nashville Embers|NAE|6 5 5|ece83a 24346a
Foxborough Anchors|FOA|4 4 4|24386e c8283a
New York Moths|NEM|5 5 6|7ab8e4 24346a
Harrison Badgers|HAB|5 5 4|f4f4f6 d0283a
Orlando Stargazers|ORS|5 5 5|6a349c 6a349c
Chester Drummers|CHD|6 6 6|1f3454 b89a5a
Portland Kestrels|POK|5 4 4|1f6a3a e0c84a
Sandy Larks|SLA|4 4 5|a82434 24386c
San Diego Foxgloves|SAF|6 6 5|38404a e0709a
San Jose Firebrands|SFI|4 4 4|2a5ab0 15151c
Seattle Lynxes|SEL|5 6 6|5aa83a 2a5a9a
Kansas City Jackdaws|KAJ|4 3 4|94c0e0 24346a
St. Louis Nightjars|STN|4 4 5|d42a5a 24304a
Toronto Hedgehogs|TOH|4 4 4|c0242e 3a3a42
Vancouver Moonrakers|VAM|6 6 6|f4f6f8 24386c`,
  EUR: `Athens Voyagers|ATV|5 6 5|f4d82a 15151c
Bodø Stags|BOS|6 5 5|f4e02a f4e02a
Bruges Meteors|BME|6 5 5|2468c0 15151c
Istanbul Pathfinders|ISP|6 6 7|f4d82a 1f3470
Rotterdam Ferrymen|ROF|6 5 5|e02a34 15151c
Istanbul Lamplighters|IST|7 6 7|e8942a a8202e
Linz Corsairs|LIC|4 4 4|2a2a2e f4f4f4
Porto Harriers|POH|7 7 7|2a5cc0 ffffff
Eindhoven Kites|EIK|7 5 5|e02a34 f4f4f4
Baku Cranes|BCR|3 4 4|2a7ac0 f4f4f4
Lviv Comets|LVC|6 5 5|f07a2a 15151c
Prague Beacons|PRB|5 5 5|e0303a f4f4f4
Bratislava Bison|BRB|3 4 4|6ab0e0 6ab0e0
Lisbon Nomads|LIN|7 7 6|1f9a5a 15151c
Stavanger Clockmakers|STC|4 4 4|24346a f4f4f4`,
  NAT: `Algeria|ALG|6 6 5|f4f8f4 1f9a5a
Argentina|ARG|10 9 9|8ac4ec 15151c
Australia|AUS|5 6 6|f4c82a 1f6a3a
Austria|AUT|6 7 6|d8283a ffffff
Belgium|BEL|8 6 9|c8242e c8242e
Bosnia and Herzegovina|BIH|5 5 5|2456b0 2456b0
Brazil|BRA|9 8 9|f8dc2a 2a56b0
Cameroon|CMR|6 5 6|1f8a4a c8242e
Canada|CAN|6 6 6|d42430 d42430
Cape Verde|CPV|4 5 6|2450a8 2450a8
Chile|CHI|5 5 5|d42a34 24408c
Colombia|COL|8 7 6|f4d82a 24407c
Croatia|CRO|7 7 7|e83a44 ffffff
Curaçao|CUW|3 3 4|2a50a8 2a50a8
Czechia|CZE|5 6 6|d82a38 ffffff
Denmark|DEN|7 7 7|d0202e ffffff
DR Congo|COD|5 6 5|3a94dc c8242e
Ecuador|ECU|6 8 6|f4d42a 2450a0
Egypt|EGY|7 5 6|c8202c 15151c
England|ENG|9 9 8|f8f8fa 24346a
Finland|FIN|4 4 5|f4f6fa 2a5ab0
France|FRA|10 9 8|24387c ffffff
Germany|GER|8 8 7|f8f8f8 15151c
Ghana|GHA|6 5 5|f4f4f0 15151c
Greece|GRE|6 6 6|2a66c0 ffffff
Haiti|HAI|4 3 4|24408c c8242e
Hungary|HUN|6 6 6|c42a34 ffffff
Iceland|ISL|5 4 4|2456b8 2456b8
India|IND|3 3 4|2a86dc 2a86dc
Indonesia|IDN|3 4 5|d42630 ffffff
Iran|IRN|6 5 6|f4f4f2 f4f4f2
Iraq|IRQ|4 5 5|1f7a44 1f7a44
Italy|ITA|7 8 10|2a64c4 ffffff
Ivory Coast|CIV|7 7 6|f08a2a f08a2a
Japan|JPN|7 7 7|24408c 24408c
Jordan|JOR|4 4 5|d42a34 d42a34
Mexico|MEX|7 7 6|1f8050 ffffff
Morocco|MAR|8 8 8|c0242e 1f7a44
Netherlands|NED|8 8 8|f47a1f 15151c
New Zealand|NZL|4 4 4|f6f6f6 15151c
Northern Ireland|NIR|4 5 5|1f8a4a ffffff
Norway|NOR|9 6 6|c82a34 24346a
Panama|PAN|5 5 5|d02630 d02630
Paraguay|PAR|5 7 6|dc3a44 24408c
Peru|PER|4 5 5|f4f0ee f4f0ee
Poland|POL|6 5 6|f6f4f4 d42a38
Portugal|POR|9 8 8|b81f2e 1f6a3a
Qatar|QAT|4 4 4|7a2440 7a2440
Republic of Ireland|IRL|5 5 6|2a9a54 ffffff
Romania|ROU|5 5 5|f4d82a f4d82a
Saudi Arabia|KSA|5 5 5|1f8a4c ffffff
Scotland|SCO|6 6 5|24346a ffffff
Senegal|SEN|7 7 7|f4f8f4 f4f8f4
South Africa|RSA|5 5 6|f0cc2a 1f7a44
South Korea|KOR|7 6 6|e02c3c 15151c
Spain|ESP|10 9 8|c4202c 24346a
Sweden|SWE|8 5 5|f4d42a 2456b0
Switzerland|SUI|7 7 7|d42a30 ffffff
Tunisia|TUN|5 6 5|d8303a ffffff
Turkey|TUR|8 6 7|d42430 ffffff
Ukraine|UKR|6 6 7|f4d82a 2a64c0
United States|USA|7 6 6|f4f4f8 24386c
Uruguay|URU|7 8 6|6ab4e4 15151c
Uzbekistan|UZB|5 6 5|f4f6fa 2a7ac0
Venezuela|VEN|5 5 5|842434 842434
Vietnam|VIE|3 3 4|d42630 d42630
Wales|WAL|5 5 5|cc2430 cc2430`,
};

export const TEAMS: readonly Team[] = COMPS.flatMap((c) => DATA[c.id].split('\n').map((row) => [c.id, row] as const))
  .map(([comp, row], id) => {
    const [name, short, power, kit] = row.split('|') as [string, string, string, string];
    const [attack, defense, keeper] = power.split(' ').map(Number) as [number, number, number];
    const [shirt, shorts] = kit.split(' ').map((c) => `#${c}`) as [string, string];
    return { id, name, short, comp, attack, defense, keeper, shirt, shorts };
  });

export const teamsIn = (comp: CompId): Team[] => TEAMS.filter((t) => t.comp === comp);
export const strength = (id: number) => { const t = TEAMS[id]!; return t.attack + t.defense + t.keeper; };
const ids = (names: string) => names.split('|').map((n) => {
  const t = TEAMS.find((x) => x.name === n && x.comp !== 'NAT');
  if (!t) throw new Error(`Unknown team ${n}`);
  return t.id;
});
/** The 36 clubs that start in the Crown Cup. */
export const CHAMPIONS_FIELD: readonly number[] = ids('Paris Moonrakers|Munich Cranes|Madrid Herons|Liverpool Lynxes|Milan Foxgloves|Manchester Jackdaws|London Lanterns|Barcelona Cranes|Madrid Ferrymen|Dortmund Comets|Rome Stags|Lisbon Nomads|Birmingham Owlets|Porto Harriers|Manchester Nightjars|Bruges Meteors|Seville Wildcats|Eindhoven Kites|Rotterdam Ferrymen|Lille Firebrands|Bodø Stags|Naples Moonrakers|Leipzig Lanterns|Villarreal Embers|Istanbul Pathfinders|Lviv Comets|Istanbul Lamplighters|Prague Beacons|Bratislava Bison|Stuttgart Anchors|Athens Voyagers|Linz Corsairs|Como Stargazers|Lens Voyagers|Stavanger Clockmakers|Baku Cranes');
