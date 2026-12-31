/**
 * Every other home ground, one per line:
 * team | stadium | city | style, thousands of seats, corner shape | town | latitude longitude | extras
 * A town is a look, its nature, and a landmark (with an optional color). Nature letters: r river, s sea, b beach,
 * g green hills, m snowy mountains, d dry hills, - none. A single word is one of the hand-made towns.
 * Extras: seats, wall and trim colors, country, and add= for arch, kop, corners, tower, track, palms.
 * "=Team" shares that club's ground.
 */
export const CLUBS = `Birmingham Owlets|Owlet Park|Birmingham|stands 43 9|brick - hall|52.509 -1.885|wall=8a4a3c
Bournemouth Otters|Otter Ground|Bournemouth|stands 11 10|brick b wheel|50.735 -1.838|
London Embers|Ember Lane|London|bowl 17 7|london|51.491 -0.289|
Brighton Anchors|Anchor Field|Brighton|arcs 32 4|brick sg pavilion|50.862 -0.084|
London Moths|Moth Arena|London|stands 40 7|london|51.482 -0.191|wall=8c6450
Coventry Badgers|Badger Arena|Coventry|bowl 33 7|brick - cathedral#b0705c|52.448 -1.496|
London Stargazers|Stargazer Field|London|stands 25 10|london|51.398 -0.086|
Liverpool Drummers|Drummer Arena|Liverpool|louvers 53 7|brick s liver|53.425 -3.003|wall=8a5a48
London Kestrels|Kestrel Ground|London|stands 29 10|london|51.475 -0.222|wall=9c5a48;seats=e8e8ec,c8202c
Hull Larks|Lark Field|Hull|bowl 25 3|brick r suspension|53.746 -0.368|
Ipswich Foxgloves|Foxglove Ground|Ipswich|stands 30 10|brick r church|52.055 1.145|
Leeds Firebrands|Firebrand Ground|Leeds|stands 38 9|brick - hall#5a5048|53.778 -1.572|seats=2450b0,f0d030
Liverpool Lynxes|Lynx Lane|Liverpool|stands 61 9|brick s liver|53.431 -2.961|wall=8f3a34;add=kop
Manchester Nightjars|Nightjar Ground|Manchester|masts 74 7|manchester|53.463 -2.291|trim=c8202c
Newcastle Hedgehogs|Hedgehog Park|Newcastle upon Tyne|canopy 52 8|stone r archbridge#3f8a68|54.976 -1.622|trim=2a2a30;seats=2a2a30,f0f0f0
Nottingham Moonrakers|Moonraker Ground|Nottingham|stands 31 9|brick r castle|52.940 -1.133|
Sunderland Voyagers|Voyager Park|Sunderland|stands 49 6|brick rs archbridge#6f9a88|54.915 -1.388|
London Stags|Stag Lane|London|panels 63 4|london|51.604 -0.066|trim=b8c4d0;seats=24346a,f0f0f4;add=kop
Vitoria Meteors|Meteor Ground|Vitoria-Gasteiz|stands 20 9|spain g church|42.837 -2.688|
Bilbao Pathfinders|Pathfinder Lane|Bilbao|lattice 53 5|spain rg guggenheim|43.264 -2.949|trim=f4f4f4
Madrid Ferrymen|Ferryman Lane|Madrid|wave 70 2.6|madrid|40.436 -3.600|
Vigo Lamplighters|Lamplighter Lane|Vigo|wave 25 7|spain sg fort|42.212 -8.740|
A Coruña Corsairs|Corsair Arena|A Coruña|stands 33 9|spain b lighthouse#c8b490|43.369 -8.418|
Elche Harriers|Harrier Park|Elche|terrace 31 4|spain d palms|38.267 -0.663|seats=1f8a4a,f0f4ee
Barcelona Kites|Kite Field|Barcelona|bowl 40 5|barcelona|41.348 2.075|
Getafe Comets|Comet Ground|Getafe|terrace 16 7|madrid|40.326 -3.715|
Valencia Beacons|Beacon Arena|Valencia|bowl 26 7|spain b shell|39.495 -0.364|
Málaga Bison|Bison Ground|Málaga|stands 30 7|spain bd fort|36.734 -4.426|
Santander Nomads|Nomad Park|Santander|stands 22 8|spain bg palace|43.476 -3.793|seats=1f8a4a,f0f4ee
Pamplona Clockmakers|Clockmaker Arena|Pamplona|bowl 23 9|spain g cathedral#c8b490|42.797 -1.637|wall=8a1c28
Madrid Puffins|Puffin Field|Madrid|stands 14 10|madrid|40.392 -3.659|seats=d0202c,f0f0f0
Seville Wildcats|Wildcat Lane|Seville|bowl 60 5|spain r giralda|37.356 -5.982|
San Sebastián Lanterns|Lantern Arena|San Sebastián|lattice 40 4|spain bg christ|43.301 -1.974|
Seville Owlets|Owlet Arena|Seville|terrace 43 5|spain r giralda|37.384 -5.971|seats=c8242c,8c1820;add=corners
Valencia Otters|Otter Field|Valencia|terrace 49 6|spain b shell|39.475 -0.358|seats=f08a2a,2a2a2e
Villarreal Embers|Ember Park|Villarreal|stands 23 9|spain d church|39.944 -0.104|wall=f0d428
Bergamo Anchors|Anchor Field|Bergamo|stands 25 8|italy m campanile|45.709 9.681|
Bologna Moths|Moth Arena|Bologna|terrace 38 2.4|italy g twotowers|44.492 11.310|wall=b0583c;add=tower,track
Cagliari Badgers|Badger Field|Cagliari|stands 16 9|italy sd castle|39.200 9.137|
Como Stargazers|Stargazer Lane|Como|terrace 13 6|italy rm duomo#7aa08c|45.814 9.072|
Florence Drummers|Drummer Park|Florence|terrace 43 3|italy rg duomo#b8583c|43.781 11.282|add=tower
Frosinone Kestrels|Kestrel Lane|Frosinone|stands 16 9|italy g campanile|41.634 13.322|
Genoa Larks|Lark Park|Genoa|stands 33 10|italy sg lighthouse#d8c8a8|44.416 8.952|add=corners;wall=a03a30
Turin Firebrands|Firebrand Field|Turin|masts 41 5|italy rm mole|45.110 7.641|seats=f0f0f0,2a2a2e
Rome Lynxes|=Rome Stags
Lecce Jackdaws|Jackdaw Park|Lecce|terrace 31 2.4|italy - campanile#e0c890|40.365 18.209|
Milan Nightjars|=Milan Foxgloves
Monza Hedgehogs|Hedgehog Park|Monza|terrace 17 7|italy m church|45.583 9.308|
Parma Voyagers|Voyager Park|Parma|stands 22 7|italy - baptistery|44.795 10.338|seats=2450b0,f0d030
Rome Stags|Stag Lane|Rome|cable 70 2.2|italy r colosseum|41.934 12.455|add=track
Reggio Emilia Meteors|Meteor Field|Reggio Emilia|stands 21 9|italy - bridge|44.715 10.650|
Turin Pathfinders|Pathfinder Ground|Turin|cable 28 2.3|italy rm mole|45.042 7.650|add=tower
Udine Ferrymen|Ferryman Arena|Udine|arches 25 4|italy m castle|46.082 13.200|seats=2a2a2e,f0c830
Venice Lamplighters|Lamplighter Arena|Venice|terrace 11 7|italy s campanile#b8583c|45.428 12.364|
Cologne Corsairs|Corsair Ground|Cologne|stands 50 9|german r cathedral#4c4a48|50.934 6.875|add=corners;seats=d42430,f0f0f0
Sinsheim Harriers|Harrier Park|Sinsheim|bowl 30 4|german g aircraft|49.239 8.888|
Leverkusen Kites|Kite Park|Leverkusen|cable 30 3|german r chimneys|51.038 7.002|
Mönchengladbach Beacons|Beacon Field|Mönchengladbach|bowl 54 6|german - church|51.175 6.386|seats=2a2a2e,1f8a4a
Frankfurt Bison|Bison Field|Frankfurt|cable 58 3.5|german r skyline|50.069 8.645|seats=d0202c,2a2a2e
Augsburg Nomads|Nomad Park|Augsburg|fins 31 5|german m hall#c8a070|48.323 10.886|seats=1f8a4a,c8303a
Spiesen Clockmakers|Clockmaker Arena|Spiesen-Elversberg|stands 15 10|german g chimneys|49.317 7.122|
Hamburg Puffins|Puffin Ground|Hamburg|cable 57 4|german r church#5a9a88|53.587 9.899|seats=2456a8,d2242e
Mainz Wildcats|Wildcat Park|Mainz|panels 33 9|german r cathedral#b0584c|49.984 8.224|
Paderborn Herons|Heron Ground|Paderborn|stands 15 10|german - church|51.731 8.711|
Leipzig Lanterns|Lantern Lane|Leipzig|arches 47 2.5|german r monument|51.346 12.348|
Freiburg Owlets|Owlet Park|Freiburg|fins 35 9|german g cathedral#a85a4c|48.022 7.830|wall=3a3c40
Gelsenkirchen Otters|Otter Arena|Gelsenkirchen|dome 62 3.5|german - chimneys|51.555 7.068|
Berlin Embers|Ember Ground|Berlin|stands 22 10|german r tvtower|52.457 13.568|wall=a0523c
Stuttgart Anchors|Anchor Arena|Stuttgart|cable 60 4|german rg tvtower|48.792 9.232|seats=d0202c,f0f0f0
Bremen Moths|Moth Arena|Bremen|masts 42 3|german r cathedral#7aa08c|53.066 8.838|trim=1f9a5a
Angers Badgers|Badger Ground|Angers|stands 19 9|slate r castle#5a5654|47.460 -0.531|
Monaco Stargazers|Stargazer Ground|Monaco|arches 16 7|italy sg casino|43.728 7.415|seats=f0c830,e23a42;country=Monaco
Auxerre Drummers|Drummer Arena|Auxerre|stands 18 9|slate r church|47.787 3.589|
Lorient Kestrels|Kestrel Arena|Lorient|stands 18 9|slate s lighthouse|47.749 -3.369|
Le Havre Larks|Lark Arena|Le Havre|panels 25 4|slate s lantern|49.499 0.170|trim=3a86d0
Le Mans Foxgloves|Foxglove Ground|Le Mans|bowl 25 6|slate r cathedral#c8b898|47.959 0.225|
Lille Firebrands|Firebrand Park|Lille|dome 50 4|brick - hall#b0604c|50.612 3.130|
Nice Lynxes|Lynx Lane|Nice|lattice 36 3.5|italy bm palms|43.705 7.193|trim=f4f8fa
Lyon Nightjars|Nightjar Lane|Lyon|canopy 59 4|slate rg basilica|45.765 4.982|trim=2450a8;seats=24408c,d0283a
Paris Hedgehogs|Hedgehog Arena|Paris|lattice 20 5|paris|48.843 2.253|trim=dfe4ea
Lens Voyagers|Voyager Lane|Lens|stands 38 10|brick - slagheaps|50.433 2.815|add=corners
Strasbourg Stags|Stag Park|Strasbourg|panels 32 7|german r church#b0685c|48.560 7.755|trim=3a9ae0
Brest Meteors|Meteor Park|Brest|stands 15 10|slate s castle#8a8880|48.403 -4.462|
Rennes Pathfinders|Pathfinder Ground|Rennes|stands 30 9|slate r cathedral#b8b0a0|48.107 -1.713|
Toulouse Ferrymen|Ferryman Field|Toulouse|bowl 33 2.5|italy r basilica#b8604c|43.583 1.434|
Troyes Lamplighters|Lamplighter Ground|Troyes|stands 21 10|slate r church|48.308 4.099|
Atlanta Corsairs|Corsair Field|Atlanta|dome 43 5|usa - skyline|33.755 -84.401|
Austin Harriers|Harrier Field|Austin|canopy 21 7|usa r capitol#d0a088|30.388 -97.719|trim=1fb04a
Montréal Kites|Kite Park|Montréal|stands 20 9|usa r olympictower|45.563 -73.553|country=Canada
Charlotte Cranes|Crane Ground|Charlotte|terrace 75 5|usa - skyline|35.226 -80.853|add=corners
Chicago Comets|Comet Ground|Chicago|colonnade 62 5|usa s skyline#4a5058|41.862 -87.617|
Commerce City Beacons|Beacon Lane|Commerce City|stands 18 9|usa m skyline|39.806 -104.892|
Columbus Bison|Bison Arena|Columbus|stands 20 10|usa r skyline|39.968 -83.017|
Washington Nomads|Nomad Field|Washington, D.C.|skyline 20 10|usa r washington|38.868 -77.013|trim=d0283a
Cincinnati Clockmakers|Clockmaker Arena|Cincinnati|fins 26 6|usa r suspension#4a80b0|39.111 -84.522|trim=f07a2a
Frisco Puffins|Puffin Field|Frisco|stands 19 9|usa - reunion|33.154 -96.835|
Houston Wildcats|Wildcat Field|Houston|panels 21 7|usa - skyline|29.752 -95.352|trim=f48a2a
Carson Lanterns|Lantern Field|Carson|canopy 27 6|losangeles|33.864 -118.261|trim=1f3a78;seats=24386c,f0c830;add=palms
Saint Paul Otters|Otter Park|Saint Paul|panels 19 4|usa r capitol|44.953 -93.165|trim=8ac8e8
Nashville Embers|Ember Ground|Nashville|skyline 30 9|usa r batman|36.130 -86.766|trim=ece83a
Foxborough Anchors|Anchor Park|Foxborough|terrace 65 7|brick g lighthouse|42.091 -71.264|add=corners
New York Moths|Moth Field|New York|colonnade 47 4|usa r newyork|40.829 -73.926|seats=24407c,7ab8e4
Harrison Badgers|Badger Park|Harrison|bowl 25 5|usa r newyork|40.737 -74.150|
Orlando Stargazers|Stargazer Ground|Orlando|skyline 25 10|miami|28.541 -81.389|trim=8a4ac0
Chester Drummers|Drummer Arena|Chester|stands 19 10|brick r suspension#6f8fa8|39.832 -75.379|
Portland Kestrels|Kestrel Park|Portland|bowl 25 9|usa rm archbridge#5a8a70|45.522 -122.692|
Sandy Larks|Lark Arena|Sandy|stands 20 9|usa m temple6|40.583 -111.893|
San Diego Foxgloves|Foxglove Park|San Diego|terrace 35 7|usa bd palms|32.784 -117.123|wall=7a3c30
San Jose Firebrands|Firebrand Field|San Jose|stands 18 10|usa d palms|37.351 -121.925|
Seattle Lynxes|Lynx Park|Seattle|arches 69 6|usa sm needle|47.595 -122.332|
Kansas City Jackdaws|Jackdaw Field|Kansas City|canopy 18 6|usa r skyline|39.122 -94.823|trim=94c0e0
St. Louis Nightjars|Nightjar Ground|St. Louis|canopy 22 9|brick r gateway|38.631 -90.211|trim=d42a5a
Toronto Hedgehogs|Hedgehog Lane|Toronto|stands 28 10|usa s cntower|43.633 -79.419|country=Canada
Vancouver Moonrakers|Moonraker Field|Vancouver|masts 54 3|usa sm skyline#8ab0b8|49.277 -123.112|trim=6ab0e0;country=Canada
Athens Voyagers|Voyager Lane|Athens|stands 31 7|sand d acropolis|38.036 23.743|country=Greece;wall=c8a878
Bodø Stags|Stag Field|Bodø|stands 8 10|nordic sm church|67.276 14.385|country=Norway
Bruges Meteors|Meteor Park|Bruges|stands 29 9|brick r belfry|51.193 3.181|country=Belgium
Istanbul Pathfinders|Pathfinder Park|Istanbul|stands 48 9|italy s mosque|40.988 29.037|country=Turkey;add=corners
Rotterdam Ferrymen|Ferryman Lane|Rotterdam|lattice 47 3|brick r swanbridge|51.894 4.523|country=Netherlands;trim=c8d0d4
Istanbul Lamplighters|Lamplighter Ground|Istanbul|bowl 54 4|italy s mosque|41.103 28.991|country=Turkey
Linz Corsairs|Corsair Lane|Linz|bowl 19 5|german rg church|48.293 14.277|country=Austria
Porto Harriers|Harrier Park|Porto|arches 50 3.5|spain rs archbridge#6a7884|41.162 -8.584|country=Portugal
Eindhoven Kites|Kite Arena|Eindhoven|stands 35 9|brick - windmill|51.442 5.467|country=Netherlands;add=corners
Baku Cranes|Crane Park|Baku|stands 13 9|sand sd flames|40.486 49.766|country=Azerbaijan
Lviv Comets|Comet Park|Lviv|bowl 35 5|german - hall#d8c8a0|49.775 24.028|country=Ukraine
Prague Beacons|Beacon Arena|Prague|bowl 19 10|german r praguecastle|50.068 14.472|country=Czechia
Bratislava Bison|Bison Ground|Bratislava|bowl 22 8|german r castle#f0ece4|48.163 17.137|country=Slovakia
Lisbon Nomads|Nomad Park|Lisbon|masts 50 3|spain r suspension#c84a34|38.761 -9.161|country=Portugal;trim=f0d030
Stavanger Clockmakers|Clockmaker Ground|Stavanger|bowl 16 7|nordic sm cathedral#a8a8a0|58.914 5.731|country=Norway`;

