# Il Pavimento — sesta ondata (15/12/2026, Marco: 'più voci per ogni categoria, almeno 50'):
# aggiunge voci alle categorie che esistono già (doppioni di risposta o di titolo saltati).
# Uso: dopo pavimento_quinta.py →  python3 tools/pavimento_sesta.py
import json, os
P = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'pavimento', 'categorie.json')
D = json.load(open(P))
CAT = {c['id']: c for c in D['categorie']}

def aggiungi(id, righe):
    c = CAT[id]
    gia = {v['r'] for v in c['voci']} | {v.get('w') for v in c['voci']}
    for r in righe.strip().split('\n'):
        if not r.strip(): continue
        p = [x.strip() for x in r.split('|')]
        v = {'r': p[0].upper(), 'w': p[1]}
        if len(p) > 2 and p[2]: v['alt'] = [a.strip().upper() for a in p[2].split('/')]
        if v['r'] in gia or v['w'] in gia: continue
        gia |= {v['r'], v['w']}; c['voci'].append(v)

aggiungi('domestici', '''
Coniglio ariete|Holland Lop
Pesce neon|Neon tetra
Guppy|Guppy
Scalare|Pterophyllum|PESCE ANGELO
Pesce discus|Discus (fish)|DISCUS
Molly|Poecilia sphenops
Pesce gatto|Corydoras
Tartaruga d'acqua|Red-eared slider|TARTARUGA ACQUATICA
Tarantola|Tarantula
Camaleonte|Veiled chameleon
Drago barbuto|Central bearded dragon
Serpente del grano|Corn snake
Inseparabili|Lovebird
Diamante mandarino|Zebra finch
Cacatua|Cockatoo
Ara|Macaw
Pappagallo cenerino|Grey parrot
Riccio africano|Four-toed hedgehog|RICCIO
Petauro dello zucchero|Sugar glider
Degu|Common degu
Maialino vietnamita|Pot-bellied pig|MAIALINO
Capretta nana|Pygmy goat
Gallina ornamentale|Silkie
Colomba|Domestic pigeon
Lumaca gigante|Achatina fulica
Paguro|Coenobita|PAGURO TERRESTRE
Granchio d'acqua dolce|Freshwater crab
Rana pacman|Ceratophrys
Pesce rosso oranda|Oranda
Koi|Koi
Cane pastore tedesco|German Shepherd
Labrador|Labrador Retriever
Barboncino|Poodle
''')

aggiungi('crostacei', '''
Gambero di fiume|Crayfish
Gamberone|Penaeus monodon|MAZZANCOLLA
Aragosta spinosa|Spiny lobster
Granchio blu|Callinectes sapidus
Granchio reale artico|Paralithodes camtschaticus
Granchio del cocco|Coconut crab
Granchio violinista|Fiddler crab
Krill|Krill
Balano|Barnacle
Percebes|Pollicipes pollicipes
Murice|Bolinus brandaris|GARUSOLO
Patella|Limpet
Abalone|Abalone
Lumaca di mare|Sea snail
Nautilus|Nautilus
Medusa|Jellyfish
Oloturia|Sea cucumber|CETRIOLO DI MARE
Stella marina|Starfish
Spugna di mare|Sea sponge|SPUGNA
Corallo|Coral
Anemone di mare|Sea anemone
Ostrica perlifera|Pearl oyster
Datteri di mare|Lithophaga lithophaga
Cozza verde|Perna canaliculus
Fritto misto|Frittura di paranza|FRITTURA
Spaghetti alle vongole|Spaghetti alle vongole
Cocktail di gamberi|Prawn cocktail
Paella|Paella
Polpo alla griglia|Grilled octopus
Calamari fritti|Calamari
''')

aggiungi('ghiacci', '''
Pinguino saltarocce|Rockhopper penguin
Pinguino di Magellano|Magellanic penguin
Pinguino papua|Gentoo penguin
Pinguino minore|Little penguin
Foca grigia|Grey seal
Foca monaca|Mediterranean monk seal
Foca dagli anelli|Ringed seal
Foca di Weddell|Weddell seal
Foca della Groenlandia|Harp seal
Balena blu|Blue whale|BALENOTTERA AZZURRA
Megattera|Humpback whale
Capodoglio|Sperm whale
Lince canadese|Canada lynx
Ghiottone|Wolverine
Pernice bianca|Rock ptarmigan
Edredone|Common eider
Sterna artica|Arctic tern
Gabbiano|Gull
Orso grizzly|Grizzly bear|GRIZZLY
Uria|Common murre
Petrello delle nevi|Snow petrel
Lemming|Lemming
Salmone|Salmon
Merluzzo|Atlantic cod
Husky|Siberian Husky
Malamute|Alaskan Malamute
Tigre siberiana|Siberian tiger
Panda rosso|Red panda
''')

aggiungi('fruttasecca', '''
Mandorla tostata|Toasted almond|MANDORLE TOSTATE
Noce moscata|Nutmeg
Fave secche|Broad bean|FAVE
Semi di canapa|Hemp seed
Semi di papavero|Poppy seed|PAPAVERO
Semi di finocchio|Fennel seed
Semi di melograno|Pomegranate|MELOGRANO
Mirtilli secchi|Blueberry
Mango essiccato|Mango
Banana essiccata|Banana chips
Mele essiccate|Dried apple
Cocco rapè|Desiccated coconut
Pinoli di cembro|Pinus cembra
Arachidi salate|Salted peanuts
Frutto dell'anacardio|Cashew apple
Granola|Granola
Barretta ai cereali|Granola bar
Pasta di mandorle|Marzipan|MARZAPANE
Crema di pistacchio|Pistachio cream
Burro di arachidi|Peanut butter
Croccante alle mandorle|Pralin|PRALINATO
Gianduia|Gianduja (chocolate)
Castagne secche|Castanea sativa
Caldarroste|Roasted chestnut
Mallo di noce|Juglans regia
Semi di cumino|Cumin|CUMINO
Tahina|Tahini
''')

aggiungi('cantiere', '''
Martello|Hammer
Cazzuola|Trowel
Livella|Spirit level
Trapano|Drill
Smerigliatrice|Angle grinder|FLEX
Cemento|Cement
Mattoni|Brick|MATTONE
Casco giallo|Hard hat|CASCO DA CANTIERE
Gilet arancione|High-visibility clothing|GILET CATARIFRANGENTE
Transenna|Barricade
Cono|Traffic cone
Container|Intermodal container
Camion ribaltabile|Dump truck
Bobcat|Skid-steer loader
Draga|Dredging
Pala|Shovel
Piccone|Pickaxe
Carriola|Wheelbarrow
Sega circolare|Circular saw
Motosega|Chainsaw
Saldatrice|Welding
Generatore|Engine-generator
Compressore|Air compressor
Gru galleggiante|Crane vessel
Fresa per asfalto|Cold planer
Macchina scavatunnel|Tunnel boring machine|TALPA
Battipalo|Pile driver
Trattore cingolato|Continuous track|CINGOLATO
Camion betoniera|Volumetric concrete mixer
Pompa per calcestruzzo|Concrete pump
''')

aggiungi('gioielli', '''
Orologio da taschino|Pocket watch
Bracciale rigido|Bangle
Collier|Choker
Girocollo|Torc
Orecchini a cerchio|Hoop earring|CERCHI
Anello con sigillo|Seal (emblem)|SIGILLO
Fermaglio|Hair clip|FERMACAPELLI
Diadema nuziale|Tiara
Croce d'oro|Crucifix|CROCIFISSO
Medaglietta|Religious medal
Perla nera|Tahitian pearl
Ametista|Amethyst
Topazio|Topaz
Opale|Opal
Turchese|Turquoise
Ambra|Amber
Giada|Jade
Corallo rosso|Precious coral|CORALLO
Onice|Onyx
Acquamarina|Aquamarine
Granato|Garnet
Lapislazzuli|Lapis lazuli
Uovo Fabergé|Fabergé egg|FABERGÉ
Gioielli della corona|Crown Jewels of the United Kingdom
Corona di Napoleone|Crown of Napoleon
Charms|Charm bracelet|CIONDOLI
Orologio di lusso|Rolex|ROLEX
Occhiali da sole|Sunglasses
Monocolo|Monocle
''')

aggiungi('ponti', '''
Ponte Coperto|Ponte Coperto|PONTE DI PAVIA
Ponte Milvio|Ponte Milvio
Ponte delle Catene|Széchenyi Chain Bridge
Ponte di Londra|London Bridge
Millennium Bridge|Millennium Bridge, London
Ponte di Westminster|Westminster Bridge
Ponte di Manhattan|Manhattan Bridge
Ponte di Verrazzano|Verrazzano-Narrows Bridge
Ponte di Bay Bridge|San Francisco–Oakland Bay Bridge|BAY BRIDGE
Ponte di Rio-Niterói|Rio–Niterói Bridge
Ponte di Hangzhou|Hangzhou Bay Bridge
Ponte Hong Kong-Zhuhai-Macao|Hong Kong–Zhuhai–Macau Bridge
Ponte sul Bosforo|Bosphorus Bridge
Ponte Kapellbrücke|Kapellbrücke
Ponte di Arnhem|John Frost Bridge
Ponte degli Alpini|Ponte Vecchio (Bassano)|PONTE DI BASSANO
Ponte della Libertà|Ponte della Libertà
Ponte degli Scalzi|Ponte degli Scalzi
Ponte dell'Accademia|Ponte dell'Accademia
Ponte del Gard|Pont du Gard
Ponte di Avignone|Pont Saint-Bénezet|PONT D'AVIGNON
Ponte di Rakotzbrücke|Rakotzbrücke
Ponte Helix|Helix Bridge
Ponte di Capilano|Capilano Suspension Bridge
Ponte Khaju|Khaju Bridge
Ponte di Banpo|Banpo Bridge
Ponte di Seri Wawasan|Seri Wawasan Bridge
Ponte di Charles Kuonen|Charles Kuonen Suspension Bridge
Ponte tibetano|Simple suspension bridge
''')

aggiungi('salumi', '''
Ciauscolo|Ciauscolo
Mocetta|Mocetta
Lonza|Lonza
Prosciutto di Parma|Prosciutto di Parma|PARMA
Prosciutto di San Daniele|Prosciutto di San Daniele|SAN DANIELE
Salame Milano|Salame di Milano
Salame Felino|Salame Felino|FELINO
Cacciatorino|Salame cacciatore
Strolghino|Strolghino
Fiocco|Fiocco di culatello
Violino di capra|Violino di capra
Lardo di Colonnata|Lardo di Colonnata
Salamella|Luganega|LUGANEGA
Wurstel di pollo|Hot dog
Kielbasa|Kielbasa
Salsiccia di Bra|Salsiccia di Bra
Cotechino|Cotechino
Testa in cassetta|Head cheese|SOPPRESSATA TOSCANA
Mortadella di Bologna|Mortadella di Bologna
Prosciutto di Praga|Prague ham
Bresaola della Valtellina|Bresaola della Valtellina
Pancetta arrotolata|Rolled pancetta|PANCETTA ARROTOLATA
Speck dell'Alto Adige|Südtiroler Speck
Salame ungherese|Hungarian salami
Fuet|Fuet
Sobrassada|Sobrassada
Prosciutto di cinghiale|Wild boar ham
Salame di cioccolato|Chocolate salami
''')

