# Il Pavimento — terza ondata (14/12/2026, Marco: 'aggiungi categorie a the floor'): 13 categorie nuove.
# Uso (in quest'ordine): python3 tools/pavimento_categorie.py && python3 tools/pavimento_altre.py && python3 tools/pavimento_terza.py
# Formato riga: RISPOSTA | titolo Wikipedia INGLESE | alternative/separate/da/barre
import json, os
P = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'pavimento', 'categorie.json')
D = json.load(open(P))
CAT = {c['id']: c for c in D['categorie']}

def nuova(id, nome, emoji, righe):
    if id in CAT: D['categorie'].remove(CAT[id])   # rilanciabile: rifà la categoria
    c = {'id': id, 'nome': nome, 'emoji': emoji, 'tipo': 'wiki', 'voci': []}
    gia = set()
    for r in righe.strip().split('\n'):
        p = [x.strip() for x in r.split('|')]
        v = {'r': p[0].upper(), 'w': p[1]}
        if len(p) > 2 and p[2]: v['alt'] = [a.strip().upper() for a in p[2].split('/')]
        if v['r'] in gia or v['w'] in gia: continue
        gia |= {v['r'], v['w']}; c['voci'].append(v)
    CAT[id] = c; D['categorie'].append(c)

nuova('formaggi', 'Formaggi', '🧀', '''
Parmigiano|Parmigiano Reggiano|PARMIGIANO REGGIANO
Mozzarella|Mozzarella
Gorgonzola|Gorgonzola
Pecorino|Pecorino romano|PECORINO ROMANO
Mascarpone|Mascarpone
Ricotta|Ricotta
Burrata|Burrata
Taleggio|Taleggio cheese
Fontina|Fontina
Provolone|Provolone
Scamorza|Scamorza
Asiago|Asiago cheese
Grana Padano|Grana Padano|GRANA
Stracchino|Stracchino
Caciocavallo|Caciocavallo
Brie|Brie
Camembert|Camembert
Roquefort|Roquefort
Emmental|Emmental cheese|EMMENTHAL
Gruyère|Gruyère cheese|GROVIERA
Cheddar|Cheddar cheese
Feta|Feta
Gouda|Gouda cheese
Edam|Edam cheese
Halloumi|Halloumi
Fiocchi di latte|Cottage cheese|COTTAGE CHEESE
Raclette|Raclette
Manchego|Manchego
Stilton|Stilton cheese
Philadelphia|Cream cheese|FORMAGGIO SPALMABILE
Montasio|Montasio
Robiola|Robiola
Bitto|Bitto
Castelmagno|Castelmagno cheese
Paneer|Paneer
Fonduta|Fondue|FONDUE
''')

nuova('pasta', 'Formati di pasta', '🍝', '''
Spaghetti|Spaghetti
Penne|Penne
Fusilli|Fusilli
Rigatoni|Rigatoni
Farfalle|Farfalle
Linguine|Linguine
Tagliatelle|Tagliatelle
Fettuccine|Fettuccine
Pappardelle|Pappardelle
Lasagne|Lasagna|LASAGNA
Tortellini|Tortellini
Ravioli|Ravioli
Orecchiette|Orecchiette
Bucatini|Bucatini
Paccheri|Paccheri
Conchiglie|Conchiglie
Ditalini|Ditalini
Orzo|Orzo|RISONI
Gnocchi|Gnocchi
Cannelloni|Cannelloni
Cappelletti|Cappelletti
Agnolotti|Agnolotti
Trofie|Trofie
Strozzapreti|Strozzapreti
Maccheroni|Macaroni
Tortelloni|Tortelloni
Pici|Pici
Garganelli|Garganelli
Fregola|Fregula|FREGULA
Mezze maniche|Mezze maniche
Cavatelli|Cavatelli
Ziti|Ziti
Vermicelli|Vermicelli
Malloreddus|Malloreddus
Spätzle|Spätzle
Bigoli|Bigoli
Tagliolini|Tagliolini
Stelline|Pastina|PASTINA
''')