export const COUNTRIES = `Algeria|Algiers National Stadium|Algiers|bowl 40 4|sand sd martyrs|36.693 3.122|
Argentina|Buenos Aires National Stadium|Buenos Aires|terrace 85 2.6|latin r obelisk|-34.545 -58.450|seats=c8202c,f0f0f0
Australia|Sydney National Stadium|Sydney|arches 83 2.4|usa s opera|-33.847 151.063|
Austria|Vienna National Stadium|Vienna|cable 50 2.3|german r wheel#c04438|48.207 16.421|add=track
Belgium|Brussels National Stadium|Brussels|cable 50 2.4|brick - atomium|50.896 4.334|add=track
Bosnia and Herzegovina|Zenica National Stadium|Zenica|stands 13 9|german rg mosque|44.207 17.907|
Brazil|Rio de Janeiro National Stadium|Rio de Janeiro|cable 78 2.2|latin bg corcovado|-22.912 -43.230|
Cameroon|Yaoundé National Stadium|Yaoundé|lattice 60 3|tropic g monument|3.951 11.541|trim=1f8a4a
Canada|=Toronto Hedgehogs
Cape Verde|Praia National Stadium|Praia|terrace 15 4|tropic sd lighthouse|14.976 -23.531|
Chile|Santiago National Stadium|Santiago|terrace 48 2.3|latin m costanera|-33.464 -70.611|add=track;seats=d42a34,24408c
Colombia|Barranquilla National Stadium|Barranquilla|terrace 46 2.4|tropic r church|10.927 -74.800|add=track
Croatia|Split National Stadium|Split|arches 34 2.4|italy bd campanile|43.519 16.432|seats=2a62b8,e83a44
Curaçao|Willemstad National Stadium|Willemstad|terrace 10 4|tropic b dutch|12.153 -68.888|add=track,palms
Czechia|Prague National Stadium|Prague|stands 18 10|german r praguecastle|50.100 14.416|
Denmark|Copenhagen National Stadium|Copenhagen|stands 38 10|brick s spiral|55.703 12.572|add=corners
DR Congo|Kinshasa National Stadium|Kinshasa|terrace 80 2.3|tropic r tower|-4.331 15.311|add=track
Ecuador|Quito National Stadium|Quito|bowl 41 6|latin m basilica|-0.108 -78.489|
Egypt|Cairo National Stadium|Cairo|terrace 75 2.2|sand r pyramids|30.069 31.312|add=track
England|London National Stadium|London|bowl 90 3|london|51.556 -0.280|seats=c8202c,a01824;add=arch
Finland|Helsinki National Stadium|Helsinki|terrace 36 2.4|nordic s cathedral#f0f2ee|60.187 24.927|add=tower,track
France|Paris National Stadium|Paris|floating 80 2.1|paris|48.924 2.360|add=track
Germany|Berlin National Stadium|Berlin|colonnade 74 2.2|german r tvtower|52.515 13.239|add=track;seats=8a929a,2a64a8
Ghana|Accra National Stadium|Accra|terrace 40 4|tropic b triumph|5.551 -0.192|seats=d0283a,f0c830
Greece|Piraeus National Stadium|Piraeus|masts 32 7|sand sd acropolis|37.946 23.665|trim=c8303a
Haiti|Port-au-Prince National Stadium|Port-au-Prince|terrace 10 6|tropic sg palace|18.536 -72.342|add=palms
Hungary|Budapest National Stadium|Budapest|fins 67 2.5|german r parliament|47.503 19.098|
Iceland|Reykjavík National Stadium|Reykjavík|stands 10 10|nordic sm hallgrim|64.144 -21.879|
India|Kolkata National Stadium|Kolkata|lattice 68 2.2|tropic r duomo#f0ece0|22.569 88.409|add=track
Indonesia|Jakarta National Stadium|Jakarta|cable 77 2.2|tropic - monas|-6.219 106.802|add=track
Iran|Tehran National Stadium|Tehran|terrace 78 2.2|sand m azadi|35.724 51.276|add=track
Iraq|Basra National Stadium|Basra|lattice 65 2.4|sand r mosque|30.439 47.775|trim=e8dcc0;add=palms
Italy|=Rome Stags
Ivory Coast|Abidjan National Stadium|Abidjan|fins 60 2.6|tropic r skyline|5.478 -4.075|add=track
Japan|Tokyo National Stadium|Tokyo|eaves 68 2.4|usa - tokyotower|35.678 139.714|add=track;seats=e8e4d8,5a8a5c
Jordan|Amman National Stadium|Amman|terrace 17 3|sand d ruins|31.985 35.903|add=track
Mexico|Mexico City National Stadium|Mexico City|colonnade 83 2.6|latin m angel|19.303 -99.150|seats=d83a30,f08a2a
Morocco|Rabat National Stadium|Rabat|lattice 68 2.6|sand s hassan|33.960 -6.889|trim=f0ece0
Netherlands|Amsterdam National Stadium|Amsterdam|dome 55 3|brick r windmill|52.314 4.942|seats=d0202c,f0f0f0
New Zealand|Auckland National Stadium|Auckland|stands 50 5|usa sg skytower|-36.875 174.745|
Northern Ireland|Belfast National Stadium|Belfast|stands 18 9|brick sg cranes|54.583 -5.955|
Norway|Oslo National Stadium|Oslo|stands 28 10|nordic sg twinhall|59.949 10.734|
Panama|Panama City National Stadium|Panama City|terrace 32 3|tropic s skyline#8ab8c8|9.036 -79.469|add=track
Paraguay|Asunción National Stadium|Asunción|terrace 36 5|latin r palace|-25.292 -57.657|
Peru|Lima National Stadium|Lima|lattice 43 2.6|latin sd cathedral#e8d090|-12.067 -77.034|add=track;seats=d02a34,f0f0f0
Poland|Warsaw National Stadium|Warsaw|cable 58 2.5|german r culture|52.239 21.046|add=kop
Portugal|Lisbon National Stadium|Lisbon|arches 65 3|spain r suspension#c84a34|38.753 -9.185|seats=c8202c,a01824
Qatar|Lusail National Stadium|Lusail|panels 89 2.3|sand s skyline#a8c0c8|25.421 51.490|trim=c8a050
Republic of Ireland|Dublin National Stadium|Dublin|wave 52 3|brick rs spire|53.335 -6.228|
Romania|Bucharest National Stadium|Bucharest|cable 55 2.5|german - parliament|44.437 26.153|
Saudi Arabia|Jeddah National Stadium|Jeddah|lattice 62 2.4|sand s jeddah|21.763 39.164|trim=d8c898
Scotland|Glasgow National Stadium|Glasgow|bowl 52 2.4|stone rg university|55.826 -4.252|
Senegal|Dakar National Stadium|Dakar|floating 50 2.6|tropic b renaissance|14.733 -17.203|
South Africa|Johannesburg National Stadium|Johannesburg|mosaic 94 2.3|usa d tower|-26.235 27.982|seats=e88a30,c8682a
South Korea|Seoul National Stadium|Seoul|masts 66 3|usa rg pagoda|37.568 126.897|trim=e0c8a0
Spain|Seville National Stadium|Seville|bowl 70 2.3|spain r giralda|37.417 -6.005|
Sweden|Stockholm National Stadium|Stockholm|panels 50 6|nordic r hall#a0523c|59.373 18.000|trim=3a7ad0
Switzerland|Basel National Stadium|Basel|panels 38 9|german rg cathedral#a8503c|47.542 7.620|trim=d0d8e0
Tunisia|Tunis National Stadium|Tunis|cable 60 2.3|sand s hassan#e0c898|36.748 10.273|add=track
Turkey|Istanbul National Stadium|Istanbul|arches 75 2.3|italy s mosque|41.074 28.766|add=track
Ukraine|Kyiv National Stadium|Kyiv|cable 70 2.3|german r golddomes|50.433 30.522|add=track
United States|Inglewood National Stadium|Inglewood|wave 70 3|losangeles|33.953 -118.339|
Uruguay|Montevideo National Stadium|Montevideo|terrace 60 2.6|latin b palace|-34.894 -56.153|add=tower
Uzbekistan|Tashkent National Stadium|Tashkent|lattice 34 3|sand m madrasa|41.279 69.213|trim=4aa8d0
Venezuela|Maturín National Stadium|Maturín|terrace 52 3|tropic g cathedral#e8dcc0|9.705 -63.262|
Vietnam|Hanoi National Stadium|Hanoi|arches 40 2.5|tropic r pagoda|21.020 105.764|add=track
Wales|Cardiff National Stadium|Cardiff|bowl 33 7|stone rg castle|51.473 -3.203|`;