aggiungi('scarpe', '''
Scarpe da tennis|Tennis shoe
Scarpe da corsa|Running shoe|RUNNING
Scarpe da basket|Basketball shoe
Scarpe da trekking|Hiking shoe
Scarponi da sci|Ski boot
Scarpette da arrampicata|Climbing shoe
Scarpe da golf|Golf shoe
Scarpe da bowling|Bowling shoe
Scarpe da tip tap|Tap shoe
Mezze punte|Ballet shoe
Stivaletti|Ankle boot|TRONCHETTI
Stivali al ginocchio|Knee-high boot
Cuissardes|Thigh-high boots
Doc Martens|Dr. Martens
Vans|Vans
Air Jordan|Air Jordan|JORDAN
Air Force 1|Nike Air Force 1
Stan Smith|Adidas Stan Smith
Birkenstock|Birkenstock
Mocassini da barca|Boat shoe|SCARPE DA BARCA
Slip-on|Slip-on shoe
Mary Jane|Mary Jane (shoe)
Sabot|Sabot (shoe)
Geta|Geta (footwear)
Ciaspole|Snowshoe
Scarpe ortopediche|Orthopedic footwear
Scarpe con le luci|Light-up shoes
Pantofole a forma di animale|Novelty slipper
Calze|Sock|CALZINI
Plantare|Insert (shoes)
Calzascarpe|Shoehorn
''')

aggiungi('segnali', '''
Divieto di transito|No through traffic
Obbligo di svolta a destra|Turn right sign|SVOLTA A DESTRA
Doppia curva|Double bend sign
Strettoia|Road narrows sign
Discesa pericolosa|Steep hill sign
Salita ripida|Steep ascent sign
Incrocio|Intersection sign
Semaforo|Traffic signals ahead sign
Ciclisti|Cyclists sign|BICICLETTE
Pista ciclabile|Bicycle path sign
Zona pedonale|Pedestrian zone
Zona 30|30 km/h zone|ZONA TRENTA
Fine limite|End of speed limit
Divieto di inversione|No U-turn sign
Divieto di svolta|No left turn sign
Mezzi pesanti|No trucks sign|DIVIETO CAMION
Neve|Snow chains required|CATENE
Vento laterale|Crosswind sign
Sottopassaggio|Underpass sign
Galleria|Tunnel sign
Area pic-nic|Picnic area
Fermata autobus|Bus stop sign
Taxi|Taxi rank
Senso unico alternato|Single-lane road
Pedaggio|Toll sign
Telecamera|Speed camera sign
Uscita autostrada|Motorway exit
Ponte mobile|Movable bridge sign
Strada senza uscita|Dead end (street)|VICOLO CIECO
Cartello di inizio città|Town sign|INIZIO CENTRO ABITATO
''')

aggiungi('stadi', '''
Stadio San Nicola|Stadio San Nicola|SAN NICOLA
Stadio Luigi Ferraris|Stadio Luigi Ferraris|MARASSI
Stadio Olimpico Grande Torino|Stadio Olimpico Grande Torino|OLIMPICO DI TORINO
Gewiss Stadium|Gewiss Stadium|STADIO DI BERGAMO
Stadio Bentegodi|Stadio Marcantonio Bentegodi|BENTEGODI
Stamford Bridge|Stamford Bridge (stadium)
Etihad Stadium|City of Manchester Stadium|ETIHAD
Celtic Park|Celtic Park
Ibrox|Ibrox Stadium
Johan Cruijff Arena|Johan Cruyff Arena
Estádio da Luz|Estádio da Luz
Metropolitano|Metropolitano Stadium|WANDA METROPOLITANO
Mestalla|Mestalla Stadium
San Mamés|San Mamés Stadium (2013)
Olympiastadion|Olympiastadion (Berlin)|OLIMPICO DI BERLINO
Stadio Olimpico di Atene|Olympic Stadium (Athens)
Stadio Lusail|Lusail Stadium
Rose Bowl|Rose Bowl (stadium)
MetLife Stadium|MetLife Stadium
Yankee Stadium|Yankee Stadium
Fenway Park|Fenway Park
Stadio di Melbourne|Melbourne Cricket Ground
Stadio Morumbi|Estádio do Morumbi
Monumental|Estadio Monumental Antonio Vespucio Liberti
Centro Sportivo di Coverciano|Coverciano
Circuito di Monaco|Circuit de Monaco|MONTECARLO
Roland Garros|Stade Roland Garros
Silverstone|Silverstone Circuit
Imola|Imola Circuit
Mugello|Mugello Circuit
Foro Italico|Foro Italico
''')

aggiungi('misure', '''
Bilancia a piatti|Beam balance
Stadera|Steelyard balance
Termometro da cucina|Food thermometer
Igrometro|Hygrometer
Fonometro|Sound level meter
Luxmetro|Lux meter
Contagiri|Tachometer
Cronografo|Chronograph
Orologio atomico|Atomic clock
Righello pieghevole|Folding rule|METRO PIEGHEVOLE
Squadra|Set square
Micrometro|Micrometer (device)
Telemetro laser|Laser rangefinder
Tester|Multimeter|MULTIMETRO
Amperometro|Ammeter
Voltmetro|Voltmeter
Contatore Geiger|Geiger counter
Saturimetro|Pulse oximeter
Glucometro|Glucose meter
Bilancia pesa bambini|Baby scale
Misurino da cucina|Measuring spoon|CUCCHIAINO DOSATORE
Caraffa graduata|Measuring jug
Altimetro|Altimeter
Clinometro|Inclinometer
GPS|Global Positioning System
Teodolite|Theodolite
Rotella metrica|Surveyor's wheel
Ecoscandaglio|Echo sounder|SONAR
Orologio a pendolo|Pendulum clock
''')

aggiungi('castelli', '''
Castello di Neuschwanstein|Neuschwanstein Castle
Castello di Conwy|Conwy Castle
Castello di Warwick|Warwick Castle
Castello di Leeds|Leeds Castle
Castello di Glamis|Glamis Castle
Castello di Bodiam|Bodiam Castle
Castello di Blarney|Blarney Castle
Castello di Kilkenny|Kilkenny Castle
Castello di Peleș|Peleș Castle
Castello di Lichtenstein|Lichtenstein Castle
Castello di Eltz|Eltz Castle
Castello di Heidelberg|Heidelberg Castle
Castello di Chillon|Chillon Castle
Castello di Carcassonne|Cité de Carcassonne|CARCASSONNE
Castello di Chenonceau|Château de Chenonceau|CHENONCEAU
Castello di Segovia|Alcázar of Segovia|ALCAZAR
Castello di Bled|Bled Castle
Castello di Hunyad|Corvin Castle
Castello di Moszna|Moszna Castle
Castello di Matsumoto|Matsumoto Castle
Castello di Osaka|Osaka Castle
Castello di Rocca Calascio|Rocca Calascio
Castello di Fumone|Castello di Fumone
Castello di Torrechiara|Castello di Torrechiara
Castello di Brolio|Castello di Brolio
Castello di Ussel|Castello di Ussel
Castello di Sirmione|Rocca Scaligera (Sirmione)|SIRMIONE
Castello di Vigevano|Castello Visconteo (Vigevano)|VIGEVANO
Castello di Trani|Castello svevo di Trani
Castel Gandolfo|Apostolic Palace of Castel Gandolfo
''')

aggiungi('legumi', '''
Fagioli neri|Black turtle bean
Fagioli rossi|Kidney bean
Fagioli dall'occhio|Black-eyed pea
Fagioli di Lima|Lima bean
Fagioli mungo|Mung bean
Fagioli azuki|Adzuki bean
Cicerchia|Lathyrus sativus
Lenticchie rosse|Masoor dal
Lenticchie di Castelluccio|Lenticchia di Castelluccio di Norcia
Piselli secchi|Split pea
Riso basmati|Basmati
Riso integrale|Brown rice
Riso arborio|Arborio rice
Riso carnaroli|Carnaroli
Riso selvatico|Wild rice
Amaranto|Amaranth grain
Teff|Teff
Kamut|Khorasan wheat
Sesamo|Sesame
Chia|Salvia hispanica
Seitan|Wheat gluten (food)|SEITAN
Tempeh|Tempeh
Hummus|Hummus
Popcorn|Popcorn
Fiocchi d'avena|Rolled oats
Semola|Semolina
Farina|Flour
Crusca|Bran
Germe di grano|Wheat germ
Pasta e fagioli|Pasta e fagioli
''')

aggiungi('lunapark', '''
Mirabilandia|Mirabilandia (Italy)
Europa-Park|Europa-Park
Port Aventura|PortAventura Park
Disney World|Walt Disney World
Universal Studios|Universal Studios Hollywood
Prater|Wiener Riesenrad|PRATER
Coney Island|Coney Island
London Eye|London Eye
Tivoli|Tivoli Gardens
Efteling|Efteling
Leolandia|Leolandia
Acquapark|Water park|PARCO ACQUATICO
Scivolo d'acqua|Water slide
Bruco mela|Family roller coaster
Giostra a catene|Swing ride
Torre panoramica|Observation tower
Kart|Kart racing|GO-KART
Labirinto di specchi|Maze
Casa stregata|Haunted attraction
Pesca miracolosa|Fishing game
Martello della forza|High striker|FORZUTO
Macchinetta artiglio|Claw machine|PELUCHE
Flipper|Pinball
Biglietti|Ticket (admission)
Hot dog|Hot dog
Churros|Churro
Frittelle|Fritter
Lanterne|Lantern
Spettacolo pirotecnico|Fireworks|FUOCHI D'ARTIFICIO
Mascotte|Mascot
''')