nuova('pane', 'Pane e lievitati', '🥖', '''
Baguette|Baguette
Croissant|Croissant|CORNETTO/BRIOCHE
Focaccia|Focaccia
Ciabatta|Ciabatta
Grissini|Grissini
Piadina|Piadina
Pretzel|Pretzel|BREZEL
Bagel|Bagel
Panettone|Panettone
Pandoro|Pandoro
Colomba|Colomba di Pasqua
Pane carasau|Pane carasau|CARASAU
Michetta|Michetta|ROSETTA
Pita|Pita
Naan|Naan
Tortilla|Tortilla
Pane in cassetta|Sliced bread|PANCARRÈ
Muffin|Muffin
Brioche|Brioche
Pane di segale|Rye bread
Taralli|Taralli
Crackers|Cracker (food)|CRACKER
Friselle|Frisella
Pan di Spagna|Sponge cake
Krapfen|Berliner (doughnut)|BOMBOLONE
Ciambella|Doughnut|DONUT
Pane pugliese|Pane di Altamura|PANE DI ALTAMURA
Chapati|Chapati
Pane azzimo|Matzo
Cornbread|Cornbread
Babka|Babka
Pain au chocolat|Pain au chocolat|SAINT-HONORÉ
Sfogliatella|Sfogliatella
Calzone|Calzone
''')

nuova('funghi', 'Funghi', '🍄', '''
Porcino|Boletus edulis|PORCINI
Ovolo|Amanita caesarea
Ovolo malefico|Amanita muscaria|AMANITA MUSCARIA
Champignon|Agaricus bisporus
Chiodino|Armillaria mellea|CHIODINI
Finferlo|Chanterelle|GALLINACCIO/CANTARELLO
Spugnola|Morchella|MORCHELLA
Tartufo nero|Black truffle|TARTUFO
Tartufo bianco|Tuber magnatum
Shiitake|Shiitake
Pleurotus|Oyster mushroom|FUNGO OSTRICA
Mazza di tamburo|Macrolepiota procera
Amanita falloide|Amanita phalloides|TIGNOSA VERDE
Prataiolo|Agaricus campestris
Vescia|Puffball
Trombetta dei morti|Craterellus cornucopioides
Enoki|Enokitake
Fungo cardoncello|Pleurotus eryngii|CARDONCELLO
Russola|Russula
Lattario|Lactarius deliciosus
Coprino|Coprinus comatus
Fungo di Giuda|Auricularia auricula-judae|ORECCHIO DI GIUDA
Pioppino|Cyclocybe aegerita
Criniera di leone|Hericium erinaceus
Reishi|Lingzhi (mushroom)
Lingua di bue|Fistulina hepatica
Boleto di Satana|Rubroboletus satanas|BOLETO SATANA
Porcinello rosso|Leccinum aurantiacum
Fungo del pino|Lactarius deliciosus|LAPACENDRO
Gallinaccio viola|Laccaria amethystina
Amanita pantherina|Amanita pantherina|TIGNOSA BRUNA
Fungo dell'olivo|Omphalotus olearius
Fungo coralloide|Ramaria
Steccherino|Hydnum repandum
Mazza d'oro|Hypholoma fasciculare
Polyporus|Polyporus
Fungo esca|Fomes fomentarius
Clitocybe|Clitocybe nebularis|CIMBALLO
Agarico ametista|Laccaria amethystina
Psilocybe|Psilocybe
Fungo a ombrello|Lepiota
Cordyceps|Cordyceps
Gambesecche|Marasmius oreades
Volvariella|Volvariella volvacea|FUNGO DELLA PAGLIA
Maitake|Grifola frondosa
Sparassis|Sparassis crispa|SPUGNA
Stinkhorn|Phallus impudicus|SATIRO
Fungo dell'albero|Bracket fungus
Muffa|Mold
Lievito|Yeast
''')

nuova('alberi', 'Alberi', '🌳', '''
Quercia|Oak
Abete|Fir
Pino|Pine
Betulla|Birch
Olivo|Olive|ULIVO
Cipresso|Cupressus sempervirens
Faggio|Fagus sylvatica
Castagno|Castanea sativa
Acero|Maple
Salice piangente|Salix babylonica|SALICE
Palma|Arecaceae
Baobab|Adansonia
Sequoia|Sequoioideae
Ciliegio|Prunus avium
Magnolia|Magnolia
Pioppo|Populus
Tiglio|Tilia
Platano|Platanus
Larice|Larch
Cedro del Libano|Cedrus libani|CEDRO
Abete rosso|Picea abies
Ippocastano|Aesculus hippocastanum
Eucalipto|Eucalyptus
Ginkgo|Ginkgo biloba
Gelso|Morus (plant)
Noce|Juglans regia
Frassino|Fraxinus
Olmo|Ulmus
Bambù|Bamboo
Mangrovia|Mangrove
Pino marittimo|Pinus pinaster
Pino domestico|Stone pine|PINO DA PINOLI
Albero di Giuda|Cercis siliquastrum
Jacaranda|Jacaranda mimosifolia
Banano|Banana|BANANO
Albero del drago|Dracaena draco
Bonsai|Bonsai
Leccio|Quercus ilex
Sughera|Quercus suber|SUGHERO
''')