aggiungi('aerei', '''
Airbus A380|Airbus A380
Airbus A320|Airbus A320 family
Boeing 737|Boeing 737
Boeing 787|Boeing 787 Dreamliner|DREAMLINER
Caccia|Fighter aircraft
F-35|Lockheed Martin F-35 Lightning II
Eurofighter|Eurofighter Typhoon
Frecce Tricolori|Frecce Tricolori
Spitfire|Supermarine Spitfire
Wright Flyer|Wright Flyer|AEREO DEI FRATELLI WRIGHT
Idrovolante|Floatplane
Aliante|Glider (sailplane)
Deltaplano|Hang gliding
Parapendio|Paragliding
Paracadute|Parachute
Mongolfiera|Hot air balloon
Dirigibile|Airship|ZEPPELIN
Elicottero|Helicopter
Drone|Unmanned aerial vehicle
Jet privato|Business jet
Canadair|Canadair CL-415
Aereo cargo|Cargo aircraft
Aereo di carta|Paper plane
Aquilone|Kite
Space Shuttle|Space Shuttle
Razzo|Rocket
Air Force One|Air Force One
Ultraleggero|Ultralight aviation
''')

aggiungi('fattoria', '''
Cavallo da tiro|Draft horse
Mucca da latte|Holstein Friesian|FRISONA
Chianina|Chianina
Maialino|Piglet
Cinghialetto|Wild boar
Pecora merinos|Merino
Montone|Ram (sheep)|ARIETE
Capra tibetana|Pashmina goat
Gallo cedrone|Western capercaillie
Fagiano|Common pheasant
Pernice|Grey partridge
Struzzo|Common ostrich
Emù|Emu
Cigno|Mute swan
Cane da guardia|Guard dog
Gatto di fattoria|Barn cat
Topo|House mouse
Rondine|Barn swallow
Passero|House sparrow
Lombrico|Earthworm
Ape|Western honey bee
Lumaca|Snail
Rana|Common frog
Trattore|Tractor
Fienile|Barn
Balla di fieno|Hay|FIENO
Uova|Egg as food|UOVO
Mungitura|Milking
Recinto|Fence
''')

aggiungi('console', '''
PlayStation 3|PlayStation 3
PlayStation Vita|PlayStation Vita|PS VITA
Xbox One|Xbox One
Xbox Series X|Xbox Series X and Series S
Nintendo 3DS|Nintendo 3DS
Game Boy Color|Game Boy Color
Wii U|Wii U
Virtual Boy|Virtual Boy
Sega Dreamcast|Dreamcast|DREAMCAST
Sega Saturn|Sega Saturn
Game Gear|Game Gear
Neo Geo|Neo Geo (system)
Atari Lynx|Atari Lynx
Amiga|Amiga 500
ZX Spectrum|ZX Spectrum
Game & Watch|Game & Watch
Nintendo Switch Lite|Nintendo Switch Lite
Oculus Quest|Meta Quest|META QUEST
Volante da gioco|Racing wheel
Pistola ottica|Light gun
Tappeto da ballo|Dance pad
Balance Board|Wii Balance Board
Kinect|Kinect
Cartuccia|ROM cartridge
Memory card|Memory card
PC da gaming|Gaming computer
Mouse|Computer mouse
Tastiera|Computer keyboard
Cuffie da gaming|Headset (audio)|CUFFIE
''')

aggiungi('ospedale', '''
Letto d'ospedale|Hospital bed
Sala operatoria|Operating theater
Chirurgo|Surgeon
Pediatra|Pediatrics
Ecografia|Medical ultrasound
TAC|CT scan
Elettrocardiogramma|Electrocardiography|ECG
Pacemaker|Artificial cardiac pacemaker
Polmone d'acciaio|Iron lung
Inalatore|Inhaler
Aerosol|Nebulizer
Termometro digitale|Thermometer
Garza|Gauze
Punti di sutura|Surgical suture
Tutore|Orthotics
Collare|Cervical collar
Ago|Hypodermic needle
Vaccino|Vaccine
Bende elastiche|Elastic bandage
Ghiaccio istantaneo|Ice pack
Farmacia|Pharmacy (shop)
Croce rossa|Emblems of the International Red Cross and Red Crescent Movement|CROCE ROSSA
Pronto soccorso|Emergency department
Mascherina di ossigeno|Oxygen mask
Bombola di ossigeno|Oxygen tank
Sangue|Blood donation|DONAZIONE DI SANGUE
Sedia del dentista|Dental chair
Trapano del dentista|Dental drill
Lettino|Examination table
''')

aggiungi('forme', '''
Semicerchio|Semicircle
Quadrifoglio|Quatrefoil
Triangolo equilatero|Equilateral triangle
Triangolo rettangolo|Right triangle
Decagono|Decagon
Ettagono|Heptagon
Ennagono|Nonagon
Dodecagono|Dodecagon
Ottaedro|Octahedron
Dodecaedro|Regular dodecahedron
Parallelepipedo|Cuboid
Piramide a base triangolare|Triangular bipyramid|BIPIRAMIDE
Emisfero|Hemisphere (geometry)
Ellissoide|Ellipsoid
Paraboloide|Paraboloid
Iperboloide|Hyperboloid
Nastro di Möbius|Möbius strip
Stella a cinque punte|Pentagram|PENTAGRAMMA
Stella di David|Star of David
Esagramma|Hexagram
Triangolo di Penrose|Penrose triangle
Frattale|Fractal
Fiocco di Koch|Koch snowflake
Tangram|Tangram
Spirale di Fibonacci|Golden spiral
Zig zag|Zigzag
Onda|Sine wave|SINUSOIDE
Infinito|Infinity symbol
Goccia|Drop (liquid)
Losanga|Lozenge
''')

aggiungi('halloween', '''
Dracula|Count Dracula
Vampiro con mantello|Cape|MANTELLO
Lanterna|Lantern
Ragno peloso|Tarantula
Topo|Rat
Gufo reale|Eurasian eagle-owl
Civetta|Little owl
Luna piena|Full moon
Nebbia|Fog
Albero spettrale|Dead tree|ALBERO SECCO
Castello|Castle
Candela nera|Black candle
Pozione|Potion
Sfera di cristallo|Crystal ball
Tarocchi|Tarot card
Tavola Ouija|Ouija|OUIJA
Bambola voodoo|Voodoo doll
Gargoyle|Gargoyle
Golem|Golem
Mostro di Loch Ness|Loch Ness Monster
Bigfoot|Bigfoot
Yeti|Yeti
Alieno|Extraterrestrial life|UFO
Trucco da zombie|Prosthetic makeup
Costume|Costume
Dolcetto o scherzetto|Trick-or-treating
Festa di Halloween|Halloween
Dia de los Muertos|Day of the Dead
Catrina|La Calavera Catrina
''')

aggiungi('palestra', '''
Leg press|Leg press
Lat machine|Lat pulldown
Panca inclinata|Incline bench press
Dischi|Weight plate
Corda navale|Battle rope
Box jump|Plyometrics
Sacco di sabbia|Sandbag
TRX|Suspension training
Rullo|Foam roller
Spalliera|Wall bars
Pertica|Rope climbing
Parallele|Parallel bars
Cavallo con maniglie|Pommel horse
Trave|Balance beam
Squat rack|Power rack
Smith machine|Smith machine
Crossfit|CrossFit
Zumba|Zumba
Aerobica|Aerobic exercise
Calisthenics|Calisthenics
Flessioni sulle braccia|Dip (exercise)|DIP
Affondi|Lunge (exercise)
Burpees|Burpee (exercise)
Jumping jacks|Jumping jack
Stretching|Stretching
Bilancia|Weighing scale
Integratori|Protein supplement|PROTEINE
Shaker|Shaker bottle
Guanti da palestra|Weightlifting gloves
Spogliatoio|Changing room
''')

aggiungi('laboratorio', '''
Spettroscopio|Spectroscope
Pinza|Tongs|PINZE
Treppiede|Tripod (laboratory)
Reticella|Wire gauze
Essiccatore|Desiccator
Distillatore|Distillation
Buretta|Burette
Pallone|Round-bottom flask
Imbuto separatore|Separatory funnel
Vetrino|Microscope slide
Cartina tornasole|Litmus|TORNASOLE
Agitatore magnetico|Magnetic stirrer
Autoclave|Autoclave
Cappa chimica|Fume hood
Guanti in lattice|Medical glove
Scheletro|Human skeleton
Modello del DNA|Nucleic acid double helix|DOPPIA ELICA
Microscopio elettronico|Electron microscope
Telescopio spaziale|Hubble Space Telescope|HUBBLE
Acceleratore di particelle|Large Hadron Collider|CERN
Laser|Laser
Bobina di Tesla|Tesla coil
Globo al plasma|Plasma globe
Pendolo di Newton|Newton's cradle
Generatore di Van de Graaff|Van de Graaff generator
Robot da laboratorio|Laboratory robotics
Cristalli|Crystal
Ghiaccio secco|Dry ice
Vulcano di bicarbonato|Chemical volcano
''')

aggiungi('snack', '''
Kinder Bueno|Kinder Bueno
Nutella B-ready|Nutella
Wafer|Wafer
Biscotti al cioccolato|Chocolate chip cookie
Oreo|Oreo
Brownie|Chocolate brownie
Merendina|Snack cake
Ghiaccioli|Ice pop
Chupa Chups|Chupa Chups
Mentos|Mentos
Tic Tac|Tic Tac
Haribo|Haribo
Smarties|Smarties
Toblerone|Toblerone
Ferrero Rocher|Ferrero Rocher
Baci Perugina|Baci Perugina
Pringles|Pringles
Cheetos|Cheetos
Doritos|Doritos
Patatine al formaggio|Cheese puffs
Crackers|Cracker (food)
Barretta proteica|Protein bar
Caramelle mou|Toffee
Caramelle frizzanti|Sour candy
Gelatine|Gumdrop
Cioccolato bianco|White chocolate
Cioccolato fondente|Dark chocolate
Uovo di Pasqua|Easter egg
Cioccolatini al liquore|Liqueur chocolate
''')

aggiungi('trucco', '''
Correttore|Concealer
Primer|Primer (cosmetics)
Terra abbronzante|Bronzer
Illuminante|Highlighter (cosmetics)
Matita labbra|Lip liner
Rossetto rosso|Red lipstick
Glitter|Glitter
Sopracciglia|Eyebrow
Matita sopracciglia|Eyebrow pencil
Ciglia|Eyelash
Unghie finte|Artificial nails
Ricostruzione unghie|Nail art
French manicure|French manicure
Pedicure|Pedicure
Ceretta|Waxing
Rasoio da donna|Razor
Spazzola per capelli|Hairbrush
Lacca|Hair spray
Gel per capelli|Hair gel
Tinta per capelli|Hair coloring|TINTA
Shampoo secco|Dry shampoo
Crema solare|Sunscreen
Autoabbronzante|Sunless tanning
Lampada abbronzante|Tanning bed|SOLARIUM
Bagnoschiuma|Shower gel
Sali da bagno|Bath salts
Bomba da bagno|Bath bomb
Specchio ingranditore|Magnifying mirror
Trucco teatrale|Theatrical makeup
Face painting|Face painting|TRUCCABIMBI
''')

aggiungi('savana', '''
Leone bianco|White lion
Elefante asiatico|Asian elephant
Rinoceronte bianco|White rhinoceros
Rinoceronte nero|Black rhinoceros
Giraffa reticolata|Reticulated giraffe
Zebra di Grévy|Grévy's zebra
Gnu striato|Blue wildebeest
Springbok|Springbok
Orice|Oryx
Eland|Common eland
Topi|Topi
Dik-dik|Dik-dik
Caracal|Caracal
Sciacallo|Black-backed jackal
Mangusta|Mongoose
Oritteropo|Aardvark
Pangolino|Pangolin
Istrice|Crested porcupine
Scimmia vervet|Vervet monkey
Bucero|Southern ground hornbill
Segretario|Secretarybird|SERPENTARIO
Aquila marziale|Martial eagle
Gru coronata|Grey crowned crane
Avvoltoio grifone|Griffon vulture
Termite|Termite
Baobab|Adansonia digitata
Acacia|Vachellia tortilis
Termitaio|Termite mound
Kilimangiaro|Mount Kilimanjaro
Serengeti|Serengeti
''')

aggiungi('campeggio', '''
Telo|Tarpaulin
Picchetti|Tent peg
Martello|Hammer
Thermos|Vacuum flask
Coltello|Knife
Grigliata|Grilling|GRIGLIA
Pentolino|Saucepan
Caffettiera da campo|Percolator
Lampada frontale|Headlamp
Radio|Radio receiver
Walkie talkie|Walkie-talkie
Kit di sopravvivenza|Survival kit
Fischietto|Whistle
Kayak|Kayak
Bicicletta|Mountain bike|MOUNTAIN BIKE
Funivia|Aerial tramway
Rifugio|Mountain hut
Sentiero|Trail
Cascata|Waterfall
Lago|Lake
Fiume|River
Stelle|Starry sky|CIELO STELLATO
Grilli|Cricket (insect)
Zanzara|Mosquito
Lucciole|Firefly
Scout|Scouting
Tenda canadese|Ridge tent
Tenda a igloo|Dome tent
Glamping|Glamping
Tenda indiana|Tipi
''')

aggiungi('cappelli', '''
Cappello alpino|Alpini|ALPINO
Cappello da poliziotto|Peaked cap|BERRETTO CON VISIERA
Cappello da marinaio|Sailor cap
Cappello da capitano|Captain's hat
Cappello da pescatore|Sou'wester
Cappello da jockey|Jockey cap
Kepì|Kepi
Colbacco da granatiere|Bearskin
Cappello da Babbo Natale|Santa hat
Cappello da mago|Wizard hat
Cappello da giullare|Jester's cap|BERRETTO A SONAGLI
Cappello di Robin Hood|Robin Hood hat
Cappello da safari|Pith helmet|CASCO COLONIALE
Stetson|Stetson
Trilby|Trilby
Borsalino|Borsalino
Pork pie|Pork pie hat
Cloche|Cloche hat
Cappello a tesa larga|Slouch hat
Fascia per capelli|Headband
Bandana|Bandana
Passamontagna|Balaclava (clothing)
Cuffia da nuoto|Swim cap
Cuffia della doccia|Shower cap
Paraorecchie|Earmuffs
Casco da bici|Bicycle helmet
Casco da pompiere|Firefighter's helmet
Elmo vichingo|Viking helmet|ELMO CORNUTO
Kippah|Kippah
Velo|Veil
''')

aggiungi('elettro', '''
Bistecchiera|Contact grill|PIASTRA
Tostiera|Sandwich toaster
Macchina per waffle|Waffle iron
Gelatiera|Ice cream maker
Yogurtiera|Yogurt maker
Pentola a pressione|Pressure cooker
Cuociriso|Rice cooker
Slow cooker|Slow cooker
Friggitrice|Deep fryer
Centrifuga|Juicer|ESTRATTORE
Tritatutto|Food processor
Mixer a immersione|Immersion blender|MINIPIMER
Affettatrice|Meat slicer
Macinacaffè|Coffee grinder
Cantinetta|Wine cellar|FRIGO PER IL VINO
Termoventilatore|Fan heater
Termosifone|Radiator (heating)|RADIATORE
Scaldabagno|Water heating|BOILER
Lavasciuga|Combo washer dryer
Ferro con caldaia|Steam iron
Scopa elettrica|Electric broom
Lavapavimenti|Floor scrubber
Purificatore d'aria|Air purifier
Umidificatore|Humidifier
Radiosveglia|Clock radio
Rasoio elettrico|Electric razor
Spazzolino elettrico|Electric toothbrush
Macchina per popcorn|Popcorn machine
Fontana di cioccolato|Chocolate fountain
''')

aggiungi('giardino', '''
Tagliasiepi|Hedge trimmer
Decespugliatore|String trimmer
Soffiatore|Leaf blower
Zappa|Hoe (tool)
Vanga|Spade
Forca|Pitchfork
Seminatrice|Seed drill
Compostiera|Compost
Orto|Kitchen garden
Pomodori|Tomato
Girasoli|Common sunflower|GIRASOLE
Rose|Rose
Prato|Lawn
Aiuola|Flower garden
Vialetto|Footpath
Pergolato|Pergola
Fontanella per uccelli|Bird bath
Mangiatoia|Bird feeder
Casetta per uccelli|Nest box
Vasca dei pesci|Fish pond
Sedia a sdraio|Deckchair
Tavolo da giardino|Garden furniture
Lanterne da giardino|Garden lighting
Fuoco da campo|Fire pit
Forno a legna|Wood-fired oven
Pozzo|Water well
Cancello|Gate
Cuccia|Doghouse
Giostra a molla|Spring rider
Castello gonfiabile|Inflatable castle
''')

aggiungi('mobili', '''
Libreria a muro|Wall unit
Vetrina|Display case
Tavolo da pranzo|Dining room
Isola da cucina|Kitchen island
Sedia pieghevole|Folding chair
Chaise longue|Chaise longue
Ottomana|Ottoman (furniture)
Futon|Futon
Letto matrimoniale|Bed size|LETTO A DUE PIAZZE
Testiera|Headboard (furniture)
Baldacchino|Canopy bed
Paravento|Folding screen
Scarpiera|Shoe organizer
Appendiabiti|Clothes hanger|GRUCCIA
Portaombrelli|Umbrella stand
Specchio a figura intera|Cheval glass
Armadio a muro|Closet
Cabina armadio|Walk-in closet
Seggiolone|High chair
Box per bambini|Playpen
Fasciatoio|Changing table
Secrétaire|Secretary desk
Cassapanca|Blanket box
Mobile TV|Entertainment center
Poltrona reclinabile|Recliner
Sacco|Bean bag chair|POUF A SACCO
Divano angolare|Sectional sofa
Bancone|Bar counter
Sgabello da bar|Bar stool
Tavolo da biliardo|Billiard table
''')

aggiungi('spiaggia', '''
Cabina|Beach hut
Lettino|Sunlounger
Pallanuoto|Water polo
Beach volley|Beach volleyball
Frisbee|Flying disc
Aquilone|Kite
Gonfiabile a forma di fenicottero|Pool float|CIAMBELLA
Kitesurf|Kitesurfing
Windsurf|Windsurfing
Moto d'acqua|Personal watercraft
Banana boat|Banana boat (ride)
Paddle|Standup paddleboarding|SUP
Barca a vela|Sailing ship
Gabbiano|Gull
Granchio|Crab
Medusa|Jellyfish
Alghe|Seaweed
Scoglio|Rock (geology)
Duna|Dune
Pontile|Pier
Molo|Breakwater (structure)
Chiringuito|Beach bar
Spiaggia libera|Beach
Pallone gonfiabile|Inflatable
Doccia|Shower
Abbronzatura|Sun tanning
Telo da mare|Beach towel
Bagnasciuga|Shore
Tramonto|Sunset
Tartaruga marina|Sea turtle
''')

aggiungi('colazione', '''
Ciambellone|Bundt cake
Crostata|Crostata
Torta di mele|Apple pie
Sfogliatella|Sfogliatella
Bombolone|Bomboloni
Maritozzo|Maritozzo
Cannolo|Cannoli
Brioche col tuppo|Brioche
Granita con brioche|Granita
Latte macchiato|Latte macchiato
Caffè americano|Caffè Americano
Caffellatte|Caffè latte
Orzo|Barley tea
Ginseng|Ginseng
Spremuta di pompelmo|Grapefruit juice
Frullato|Smoothie
Macedonia|Fruit salad
Uovo alla coque|Boiled egg|UOVO SODO
Omelette|Omelette
Uova alla Benedict|Eggs Benedict
Salsiccia|Sausage
Fagioli in salsa|Baked beans
Colazione inglese|Full breakfast
Toast francese|French toast
Bircher|Bircher muesli
Fette di pane e burro|Bread and butter|PANE E BURRO
Toast prosciutto e formaggio|Ham and cheese sandwich
Ciambella glassata|Glazed doughnut
Frittelle|Fritter
Churros|Churro
''')

aggiungi('fastfood', '''
Chicken burger|Chicken sandwich
Big Mac|Big Mac
Whopper|Whopper
Happy Meal|Happy Meal
McFlurry|McFlurry
Panino con la porchetta|Porchetta
Panino col lampredotto|Lampredotto
Pizza al taglio|Pizza al taglio
Calzone|Calzone
Focaccia|Focaccia
Tramezzino|Tramezzino
Toast|Toast sandwich
Wrap|Wrap (food)
Gyros|Gyros
Shawarma|Shawarma
Pita|Pita
Ramen|Ramen
Noodles|Noodle
Involtini primavera|Spring roll
Ravioli al vapore|Jiaozi|DUMPLING
Bao|Baozi
Corn dog|Corn dog
Bagel|Bagel
Pretzel|Pretzel
Sundae|Sundae
Frappuccino|Frappuccino
Bubble tea|Bubble tea
Patatine dolci|Sweet potato fries
Salsa barbecue|Barbecue sauce
Coleslaw|Coleslaw
''')