nuova('gatti', 'Razze di gatti', '🐈', '''
Persiano|Persian cat
Siamese|Siamese cat
Maine Coon|Maine Coon
Sphynx|Sphynx cat|GATTO NUDO
Ragdoll|Ragdoll
Bengala|Bengal cat|BENGAL
British Shorthair|British Shorthair
Scottish Fold|Scottish Fold
Certosino|Chartreux
Abissino|Abyssinian cat
Norvegese delle foreste|Norwegian Forest cat|NORVEGESE
Blu di Russia|Russian Blue
Birmano|Birman|SACRO DI BIRMANIA
Devon Rex|Devon Rex
Cornish Rex|Cornish Rex
Savannah|Savannah cat
Siberiano|Siberian cat
Exotic Shorthair|Exotic Shorthair
Turco Van|Turkish Van
Angora turco|Turkish Angora|ANGORA
Manx|Manx cat
Burmese|Burmese cat
Bombay|Bombay cat
Tonkinese|Tonkinese cat
Gatto europeo|European Shorthair|EUROPEO
Oriental|Oriental Shorthair
Selkirk Rex|Selkirk Rex
Munchkin|Munchkin cat
Lince|Eurasian lynx
Gatto selvatico|European wildcat
''')

nuova('gemme', 'Pietre e minerali', '💎', '''
Diamante|Diamond
Rubino|Ruby
Smeraldo|Emerald
Zaffiro|Sapphire
Ametista|Amethyst
Topazio|Topaz
Opale|Opal
Perla|Pearl
Turchese|Turquoise
Giada|Jade
Ambra|Amber
Corallo|Precious coral
Granato|Garnet
Acquamarina|Aquamarine
Quarzo|Quartz
Quarzo rosa|Rose quartz
Onice|Onyx
Lapislazzuli|Lapis lazuli
Malachite|Malachite
Pirite|Pyrite|ORO DEGLI SCIOCCHI
Ossidiana|Obsidian
Marmo|Marble
Granito|Granite
Tormalina|Tourmaline
Agata|Agate
Giaietto|Jet (gemstone)|GIAVAZZO
Ematite|Hematite
Fluorite|Fluorite
Pepita d'oro|Gold nugget|ORO
Argento|Silver
Geode|Geode
Salgemma|Halite|SALE
Zolfo|Sulfur
Mica|Mica
Pomice|Pumice
Labradorite|Labradorite
Occhio di tigre|Tiger's eye
''')

nuova('meteo', 'Meteo e fenomeni', '🌦️', '''
Arcobaleno|Rainbow
Fulmine|Lightning|SAETTA
Tornado|Tornado|TROMBA D'ARIA
Uragano|Tropical cyclone|CICLONE
Neve|Snow
Grandine|Hail
Nebbia|Fog
Aurora boreale|Aurora|AURORA
Eclissi di Sole|Solar eclipse|ECLISSI
Eclissi di Luna|Lunar eclipse
Brina|Frost
Rugiada|Dew
Valanga|Avalanche
Tempesta di sabbia|Dust storm
Tromba marina|Waterspout
Cumulonembo|Cumulonimbus cloud
Cirro|Cirrus cloud
Alone solare|Halo (optical phenomenon)
Ghiacciolo|Icicle
Fiocco di neve|Snowflake
Eruzione vulcanica|Types of volcanic eruptions|ERUZIONE
Terremoto|Earthquake
Tsunami|Tsunami|MAREMOTO
Geyser|Geyser
Miraggio|Mirage
Stella cadente|Meteoroid|METEORA
Cometa|Comet
Bufera di neve|Blizzard
Alluvione|Flood
Siccità|Drought
Pozzanghera|Puddle
Mareggiata|Storm surge
''')