aggiungi('grattacieli', '''
Torre Eiffel|Eiffel Tower
Big Ben|Big Ben
Colosseo|Colosseum
Partenone|Parthenon
Torre di Londra|Tower of London
Casa Bianca|White House
Campidoglio|United States Capitol
Pentagono|The Pentagon
Cremlino|Moscow Kremlin
Taj Mahal|Taj Mahal
Petronas|Petronas Towers
Torre Agbar|Torre Glòries|TORRE AGBAR
Louvre|Louvre Pyramid|PIRAMIDE DEL LOUVRE
Centre Pompidou|Centre Pompidou
Torre di Tokyo|Tokyo Tower
Oriental Pearl Tower|Oriental Pearl Tower
Jin Mao|Jin Mao Tower
Torre Isozaki|Allianz Tower (Milan)|ALLIANZ TOWER
Torre Hadid|Generali Tower|GENERALI TOWER
Grattacielo Intesa Sanpaolo|Intesa Sanpaolo Skyscraper
Mole Antonelliana|Mole Antonelliana
Torre Littoria|Torre Littoria
Torre Velasca|Torre Velasca
Walkie-Talkie|20 Fenchurch Street
Elbphilharmonie|Elbphilharmonie
Museo del Futuro|Museum of the Future
Torre di Dubai Frame|Dubai Frame
Kingdom Centre|Kingdom Centre
Torre CCTV|CCTV Headquarters
''')

aggiungi('natale', '''
Babbo Natale sulla slitta|Santa's sleigh|SLITTA DI BABBO NATALE
Rudolph|Rudolph the Red-Nosed Reindeer|RENNA RUDOLPH
Re Magi|Biblical Magi|MAGI
Gesù Bambino|Christ Child
Stella cometa|Comet
Puntale|Christmas tree topper
Fiocco di neve|Snowflake
Pigna|Conifer cone
Biscotti di Natale|Christmas cookie
Tronchetto|Yule log (cake)
Pudding|Christmas pudding
Zampone e lenticchie|Zampone
Tombola di Natale|Tombola (game)
Lettera a Babbo Natale|Letter to Santa Claus
Carta regalo|Gift wrapping
Fiocco|Bow (decoration)
Cappello di Babbo Natale|Santa suit
Maglione natalizio|Christmas jumper
Coro natalizio|Christmas carol
Zampognaro|Zampogna|ZAMPOGNA
Ceppo|Yule log
Camino|Fireplace
Neve finta|Artificial snow
Palla di vetro con la neve|Snow globe
Albero di Natale di Rockefeller|Rockefeller Center Christmas Tree
Christmas market|Christkindlmarkt
Pacchi|Gift
Cenone|Christmas dinner
Tacchino ripieno|Stuffed turkey|TACCHINO
Spumante|Sparkling wine
''')

aggiungi('neve', '''
Pista da sci|Piste
Snowpark|Terrain park
Salto con gli sci|Ski jumping
Biathlon|Biathlon
Curling|Curling
Hockey su ghiaccio|Ice hockey
Pattinaggio|Figure skating
Slitta trainata dai cani|Dog sled
Sci d'alpinismo|Ski touring
Maestro di sci|Ski school
Occhiali da sci|Snow goggles|MASCHERINA
Tuta da sci|Ski suit
Doposci|Après-ski boot
Pista di pattinaggio|Ice rink
Ghiacciaio|Glacier
Vetta|Summit|CIMA
Dolomiti|Dolomites
Cervino|Matterhorn
Monte Bianco|Mont Blanc
Cortina|Cortina d'Ampezzo
Rifugio di montagna|Mountain hut
Stalagmite di ghiaccio|Ice stalagmite
Neve fresca|Powder snow
Tempesta di neve|Blizzard
Spazzaneve a turbina|Snowblower
Pale da neve|Snow shovel
Catene da neve|Snow chains
Cane San Bernardo|St. Bernard (dog)|SAN BERNARDO
Pinguino|Penguin
''')

aggiungi('strada', '''
Semaforo pedonale|Pedestrian crossing|OMINO VERDE
Lampione a gas|Gas lighting
Pista|Bicycle path
Passaggio a livello|Level crossing
Casello autostradale|Toll plaza
Autogrill|Autogrill
Cartellone pubblicitario|Billboard
Insegna|Signage
Bancarella|Market stall
Chiosco|Kiosk
Panetteria|Bakery
Farmacia|Pharmacy (shop)
Tabaccheria|Tobacconist
Bar|Café
Gelateria|Ice cream parlor
Pizzeria|Pizzeria
Piazza|Town square
Fontana pubblica|Fountain
Statua|Statue
Monumento ai caduti|War memorial
Vicolo|Alley
Portici|Portico
Ciottoli|Cobblestone|SAMPIETRINI
Asfalto|Asphalt concrete
Buca|Pothole
Tombino aperto|Storm drain
Bicicletta|Bicycle
Scooter elettrico|Electric kick scooter|MONOPATTINO ELETTRICO
Tram|Tram
Taxi|Taxicab
''')

aggiungi('bagno', '''
Box doccia|Shower door
Soffione|Shower head
Rubinetto|Tap (valve)
Scarico|Drain (plumbing)
Mensola|Shelf (storage)
Portasapone|Soap dish
Dispenser di sapone|Soap dispenser
Bicchiere per spazzolini|Toothbrush holder
Scopino|Toilet brush
Cesto della biancheria|Laundry basket
Termoarredo|Towel warmer|SCALDASALVIETTE
Tenda della doccia|Shower curtain
Cuffia per la doccia|Shower cap
Bagnoschiuma|Shower gel
Balsamo|Hair conditioner
Crema per il corpo|Lotion
Pinzette|Tweezers
Specchio con luci|Vanity mirror
Bilancia elettronica|Bathroom scale
Lavatrice|Washing machine
Detersivo|Laundry detergent
Candeggina|Bleach
Ammorbidente|Fabric softener
Assorbenti|Sanitary napkin
Pannolini|Diaper
Vasino|Potty chair
Bagno turco|Steam room
Idromassaggio|Hot tub|JACUZZI
Sauna|Sauna
''')

aggiungi('cavalli', '''
Puledro|Foal
Cavallo selvaggio|Feral horse
Pony Welsh|Welsh Pony and Cob
Connemara|Connemara pony
Cavallo frisone|Friesian horse
Morgan|Morgan horse
Tennessee Walker|Tennessee Walking Horse
Standardbred|Standardbred
Purosangue arabo grigio|Gray (horse)|GRIGIO
Cavallo nero|Black (horse)|MORELLO
Baio|Bay (horse)
Sauro|Chestnut (horse)
Pomellato|Dapple gray|ARDESIATO
Bardigiano|Bardigiano
Avelignese|Haflinger
Cavallo sardo|Sardinian Anglo-Arab
Cavallino della Giara|Giara horse
Esperia|Esperia pony
Cavallo del Ventasso|Ventasso horse
Cavallo andaluso bianco|Lipizzan
Mongolo|Mongolian horse
Cavallo di Przewalski|Przewalski's horse
Zebroide|Zebroid
Bardotto|Hinny
Sella|Saddle
Briglia|Bridle
Ferro di cavallo|Horseshoe
Staffe|Stirrup
Galoppo|Canter and gallop
Dressage|Dressage
''')

aggiungi('gatti', '''
Gatto nero|Black cat
Gatto tigrato|Tabby cat
Gatto calico|Calico cat|TRICOLORE
Gatto rosso|Ginger cat|ROSSO
Gatto bianco|White cat
Gatto tuxedo|Tuxedo cat|GATTO IN FRAC
American Shorthair|American Shorthair
Chartreux|Chartreux
Korat|Korat
Balinese|Balinese cat
Himalayano|Himalayan cat
Peterbald|Peterbald
Somalo|Somali cat
Ocicat|Ocicat
Egyptian Mau|Egyptian Mau|MAU EGIZIANO
Snowshoe|Snowshoe cat
Toyger|Toyger
LaPerm|LaPerm
Ragamuffin|Ragamuffin cat
Singapura|Singapura cat
Gatto di Pallas|Pallas's cat|MANUL
Gattopardo|Serval
Ocelot|Ocelot|OCELOTTO
Puma|Cougar
Giaguaro|Jaguar
Tigre|Tiger
Pantera nera|Black panther
Gattino|Kitten|MICIO
Gatto delle sabbie|Sand cat
''')

aggiungi('scuola', '''
Aula|Classroom
Cattedra|Teacher's desk
Registro|School register
Pagella|Report card
Libro di testo|Textbook
Atlante|Atlas
Lavagna interattiva|Interactive whiteboard|LIM
Proiettore|Video projector
Gessetti colorati|Sidewalk chalk
Cancellino|Blackboard eraser
Campanella|School bell
Merenda|Snack
Scuolabus|School bus
Palestra|Gymnasium
Banco di scuola|School desk
Grembiule|Smock-frock
Uniforme|School uniform
Penna stilografica|Fountain pen
Calamaio|Inkwell
Penna a sfera|Ballpoint pen
Matita colorata|Colored pencil
Acquerelli|Watercolor painting
Pennello|Paintbrush
Plastilina|Plasticine
Pastelli a cera|Crayon
Album da disegno|Sketchbook
Righello flessibile|Flexible ruler
Perforatrice|Hole punch|BUCATRICE
Etichette|Label
Pallottoliere|Abacus
''')

aggiungi('tavolo', '''
Scala quaranta|Scala 40
Briscola|Briscola
Scopa|Scopa
Burraco|Burraco
Solitario|Patience (game)
Black jack|Blackjack
Rubamazzetto|Rubamazzo
Machiavelli|Rummy|RAMINO
Tarocchi|Tarot card games
Mazzo di carte francesi|French-suited playing cards
Asso di picche|Ace of spades
Jolly|Joker (playing card)
Fiches|Casino token
Tavolo verde|Gaming table
Clessidra|Hourglass
Pedine|Game piece
Scacchiera|Chessboard
Re degli scacchi|King (chess)
Cavallo degli scacchi|Knight (chess)
Regina degli scacchi|Queen (chess)
Labirinto magico|Labyrinth (board game)
Catan|Catan|COLONI DI CATAN
Carcassonne|Carcassonne (board game)
Dixit|Dixit (board game)
Pictionary|Pictionary
Taboo|Taboo (game)
Trivial Pursuit|Trivial Pursuit
Exploding Kittens|Exploding Kittens
Dobble|Dobble
Lupus in fabula|Mafia (party game)
Monopoly Deal|Monopoly Deal
Sudoku|Sudoku
Cruciverba|Crossword
''')

aggiungi('bosco', '''
Muflone|Mouflon
Gatto selvatico|European wildcat
Ermellino|Stoat
Topo selvatico|Wood mouse
Scoiattolo grigio|Eastern gray squirrel
Driomio|Forest dormouse
Allocco|Tawny owl
Barbagianni|Barn owl
Picchio verde|European green woodpecker
Picchio rosso|Great spotted woodpecker
Cinciallegra|Great tit
Fringuello|Common chaffinch
Merlo|Common blackbird
Tordo|Song thrush
Fagiano di monte|Black grouse
Astore|Northern goshawk
Poiana|Common buzzard
Aquila reale|Golden eagle
Rospo|Common toad
Vipera|Vipera aspis
Biscia|Grass snake
Cervo volante|Stag beetle
Formica rossa|Formica rufa
Coccinella|Coccinellidae
Lucciola|Firefly
Ragno|Spider
Orso marsicano|Marsican brown bear
Lupo appenninico|Italian wolf
Fungo porcino|Boletus edulis
Pigne|Pine cone
''')