nuova('balli', 'Balli e danze', '💃', '''
Tango|Tango
Valzer|Waltz
Salsa|Salsa (dance)
Flamenco|Flamenco
Danza classica|Ballet|BALLETTO
Hip hop|Hip-hop dance
Breakdance|Breakdancing
Tip tap|Tap dance
Samba|Samba (Brazilian dance)
Bachata|Bachata (dance)
Cha cha cha|Cha-cha-cha (dance)
Rumba|Rumba
Charleston|Charleston (dance)
Rock and roll|Rock and roll (dance)
Twist|Twist (dance)
Tarantella|Tarantella
Pizzica|Pizzica
Haka|Haka
Hula|Hula
Danza del ventre|Belly dance
Can can|Can-can|CANCAN
Polka|Polka
Liscio|Ballo liscio
Merengue|Merengue (dance)
Kizomba|Kizomba
Lambada|Lambada
Moonwalk|Moonwalk (dance)
Pole dance|Pole dance
Zumba|Zumba
Danza irlandese|Irish dance
Sirtaki|Sirtaki
Capoeira|Capoeira
Macarena|Macarena|BALLO DI GRUPPO
Fox trot|Foxtrot
Quickstep|Quickstep
Paso doble|Paso doble
Jive|Jive (dance)
Swing|Swing (dance)
Lindy hop|Lindy hop
Mambo|Mambo (dance)
Reggaeton|Reggaeton
Twerk|Twerking
Vogue|Voguing
Danza moderna|Modern dance
Danza contemporanea|Contemporary dance
Jazz dance|Jazz dance
Danza del Bharatanatyam|Bharatanatyam
Bollywood|Bollywood dance
Danza scozzese|Highland dance
Saltarello|Saltarello
Quadriglia|Quadrille
Minuetto|Minuet
Mazurca|Mazurka
Bolero|Bolero
Kathak|Kathak
Danza del drago|Dragon dance
Danza del leone|Lion dance
Cumbia|Cumbia
Electro dance|Electro dance|ELECTRO
Shuffle|Melbourne Shuffle
Krump|Krumping
Hustle|Hustle (dance)
Limbo|Limbo (dance)
Conga|Conga line
Trenino|Conga line|CONGA
Danza dei dervisci|Sufi whirling|DERVISCI
''')

nuova('discipline', 'Sport', '🏅', '''
Calcio|Association football
Pallavolo|Volleyball
Pallacanestro|Basketball|BASKET
Tennis|Tennis
Rugby|Rugby union
Nuoto|Swimming (sport)
Ciclismo|Cycle sport
Formula 1|Formula One|F1
MotoGP|Grand Prix motorcycle racing
Sci|Alpine skiing
Snowboard|Snowboarding
Pattinaggio artistico|Figure skating
Hockey su ghiaccio|Ice hockey|HOCKEY
Golf|Golf
Boxe|Boxing|PUGILATO
Scherma|Fencing
Judo|Judo
Karate|Karate
Equitazione|Equestrianism
Surf|Surfing
Vela|Sailing
Canottaggio|Rowing (sport)
Ginnastica artistica|Artistic gymnastics|GINNASTICA
Tiro con l'arco|Archery
Atletica|Track and field
Salto con l'asta|Pole vault
Baseball|Baseball
Football americano|American football
Cricket|Cricket
Pallanuoto|Water polo
Padel|Padel (sport)
Ping pong|Table tennis|TENNIS TAVOLO
Badminton|Badminton
Arrampicata|Climbing
Bocce|Bocce
Biliardo|Cue sports
Freccette|Darts
Curling|Curling
Sumo|Sumo
Paracadutismo|Parachuting
Skateboard|Skateboarding
Kitesurf|Kitesurfing
Bob|Bobsleigh
Polo|Polo
''')

nuova('scienziati', 'Scienziati e inventori', '🔬', '''
Albert Einstein|Albert Einstein|EINSTEIN
Galileo Galilei|Galileo Galilei|GALILEO
Isaac Newton|Isaac Newton|NEWTON
Marie Curie|Marie Curie|CURIE
Leonardo da Vinci|Leonardo da Vinci|LEONARDO
Charles Darwin|Charles Darwin|DARWIN
Nikola Tesla|Nikola Tesla|TESLA
Thomas Edison|Thomas Edison|EDISON
Guglielmo Marconi|Guglielmo Marconi|MARCONI
Alessandro Volta|Alessandro Volta|VOLTA
Enrico Fermi|Enrico Fermi|FERMI
Rita Levi-Montalcini|Rita Levi-Montalcini|LEVI MONTALCINI
Stephen Hawking|Stephen Hawking|HAWKING
Louis Pasteur|Louis Pasteur|PASTEUR
Alexander Fleming|Alexander Fleming|FLEMING
Archimede|Archimedes
Pitagora|Pythagoras
Aristotele|Aristotle
Copernico|Nicolaus Copernicus|NICCOLÒ COPERNICO
Keplero|Johannes Kepler|KEPLER
Ada Lovelace|Ada Lovelace|LOVELACE
Alan Turing|Alan Turing|TURING
Alexander Graham Bell|Alexander Graham Bell|BELL
Fratelli Wright|Wright brothers|WRIGHT
Benjamin Franklin|Benjamin Franklin|FRANKLIN
Gregor Mendel|Gregor Mendel|MENDEL
Dmitrij Mendeleev|Dmitri Mendeleev|MENDELEEV
Niels Bohr|Niels Bohr|BOHR
Max Planck|Max Planck|PLANCK
Michael Faraday|Michael Faraday|FARADAY
Antonio Meucci|Antonio Meucci|MEUCCI
Margherita Hack|Margherita Hack|HACK
Rosalind Franklin|Rosalind Franklin
Steve Jobs|Steve Jobs|JOBS
Bill Gates|Bill Gates|GATES
Ippocrate|Hippocrates
Sigmund Freud|Sigmund Freud|FREUD
James Watt|James Watt|WATT
''')

nuova('storia', 'Personaggi storici', '👑', '''
Giulio Cesare|Julius Caesar|CESARE
Napoleone|Napoleon|NAPOLEONE BONAPARTE
Cleopatra|Cleopatra
Cristoforo Colombo|Christopher Columbus|COLOMBO
Giuseppe Garibaldi|Giuseppe Garibaldi|GARIBALDI
Abraham Lincoln|Abraham Lincoln|LINCOLN
George Washington|George Washington|WASHINGTON
Regina Vittoria|Queen Victoria
Elisabetta II|Elizabeth II|REGINA ELISABETTA
Elisabetta I|Elizabeth I
Enrico VIII|Henry VIII
Luigi XIV|Louis XIV|RE SOLE
Maria Antonietta|Marie Antoinette
Carlo Magno|Charlemagne
Alessandro Magno|Alexander the Great
Gengis Khan|Genghis Khan
Marco Polo|Marco Polo
Dante Alighieri|Dante Alighieri|DANTE
Michelangelo|Michelangelo
Mahatma Gandhi|Mahatma Gandhi|GANDHI
Martin Luther King|Martin Luther King Jr.
Nelson Mandela|Nelson Mandela|MANDELA
Winston Churchill|Winston Churchill|CHURCHILL
Giovanna d'Arco|Joan of Arc
Augusto|Augustus|OTTAVIANO
Nerone|Nero
Lorenzo il Magnifico|Lorenzo de' Medici|LORENZO DE MEDICI
Caterina la Grande|Catherine the Great
Pietro il Grande|Peter the Great
Tutankhamon|Tutankhamun
Ramses II|Ramesses II
Frida Kahlo|Frida Kahlo|FRIDA
Mozart|Wolfgang Amadeus Mozart
Beethoven|Ludwig van Beethoven
Giuseppe Verdi|Giuseppe Verdi|VERDI
William Shakespeare|William Shakespeare|SHAKESPEARE
Amerigo Vespucci|Amerigo Vespucci|VESPUCCI
Neil Armstrong|Neil Armstrong|ARMSTRONG
Jurij Gagarin|Yuri Gagarin|GAGARIN
Madre Teresa|Mother Teresa
Papa Giovanni Paolo II|Pope John Paul II|WOJTYLA
John F. Kennedy|John F. Kennedy|KENNEDY
''')