aggiungi('sportivi', '''
Fernando Alonso|Fernando Alonso|ALONSO
Sebastian Vettel|Sebastian Vettel|VETTEL
Niki Lauda|Niki Lauda|LAUDA
Giacomo Agostini|Giacomo Agostini|AGOSTINI
Max Biaggi|Max Biaggi|BIAGGI
Lorenzo Musetti|Lorenzo Musetti|MUSETTI
Matteo Berrettini|Matteo Berrettini|BERRETTINI
Jasmine Paolini|Jasmine Paolini|PAOLINI
Flavia Pennetta|Flavia Pennetta|PENNETTA
Andre Agassi|Andre Agassi|AGASSI
Pete Sampras|Pete Sampras|SAMPRAS
Carl Lewis|Carl Lewis|LEWIS
Pietro Mennea|Pietro Mennea|MENNEA
Gregorio Paltrinieri|Gregorio Paltrinieri|PALTRINIERI
Thomas Ceccon|Thomas Ceccon|CECCON
Valentina Vezzali|Valentina Vezzali|VEZZALI
Deborah Compagnoni|Deborah Compagnoni|COMPAGNONI
Federica Brignone|Federica Brignone|BRIGNONE
Arianna Fontana|Arianna Fontana|FONTANA
Carolina Kostner|Carolina Kostner|KOSTNER
Vincenzo Nibali|Vincenzo Nibali|NIBALI
Fausto Coppi|Fausto Coppi|COPPI
Eddy Merckx|Eddy Merckx|MERCKX
Shaquille O'Neal|Shaquille O'Neal|SHAQ
Magic Johnson|Magic Johnson
Giannis Antetokounmpo|Giannis Antetokounmpo|GIANNIS
Paola Egonu|Paola Egonu|EGONU
Wayne Gretzky|Wayne Gretzky|GRETZKY
Conor McGregor|Conor McGregor|MCGREGOR
Tom Brady|Tom Brady|BRADY
Lindsey Vonn|Lindsey Vonn|VONN
''')

aggiungi('cantanti', '''
Justin Timberlake|Justin Timberlake
Britney Spears|Britney Spears
Christina Aguilera|Christina Aguilera
Jennifer Lopez|Jennifer Lopez|J.LO
Mariah Carey|Mariah Carey
Whitney Houston|Whitney Houston
Celine Dion|Celine Dion
Sia|Sia (musician)
Shawn Mendes|Shawn Mendes
Camila Cabello|Camila Cabello
Lana Del Rey|Lana Del Rey
Doja Cat|Doja Cat
Nicki Minaj|Nicki Minaj
Cardi B|Cardi B
Travis Scott|Travis Scott
Kendrick Lamar|Kendrick Lamar
Jay-Z|Jay-Z
50 Cent|50 Cent
Pharrell Williams|Pharrell Williams
Lewis Capaldi|Lewis Capaldi
Sam Smith|Sam Smith
Avicii|Avicii
David Guetta|David Guetta
Calvin Harris|Calvin Harris
Martin Garrix|Martin Garrix
J Balvin|J Balvin
Rosalía|Rosalía
Karol G|Karol G
Daddy Yankee|Daddy Yankee
Mick Jagger|Mick Jagger
Paul McCartney|Paul McCartney
John Lennon|John Lennon
Bono|Bono
Kurt Cobain|Kurt Cobain
''')

aggiungi('mitologia', '''
Persefone|Persephone|PROSERPINA
Demetra|Demeter|CERERE
Estia|Hestia|VESTA
Eros|Eros|CUPIDO
Nike|Nike (mythology)|VITTORIA
Pan|Pan (god)|FAUNO
Crono|Cronus|SATURNO
Gea|Gaia|TERRA
Urano|Uranus (mythology)
Atlante|Atlas (mythology)
Perseo|Perseus
Teseo|Theseus
Giasone|Jason
Icaro|Icarus
Dedalo|Daedalus
Orfeo|Orpheus
Narciso|Narcissus (mythology)
Pandora|Pandora
Elena di Troia|Helen of Troy
Idra|Lernaean Hydra
Chimera|Chimera (mythology)
Grifone|Griffin
Sfinge|Sphinx
Arpia|Harpy
Satiro|Satyr
Ninfa|Nymph
Loki|Loki
Freya|Freyja
Valchiria|Valkyrie
Iside|Isis
Osiride|Osiris
Horus|Horus
''')

aggiungi('metalli', '''
Nichel|Nickel
Cromo|Chromium
Cobalto|Cobalt
Magnesio|Magnesium
Litio|Lithium
Uranio|Uranium
Tungsteno|Tungsten
Silicio|Silicon
Zolfo|Sulfur
Grafite|Graphite
Ghisa|Cast iron
Acciaio inox|Stainless steel
Ferro battuto|Wrought iron
Ruggine|Rust
Elio|Helium
Ossigeno|Oxygen
Idrogeno|Hydrogen
Azoto|Nitrogen
Neon|Neon
Carbonio|Carbon
Calcio|Calcium
Sodio|Sodium
Potassio|Potassium
Fosforo|Phosphorus
Iodio|Iodine
Polistirolo|Polystyrene
Gommapiuma|Foam rubber
Nylon|Nylon
Velluto|Velvet
Lino|Linen
Juta|Jute
Bambù|Bamboo
''')

aggiungi('meteo', '''
Sole|Sun
Pioggia|Rain
Temporale|Thunderstorm
Nuvole|Cloud|NUVOLA
Vento|Wind
Nevischio|Sleet
Gelo|Frost
Ghiaccio|Ice
Caldo torrido|Heat wave|ONDATA DI CALORE
Afa|Humidity|UMIDITÀ
Cielo sereno|Clear sky
Arcobaleno doppio|Double rainbow
Iridescenza|Cloud iridescence
Nubi lenticolari|Lenticular cloud
Nube a mammelle|Mammatus cloud
Fulmine globulare|Ball lightning
Fuochi di Sant'Elmo|St. Elmo's fire
Tifone|Typhoon
Monsone|Monsoon
Scirocco|Sirocco
Bora|Bora (wind)
Mistral|Mistral (wind)
Nebbia in Val Padana|Tule fog
Ciclone|Cyclone
Polvere del Sahara|Saharan dust
Termometro|Thermometer
Barometro|Barometer
Banderuola|Weather vane
Meteorologo|Meteorology
Previsioni del tempo|Weather forecasting
''')

aggiungi('barche', '''
Barca a remi|Rowing boat
Peschereccio a strascico|Trawler
Nave pirata|Pirate ship
Caravella|Caravel
Nave vichinga|Viking ships
Veliero|Sailing ship
Clipper|Clipper
Corazzata|Battleship
Cacciatorpediniere|Destroyer
Fregata|Frigate
Motovedetta|Patrol boat
Nave scuola|Training ship
Aliscafo|Hydrofoil
Chiatta|Barge
Houseboat|Houseboat
Sampan|Sampan
Dhow|Dhow
Feluca|Felucca
Piroga|Dugout canoe
Canoa canadese|Canoe
Gozzo|Gozzo
Pattino|Pattino
Barca dei pescatori|Fishing vessel
Nave oceanografica|Research vessel
Batiscafo|Bathyscaphe
Mayflower|Mayflower
Santa Maria|Santa María (ship)
Queen Mary 2|Queen Mary 2
Bucintoro|Bucentaur
Nave ospedale|Hospital ship
''')

aggiungi('calciatori', '''
Antoine Griezmann|Antoine Griezmann|GRIEZMANN
Karim Benzema|Karim Benzema|BENZEMA
Sergio Ramos|Sergio Ramos|RAMOS
Xavi|Xavi
Sergio Busquets|Sergio Busquets|BUSQUETS
Gerard Piqué|Gerard Piqué|PIQUÉ
Thierry Henry|Thierry Henry|HENRY
Wayne Rooney|Wayne Rooney|ROONEY
Steven Gerrard|Steven Gerrard|GERRARD
Frank Lampard|Frank Lampard|LAMPARD
Harry Kane|Harry Kane|KANE
Virgil van Dijk|Virgil van Dijk|VAN DIJK
Manuel Neuer|Manuel Neuer|NEUER
Thomas Müller|Thomas Müller|MÜLLER
Gareth Bale|Gareth Bale|BALE
Eden Hazard|Eden Hazard|HAZARD
Paulo Dybala|Paulo Dybala|DYBALA
Ángel Di María|Ángel Di María|DI MARIA
Gonzalo Higuaín|Gonzalo Higuaín|HIGUAIN
Mario Balotelli|Mario Balotelli|BALOTELLI
Lorenzo Insigne|Lorenzo Insigne|INSIGNE
Federico Chiesa|Federico Chiesa|CHIESA
Marco Verratti|Marco Verratti|VERRATTI
Leonardo Bonucci|Leonardo Bonucci|BONUCCI
Giorgio Chiellini|Giorgio Chiellini|CHIELLINI
Khvicha Kvaratskhelia|Khvicha Kvaratskhelia|KVARA
Victor Osimhen|Victor Osimhen|OSIMHEN
Alessandro Nesta|Alessandro Nesta|NESTA
Filippo Inzaghi|Filippo Inzaghi|INZAGHI
Andriy Shevchenko|Andriy Shevchenko|SHEVCHENKO
Ronaldo il Fenomeno|Ronaldo (Brazilian footballer)|FENOMENO
Johan Cruijff|Johan Cruyff|CRUIJFF
''')

aggiungi('cocktail', '''
Aperol|Aperol
Campari|Campari
Vermouth|Vermouth
Bitter|Bitters
Daiquiri alla fragola|Strawberry daiquiri|FROZEN
Paloma|Paloma (cocktail)
Spritz Campari|Campari Spritz
Sbagliato|Negroni sbagliato
Analcolico|Mocktail|MOCKTAIL
Cosmopolitan|Cosmopolitan (cocktail)
Tom Collins|Tom Collins
Gin fizz|Gin fizz
Sidecar|Sidecar (cocktail)
Pisco sour|Pisco sour
Zombie|Zombie (cocktail)
Blue lagoon|Blue Lagoon (cocktail)
Espresso martini|Espresso martini
Mai tai|Mai Tai
Mint julep|Mint julep
Dark 'n' Stormy|Dark 'n' Stormy
Sazerac|Sazerac
Hemingway|Hemingway daiquiri
Kir royal|Kir (cocktail)
Grasshopper|Grasshopper (cocktail)
Godfather|Godfather (cocktail)
Shaker|Cocktail shaker
Shottino|Shot glass|SHOT
Ghiaccio tritato|Crushed ice
Ombrellino da cocktail|Cocktail umbrella
''')