nuova('pittori', 'Pittori e artisti', '🎨', '''
Vincent van Gogh|Vincent van Gogh|VAN GOGH
Pablo Picasso|Pablo Picasso|PICASSO
Claude Monet|Claude Monet|MONET
Salvador Dalí|Salvador Dalí|DALÌ
Raffaello|Raphael|RAFFAELLO SANZIO
Caravaggio|Caravaggio
Botticelli|Sandro Botticelli
Giotto|Giotto
Tiziano|Titian
Rembrandt|Rembrandt
Johannes Vermeer|Johannes Vermeer|VERMEER
Edvard Munch|Edvard Munch|MUNCH
Gustav Klimt|Gustav Klimt|KLIMT
Andy Warhol|Andy Warhol|WARHOL
Henri Matisse|Henri Matisse|MATISSE
Paul Cézanne|Paul Cézanne|CÉZANNE
Pierre-Auguste Renoir|Pierre-Auguste Renoir|RENOIR
Edgar Degas|Edgar Degas|DEGAS
Paul Gauguin|Paul Gauguin|GAUGUIN
Francisco Goya|Francisco Goya|GOYA
Diego Velázquez|Diego Velázquez|VELÁZQUEZ
Amedeo Modigliani|Amedeo Modigliani|MODIGLIANI
Gian Lorenzo Bernini|Gian Lorenzo Bernini|BERNINI
Donatello|Donatello
Antonio Canova|Antonio Canova|CANOVA
Auguste Rodin|Auguste Rodin|RODIN
Jackson Pollock|Jackson Pollock|POLLOCK
Joan Miró|Joan Miró|MIRÒ
Wassily Kandinsky|Wassily Kandinsky|KANDINSKY
René Magritte|René Magritte|MAGRITTE
Albrecht Dürer|Albrecht Dürer|DÜRER
Hieronymus Bosch|Hieronymus Bosch|BOSCH
Giorgio de Chirico|Giorgio de Chirico|DE CHIRICO
Umberto Boccioni|Umberto Boccioni|BOCCIONI
Tintoretto|Tintoretto
Artemisia Gentileschi|Artemisia Gentileschi|GENTILESCHI
Piet Mondrian|Piet Mondrian|MONDRIAN
Marc Chagall|Marc Chagall|CHAGALL
''')

# ---------------- quarta ondata (14/12/2026, Marco: 'aggiungine altre')
nuova('cavalli', 'Razze di cavalli', '🐎', '''
Purosangue arabo|Arabian horse|ARABO
Purosangue inglese|Thoroughbred
Frisone|Friesian horse
Andaluso|Andalusian horse
Appaloosa|Appaloosa
Mustang|Mustang (horse)
Shetland|Shetland pony|PONY
Clydesdale|Clydesdale horse
Shire|Shire horse
Lipizzano|Lipizzan
Haflinger|Haflinger
Quarter Horse|American Quarter Horse
Paint Horse|American Paint Horse
Akhal-Teke|Akhal-Teke
Maremmano|Maremmano
Murgese|Murgese
Percheron|Percheron
Islandese|Icelandic horse
Fjord|Fjord horse
Falabella|Falabella
Trottatore|Standardbred
Lusitano|Lusitano
Hannover|Hanoverian horse
Zebra|Zebra
Asino|Donkey
Mulo|Mule
Cavallo di Przewalski|Przewalski's horse
Palomino|Palomino horse
Pezzato|Pinto horse
Tinker|Gypsy horse
''')

nuova('barche', 'Barche e navi', '⛵', '''
Barca a vela|Sailboat|VELIERO
Gondola|Gondola
Canoa|Canoe
Kayak|Kayak
Gommone|Inflatable boat
Yacht|Yacht
Catamarano|Catamaran
Transatlantico|Ocean liner
Nave da crociera|Cruise ship
Portaerei|Aircraft carrier
Sottomarino|Submarine
Rimorchiatore|Tugboat
Petroliera|Oil tanker
Nave portacontainer|Container ship
Traghetto|Ferry
Rompighiaccio|Icebreaker
Galeone|Galleon
Trireme|Trireme
Drakkar|Longship|NAVE VICHINGA
Giunca|Junk (ship)
Zattera|Raft
Pedalò|Pedalo
Moto d'acqua|Personal watercraft
Hovercraft|Hovercraft
Peschereccio|Fishing vessel
Vaporetto|Vaporetto
Battello a ruota|Paddle steamer
Titanic|Titanic
Amerigo Vespucci|Italian training ship Amerigo Vespucci
Arca di Noè|Noah's Ark
Motoscafo|Motorboat
Windsurf|Windsurfing
Sup|Standup paddleboarding|PADDLE
''')

nuova('aerei', 'Aerei e cose che volano', '✈️', '''
Aereo di linea|Airliner
Boeing 747|Boeing 747|JUMBO
Concorde|Concorde
Elicottero|Helicopter
Mongolfiera|Hot air balloon
Dirigibile|Airship|ZEPPELIN
Aliante|Glider (sailplane)
Deltaplano|Hang gliding
Parapendio|Paragliding
Drone|Unmanned aerial vehicle
Caccia|Fighter aircraft
Idrovolante|Seaplane
Biplano|Biplane
Space Shuttle|Space Shuttle
Razzo|Rocket
Aquilone|Kite
Frecce Tricolori|Frecce Tricolori
Airbus A380|Airbus A380
Bombardiere|Bomber
Flyer dei Wright|Wright Flyer
Mig|Mikoyan-Gurevich MiG-21|MIG
Spitfire|Supermarine Spitfire
Jetpack|Jet pack
Paracadute|Parachute
Convertiplano|Tiltrotor
Ultraleggero|Ultralight aviation
Air Force One|Air Force One
Satellite|Satellite
''')

nuova('cocktail', 'Cocktail e aperitivi', '🍸', '''
Spritz|Spritz (drink)|APEROL SPRITZ
Negroni|Negroni
Mojito|Mojito
Margarita|Margarita
Piña colada|Piña colada
Martini|Martini (cocktail)
Cosmopolitan|Cosmopolitan (cocktail)
Daiquiri|Daiquiri
Cuba libre|Rum and Coke
Bellini|Bellini (cocktail)
Americano|Americano (cocktail)
Moscow mule|Moscow mule
Caipirinha|Caipirinha
Sex on the beach|Sex on the beach
Long Island|Long Island iced tea
Bloody Mary|Bloody Mary (cocktail)
Tequila sunrise|Tequila sunrise
Gin tonic|Gin and tonic
Old fashioned|Old fashioned (cocktail)
Manhattan|Manhattan (cocktail)
Mai tai|Mai Tai
Sangria|Sangria
Hugo|Hugo (cocktail)
Irish coffee|Irish coffee
White Russian|White Russian (cocktail)
Paloma|Paloma (cocktail)
Whisky sour|Whiskey sour
Mimosa|Mimosa (cocktail)
Rossini|Rossini (cocktail)
Garibaldi|Garibaldi (cocktail)
Limoncello|Limoncello
Grappa|Grappa
Amaro|Amaro (liqueur)
''')

nuova('spezie', 'Spezie ed erbe', '🌿', '''
Basilico|Basil
Rosmarino|Rosemary
Prezzemolo|Parsley
Origano|Oregano
Salvia|Salvia officinalis
Menta|Mentha
Timo|Thyme
Alloro|Bay leaf
Cannella|Cinnamon
Pepe nero|Black pepper|PEPE
Peperoncino|Chili pepper
Zafferano|Saffron
Curcuma|Turmeric
Zenzero|Ginger
Noce moscata|Nutmeg
Chiodi di garofano|Clove
Vaniglia|Vanilla
Anice stellato|Illicium verum
Cumino|Cumin
Cardamomo|Cardamom
Paprika|Paprika
Curry|Curry powder|CURRY
Erba cipollina|Chives
Aneto|Dill
Coriandolo|Coriander
Finocchietto|Fennel
Dragoncello|Tarragon
Maggiorana|Marjoram
Senape|Mustard seed
Wasabi|Wasabi
Aglio|Garlic
Cipolla|Onion
Capperi|Caper
Sesamo|Sesame
Lavanda|Lavandula
''')

nuova('cucina', 'Attrezzi da cucina', '🍳', '''
Padella|Frying pan
Pentola|Cooking pot
Mestolo|Ladle (spoon)
Frusta|Whisk
Mattarello|Rolling pin
Grattugia|Grater
Colino|Colander|SCOLAPASTA
Tagliere|Cutting board
Coltello da cucina|Kitchen knife|COLTELLO
Pelapatate|Peeler
Apribottiglie|Bottle opener
Cavatappi|Corkscrew
Apriscatole|Can opener
Spremiagrumi|Juicer|SPREMIAGRUMI
Moka|Moka pot|CAFFETTIERA
Teiera|Teapot
Bollitore|Kettle
Frullatore|Blender
Tostapane|Toaster
Forno a microonde|Microwave oven|MICROONDE
Pentola a pressione|Pressure cooking
Wok|Wok
Spatola|Spatula
Mortaio|Mortar and pestle
Imbuto|Funnel
Bilancia da cucina|Kitchen scale|BILANCIA
Clessidra|Hourglass
Guanto da forno|Oven glove|PRESINA
Schiaccianoci|Nutcracker
Schiacciapatate|Potato masher
Macchina per la pasta|Pasta machine|SFOGLIATRICE
Rotella per pizza|Pizza cutter
Pinze da cucina|Tongs|PINZE
Planetaria|Stand mixer
Friggitrice ad aria|Air fryer
''')