aggiungi('edifici', '''
Grattacielo a vetri|Glass facade
Casa a schiera|Terraced house
Villetta|Detached house|VILLETTA
Baracca|Shack
Rifugio|Mountain hut
Fattoria|Farmhouse
Masseria|Masseria (farmhouse)
Cascina|Cascina (farmhouse)
Cattedrale|Cathedral
Basilica|Basilica
Campanile|Bell tower
Sinagoga|Synagogue
Convento|Convent
Abbazia|Abbey
Monastero|Monastery
Torre di guardia|Watchtower
Fortezza|Fortification
Bunker|Bunker
Caserma dei pompieri|Fire station
Commissariato|Police station
Ufficio postale|Post office
Banca|Bank
Municipio|City hall|COMUNE
Tribunale|Courthouse
Carcere|Prison|PRIGIONE
Università|University
Cinema|Movie theater
Albergo|Hotel
Ristorante|Restaurant
Centro commerciale|Shopping mall
Grattacielo residenziale|Residential skyscraper
Faro rosso|Lighthouse
''')

aggiungi('attori', '''
Natalie Portman|Natalie Portman
Anne Hathaway|Anne Hathaway
Nicole Kidman|Nicole Kidman
Cameron Diaz|Cameron Diaz
Sandra Bullock|Sandra Bullock
Emma Stone|Emma Stone
Gal Gadot|Gal Gadot
Chris Hemsworth|Chris Hemsworth
Chris Evans|Chris Evans (actor)
Chris Pratt|Chris Pratt
Hugh Jackman|Hugh Jackman
Matt Damon|Matt Damon
George Clooney|George Clooney
Denzel Washington|Denzel Washington
Samuel L. Jackson|Samuel L. Jackson
Arnold Schwarzenegger|Arnold Schwarzenegger|SCHWARZENEGGER
Sylvester Stallone|Sylvester Stallone|STALLONE
Bruce Willis|Bruce Willis
Harrison Ford|Harrison Ford
Jack Nicholson|Jack Nicholson
Christian Bale|Christian Bale
Cillian Murphy|Cillian Murphy
Pedro Pascal|Pedro Pascal
Benedict Cumberbatch|Benedict Cumberbatch
Tom Hardy|Tom Hardy
Jason Momoa|Jason Momoa
Vin Diesel|Vin Diesel
Jennifer Aniston|Jennifer Aniston
Audrey Hepburn|Audrey Hepburn
Marcello Mastroianni|Marcello Mastroianni
Alessandro Gassmann|Alessandro Gassmann|GASSMANN
Totò|Totò
''')

aggiungi('pane', '''
Pane a lievito madre|Sourdough|PANE CASERECCIO
Pane integrale|Whole wheat bread
Pane nero|Pumpernickel
Pane ai cereali|Multigrain bread
Rosetta|Kaiser roll
Pane di Altamura|Pane di Altamura
Pane toscano|Tuscan bread|PANE SCIAPO
Coppia ferrarese|Coppia ferrarese
Tigella|Tigella
Crescentina|Gnocco fritto
Panzerotto|Panzerotti
Pizza bianca|Pizza bianca
Schiacciata|Schiacciata
Focaccia di Recco|Focaccia di Recco
Puccia|Puccia
Panino al latte|Milk bread
Pan brioche|Brioche
Pan bauletto|Pullman loaf
Pane arabo|Khubz
Lavash|Lavash
Injera|Injera
Arepa|Arepa
Challah|Challah
Pane di mais|Cornbread
Hot cross bun|Hot cross bun
Grissino torinese|Grissini
Treccia|Braided bread
Pane carasau|Pane carasau
Pane fritto|Fry bread
''')

aggiungi('cucina', '''
Schiumarola|Skimmer (cooking)
Pinza per spaghetti|Pasta fork
Colapasta|Colander
Teglia|Sheet pan
Stampo per torte|Springform pan
Tortiera|Cake pan
Sac à poche|Pastry bag
Spatola in silicone|Spatula
Pennello da cucina|Pastry brush
Bilancina|Kitchen scale
Timer|Kitchen timer
Termometro da forno|Oven thermometer
Coltello da pane|Bread knife
Mannaia|Cleaver
Affilacoltelli|Knife sharpener
Forbici da cucina|Kitchen scissors
Spremiaglio|Garlic press
Mandolina|Mandoline
Spiralizzatore|Spiralizer
Pentolino|Saucepan
Casseruola|Casserole
Tegame|Sauté pan
Bistecchiera|Griddle
Crêpiera|Crêpe pan
Vaporiera|Food steamer
Pirofila|Baking dish
Barattolo|Jar
Contenitore ermetico|Food storage container
Pellicola|Plastic wrap|PELLICOLA TRASPARENTE
Carta stagnola|Aluminium foil|CARTA ALLUMINIO
''')

aggiungi('cantantiit', '''
Renato Zero|Renato Zero
Claudio Baglioni|Claudio Baglioni|BAGLIONI
Antonello Venditti|Antonello Venditti|VENDITTI
Francesco De Gregori|Francesco De Gregori|DE GREGORI
Lucio Battisti|Lucio Battisti|BATTISTI
Franco Battiato|Franco Battiato|BATTIATO
Raffaella Carrà|Raffaella Carrà|CARRÀ
Loredana Bertè|Loredana Bertè|BERTÈ
Fiorella Mannoia|Fiorella Mannoia|MANNOIA
Carmen Consoli|Carmen Consoli
Nek|Nek
Biagio Antonacci|Biagio Antonacci|ANTONACCI
Gigi D'Alessio|Gigi D'Alessio
Al Bano|Al Bano
Toto Cutugno|Toto Cutugno|CUTUGNO
Massimo Ranieri|Massimo Ranieri|RANIERI
Francesco Gabbani|Francesco Gabbani|GABBANI
Ermal Meta|Ermal Meta
Diodato|Diodato (singer)
Alessandra Amoroso|Alessandra Amoroso|AMOROSO
Arisa|Arisa
Noemi|Noemi (singer)
Irama|Irama
Rkomi|Rkomi
Madame|Madame (singer)
Marracash|Marracash
Gué|Guè Pequeno|GUÈ PEQUENO
Salmo|Salmo (rapper)
Fabri Fibra|Fabri Fibra
Caparezza|Caparezza
Clementino|Clementino
Coez|Coez
Calcutta|Calcutta (singer)
Olly|Olly (singer)
''')

aggiungi('isole', '''
Favignana|Favignana
Lipari|Lipari
Vulcano|Vulcano (island)
Panarea|Panarea
Salina|Salina (island)
Pantelleria|Pantelleria
Isola del Giglio|Isola del Giglio|GIGLIO
Ponza|Ponza
Isole Tremiti|Tremiti islands|TREMITI
La Maddalena|La Maddalena
Isola dei Conigli|Rabbit Island (Lampedusa)
Isola Bella|Isola Bella (Lake Maggiore)
Isola d'Ischia|Ischia
Rodi|Rhodes
Corfù|Corfu
Zante|Zakynthos
Formentera|Formentera
Minorca|Menorca
Gran Canaria|Gran Canaria
Lanzarote|Lanzarote
Isola di Man|Isle of Man
Sri Lanka|Sri Lanka
Giappone|Japan
Nuova Zelanda|New Zealand
Fiji|Fiji
Tahiti|Tahiti
Bermuda|Bermuda
Bahamas|The Bahamas
Isole Fær Øer|Faroe Islands|FAROE
Svalbard|Svalbard
''')

aggiungi('mestieri', '''
Scienziato|Scientist
Architetto|Architect
Avvocato|Lawyer
Giornalista|Journalist
Attore|Actor
Cantante|Singer
Ballerino|Dancer
Musicista|Musician
Calciatore|Association football|CALCIATORE
Soldato|Soldier
Marinaio|Sailor
Capitano|Sea captain
Hostess|Flight attendant|ASSISTENTE DI VOLO
Tassista|Taxi driver
Camionista|Truck driver
Netturbino|Waste collector
Commesso|Retail clerk
Cassiere|Cashier
Farmacista|Pharmacist
Psicologo|Psychologist
Programmatore|Programmer
Influencer|Influencer
DJ|Disc jockey
Mago|Magician (illusion)
Clown|Clown
Gelataio|Ice cream van|FURGONCINO DEI GELATI
Pasticcere|Pastry chef
Sommelier|Sommelier
Apicoltore|Beekeeper
Pastore|Shepherd
''')

aggiungi('spezie', '''
Menta piperita|Peppermint
Melissa|Lemon balm
Citronella|Cymbopogon
Santoreggia|Summer savory
Levistico|Lovage
Cerfoglio|Chervil
Borragine|Borage
Ruta|Ruta graveolens
Assenzio|Wormwood
Camomilla|Chamomile
Liquirizia|Liquorice
Pepe rosa|Schinus molle
Pepe bianco|White pepper
Pepe di Sichuan|Sichuan pepper
Ginepro|Juniper berry
Sommacco|Sumac
Fieno greco|Fenugreek
Galanga|Galangal
Garam masala|Garam masala
Za'atar|Za'atar
Erbe di Provenza|Herbes de Provence
Sale rosa|Himalayan salt|SALE DELL'HIMALAYA
Sale grosso|Kosher salt
Pepe di Cayenna|Cayenne pepper
Chili|Chili powder
Harissa|Harissa
Peperoncino habanero|Habanero
Jalapeño|Jalapeño
''')

aggiungi('verdure', '''
Cavolo nero|Lacinato kale|CAVOLO TOSCANO
Cime di rapa|Rapini
Scarola|Endive
Indivia|Belgian endive
Catalogna|Cichorium intybus
Valeriana|Valerianella locusta|SONCINO
Crescione|Watercress
Puntarelle|Puntarelle
Topinambur|Jerusalem artichoke
Cardo|Cardoon
Scalogno|Shallot
Cipollotto|Scallion
Cetriolo spinoso|Kiwano
Pak choi|Bok choy
Cavolo cinese|Napa cabbage
Germogli di soia|Bean sprout
Okra|Okra
Daikon|Daikon
Rabarbaro|Rhubarb
Pastinaca|Parsnip
Sedano rapa|Celeriac
Taccole|Snow pea
Fiori di zucca|Squash blossom
Zucca butternut|Butternut squash
Pomodorini|Cherry tomato
Peperoni friggitelli|Friggitello
Patata viola|Vitelotte
Avocado|Avocado
''')