nuova('isole', 'Isole', '🏝️', '''
Sicilia|Sicily
Sardegna|Sardinia
Capri|Capri
Ischia|Ischia
Elba|Elba
Lampedusa|Lampedusa
Stromboli|Stromboli
Procida|Procida
Murano|Murano
Burano|Burano
Santorini|Santorini
Mykonos|Mykonos
Creta|Crete
Corsica|Corsica
Maiorca|Majorca
Ibiza|Ibiza
Tenerife|Tenerife
Malta|Malta
Islanda|Iceland
Groenlandia|Greenland
Madagascar|Madagascar
Maldive|Maldives
Bora Bora|Bora Bora
Hawaii|Hawaii
Bali|Bali
Isola di Pasqua|Easter Island
Galápagos|Galápagos Islands|GALAPAGOS
Zanzibar|Zanzibar
Cuba|Cuba
Giamaica|Jamaica
Tasmania|Tasmania
Mauritius|Mauritius
Seychelles|Seychelles
Phuket|Phuket province
Manhattan|Manhattan
Isola d'Elba|Elba|ELBA
''')

nuova('invenzioni', 'Invenzioni', '💡', '''
Ruota|Wheel
Lampadina|Incandescent light bulb
Telefono|Telephone
Radio|Radio
Televisione|Television|TV
Stampa a caratteri mobili|Printing press|STAMPA
Bussola|Compass
Orologio|Clock
Telescopio|Telescope
Microscopio|Microscope
Macchina a vapore|Steam engine
Pila|Battery (electricity)|BATTERIA
Fotografia|Camera|MACCHINA FOTOGRAFICA
Grammofono|Phonograph
Macchina da scrivere|Typewriter
Penicillina|Penicillin
Vaccino|Vaccine
Termometro|Thermometer
Occhiali|Glasses
Frigorifero|Refrigerator|FRIGO
Lavatrice|Washing machine
Aspirapolvere|Vacuum cleaner
Internet|Internet
Computer|Computer
Calcolatrice|Calculator
Laser|Laser
GPS|Global Positioning System
Velcro|Hook-and-loop fastener|STRAPPO
Cerniera lampo|Zipper|ZIP
Post-it|Post-it note
Polvere da sparo|Gunpowder
Carta|Paper
Aratro|Plough
Ascensore|Elevator
Semaforo|Traffic light
Codice a barre|Barcode
Fiammifero|Match
Paracadute|Parachute
''')

nuova('grattacieli', 'Grattacieli e palazzi', '🏙️', '''
Burj Khalifa|Burj Khalifa
Empire State Building|Empire State Building
Chrysler Building|Chrysler Building
One World Trade Center|One World Trade Center|FREEDOM TOWER
Torri Petronas|Petronas Towers
Taipei 101|Taipei 101
Shanghai Tower|Shanghai Tower
The Shard|The Shard
Burj Al Arab|Burj Al Arab
Marina Bay Sands|Marina Bay Sands
Bosco Verticale|Bosco Verticale
Pirellone|Pirelli Tower|GRATTACIELO PIRELLI
Torre Velasca|Torre Velasca
Gherkin|30 St Mary Axe|CETRIOLO
Flatiron Building|Flatiron Building
Willis Tower|Willis Tower|SEARS TOWER
CN Tower|CN Tower
Space Needle|Space Needle
Atomium|Atomium
Torre di Pisa|Leaning Tower of Pisa|TORRE PENDENTE
Casa Batlló|Casa Batlló
Sagrada Família|Sagrada Família
Opera di Sydney|Sydney Opera House
Guggenheim di Bilbao|Guggenheim Museum Bilbao|GUGGENHEIM
Casa Danzante|Dancing House
Turning Torso|Turning Torso
Lotte World Tower|Lotte World Tower
Tokyo Skytree|Tokyo Skytree
Torre Unicredit|UniCredit Tower
Palazzo Lombardia|Palazzo Lombardia
''')

D['categorie'] = sorted(D['categorie'], key=lambda c: c['nome'])
json.dump(D, open(P, 'w'), ensure_ascii=False, indent=1)
print(len(D['categorie']), 'categorie:', {c['id']: len(c['voci']) for c in D['categorie']})