aggiungi('formaggi', '''
Provola|Provola
Caciotta|Caciotta
Pecorino sardo|Pecorino sardo
Fiore sardo|Fiore sardo
Canestrato|Canestrato pugliese
Ragusano|Ragusano cheese
Bra|Bra cheese
Toma|Toma cheese
Puzzone di Moena|Puzzone di Moena
Formaggio di fossa|Formaggio di fossa
Burrino|Burrino
Stracciatella|Stracciatella (cheese)
Squacquerone|Squacquerone
Quartirolo|Quartirolo Lombardo
Crescenza|Crescenza
Primo sale|Primo sale
Valtellina Casera|Valtellina Casera
Piave|Piave cheese
Monterey Jack|Monterey Jack
Mozzarella di bufala|Mozzarella di Bufala Campana
Comté|Comté cheese
Reblochon|Reblochon
Époisses|Époisses cheese
Pont-l'Évêque|Pont-l'Évêque cheese
Maasdam|Maasdam cheese
Appenzeller|Appenzeller cheese
''')

aggiungi('gemme', '''
Rodocrosite|Rhodochrosite
Calcedonio|Chalcedony
Diaspro|Jasper
Corniola|Carnelian
Pietra di luna|Moonstone (gemstone)
Avventurina|Aventurine
Ametrino|Ametrine
Citrino|Citrine (quartz)
Peridoto|Peridot
Tanzanite|Tanzanite
Alessandrite|Alexandrite
Spinello|Spinel
Zircone|Zircon
Cristallo di rocca|Rock crystal
Selenite|Selenite (mineral)
Calcite|Calcite
''')

aggiungi('pasta', '''
Anelletti|Anelletti
Gramigna|Gramigna
Busiate|Busiate
Casarecce|Casarecce
Calamarata|Calamarata
Mafaldine|Mafaldine
Radiatori|Radiatori
Rotelle|Rotelle
Tagliolini neri|Squid ink pasta
Tortiglioni|Tortiglioni
Sedanini|Sedani
Gnocchetti sardi|Malloreddus
Passatelli|Passatelli
Culurgiones|Culurgiones
Lasagne alla bolognese|Lasagne
Pastina|Pastina
''')

aggiungi('invenzioni', '''
Automobile|Car
Aeroplano|Airplane
Bicicletta|Bicycle
Treno a vapore|Steam locomotive
Motore a scoppio|Internal combustion engine
Dinamite|Dynamite
Radar|Radar
Raggi X|X-ray
Pacemaker|Artificial cardiac pacemaker
Forno a microonde|Microwave oven
Smartphone|Smartphone
World Wide Web|World Wide Web
Penna a sfera|Ballpoint pen
Matita|Pencil
Sapone|Soap
Spazzolino|Toothbrush
Ombrello|Umbrella
Sacchetto del tè|Tea bag
''')

aggiungi('pittori', '''
Michelangelo Buonarroti|Michelangelo|MICHELANGELO
Leonardo da Vinci|Leonardo da Vinci|LEONARDO
Piero della Francesca|Piero della Francesca
Masaccio|Masaccio
Andrea Mantegna|Andrea Mantegna|MANTEGNA
Giorgione|Giorgione
Canaletto|Canaletto
Tiepolo|Giovanni Battista Tiepolo
Rubens|Peter Paul Rubens
Frida Kahlo|Frida Kahlo|FRIDA
Edward Hopper|Edward Hopper|HOPPER
Georgia O'Keeffe|Georgia O'Keeffe
Roy Lichtenstein|Roy Lichtenstein|LICHTENSTEIN
Keith Haring|Keith Haring|HARING
Jean-Michel Basquiat|Jean-Michel Basquiat|BASQUIAT
Banksy|Banksy
Henri de Toulouse-Lautrec|Henri de Toulouse-Lautrec|TOULOUSE-LAUTREC
''')

aggiungi('rettili', '''
Geco tokay|Tokay gecko
Lucertola muraiola|Common wall lizard
Varano|Monitor lizard
Mostro di Gila|Gila monster
Anolis|Carolina anole
Tartaruga di terra|Hermann's tortoise|TESTUGGINE DI HERMANN
Tartaruga marina|Loggerhead sea turtle|CARETTA CARETTA
Coccodrillo marino|Saltwater crocodile
Cobra reale|King cobra
Taipan|Inland taipan
Serpente gatto|Boiga
Mamba verde|Eastern green mamba
Pitone reticolato|Reticulated python
Rospo smeraldino|European green toad
Tritone|Newt
Rana freccia|Poison dart frog
''')

aggiungi('scienziati', '''
Galvani|Luigi Galvani
Camillo Golgi|Camillo Golgi|GOLGI
Avogadro|Amedeo Avogadro
Torricelli|Evangelista Torricelli
Fibonacci|Fibonacci
Euclide|Euclid
Ipazia|Hypatia
Tolomeo|Ptolemy
Carl Sagan|Carl Sagan|SAGAN
Edwin Hubble|Edwin Hubble|HUBBLE
Richard Feynman|Richard Feynman|FEYNMAN
Robert Oppenheimer|J. Robert Oppenheimer|OPPENHEIMER
Jane Goodall|Jane Goodall|GOODALL
Elon Musk|Elon Musk|MUSK
Mark Zuckerberg|Mark Zuckerberg|ZUCKERBERG
Samantha Cristoforetti|Samantha Cristoforetti|CRISTOFORETTI
''')

aggiungi('alberi', '''
Melo|Apple tree|ALBERO DI MELE
Pero|Pyrus communis
Pesco|Peach (fruit)
Limone|Lemon
Arancio|Orange (fruit)
Fico|Common fig
Mandorlo|Almond
Albicocco|Apricot
Carrubo|Carob
Corbezzolo|Arbutus unedo
Pino silvestre|Scots pine
Agrifoglio|Ilex aquifolium
Tasso|Taxus baccata
Ontano|Alder
Carpino|Carpinus betulus
''')

aggiungi('corpo', '''
Gola|Throat
Spalla|Shoulder
Collo|Neck
Polso|Wrist
Caviglia|Ankle
Tallone|Heel
Dita|Finger|DITO
Pollice|Thumb
Guance|Cheek
Mento|Chin
Fronte|Forehead
Pancia|Abdomen
Schiena|Human back
Pelle|Skin
''')

aggiungi('storia', '''
Leonardo Fibonacci|Fibonacci
Attila|Attila
Annibale|Hannibal
Spartaco|Spartacus
Carlo V|Charles V, Holy Roman Emperor
Federico II|Frederick II, Holy Roman Emperor
Camillo Benso di Cavour|Camillo Benso, Count of Cavour|CAVOUR
Giuseppe Mazzini|Giuseppe Mazzini|MAZZINI
Vittorio Emanuele II|Victor Emmanuel II
Anna Frank|Anne Frank
Che Guevara|Che Guevara
Galileo|Galileo Galilei
''')

aggiungi('quadri', '''
La persistenza della memoria|The Persistence of Memory
Guernica|Guernica (Picasso)
Il figlio dell'uomo|The Son of Man
Campbell's Soup Cans|Campbell's Soup Cans
Nighthawks|Nighthawks (Hopper)
Il grido|The Scream
Ragazza con il palloncino|Girl with Balloon
''')

aggiungi('discipline', '''
Maratona|Marathon
Triathlon|Triathlon
Pallamano|Handball
Lotta|Wrestling
Sci nautico|Water skiing
Tuffi|Diving (sport)
Nuoto sincronizzato|Artistic swimming
''')

aggiungi('attrezzi', '''
Cacciavite|Screwdriver
Martello|Hammer
Chiave inglese|Wrench
Sega circolare|Circular saw
Avvitatore|Impact driver
Pistola per silicone|Caulking gun
''')

aggiungi('auto', '''
Fiat Uno|Fiat Uno
Fiat 124 Spider|Fiat 124 Sport Spider
Lamborghini Aventador|Lamborghini Aventador
Ferrari Testarossa|Ferrari Testarossa
Volkswagen Golf|Volkswagen Golf|GOLF
Toyota Prius|Toyota Prius
''')

aggiungi('bevande', '''
Spritz|Spritz Veneziano
Chinotto|Chinotto
Aranciata|Orangeade
Gazzosa|Gazzosa
Energy drink|Energy drink|RED BULL
Acqua tonica|Tonic water
''')

aggiungi('dolci', '''
Cannolo siciliano|Cannoli
Cassata|Cassata
Babà|Rum baba
Panna cotta|Panna cotta
''')

aggiungi('funghi', '''
Muffa del formaggio|Penicillium roqueforti
Fungo prataiolo gigante|Agaricus augustus
Gambesecche|Marasmius oreades
''')

aggiungi('uccelli', '''
Pavone|Indian peafowl
Struzzo|Common ostrich
Pellicano|Pelican
Allocco|Tawny owl
''')

aggiungi('giocattoli', '''
Barbie|Barbie
Lavagnetta|Etch A Sketch
Robot giocattolo|Toy robot
''')

aggiungi('tecnologia', '''
Auricolari wireless|AirPods
Powerbank|Battery charger
Drone|Unmanned aerial vehicle
''')

aggiungi('aerei', '''
Piper|Piper PA-28 Cherokee
Cessna|Cessna 172
Antonov An-225|Antonov An-225 Mriya
Lockheed SR-71|Lockheed SR-71 Blackbird|SR-71
Stealth|Northrop B-2 Spirit|B-2
Bombardiere|Bomber
Aereo acrobatico|Aerobatic aircraft
Elicottero militare|Boeing AH-64 Apache|APACHE
Convertiplano|Bell Boeing V-22 Osprey|OSPREY
Idrovolante Savoia|Savoia-Marchetti S.55
Aereo a elica|Propeller (aeronautics)|ELICA
Hangar|Hangar
Torre di controllo|Air traffic control
Pista di atterraggio|Runway
Carrello d'atterraggio|Landing gear
Cabina di pilotaggio|Cockpit
Scatola nera|Flight recorder
Jetpack|Jet pack
Mongolfiera colorata|Balloon festival
Razzo Saturn V|Saturn V
Falcon 9|Falcon 9
Satellite|Satellite
Stazione spaziale|International Space Station|ISS
''')

D['categorie'] = sorted(D['categorie'], key=lambda c: c['nome'])
json.dump(D, open(P, 'w'), ensure_ascii=False, indent=1)
pochi = {c['id']: len(c['voci']) for c in D['categorie'] if len(c['voci']) < 50}
print(len(D['categorie']), 'categorie,', sum(len(c['voci']) for c in D['categorie']), 'voci; sotto 50:', pochi)
