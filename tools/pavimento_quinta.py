# Il Pavimento — quinta ondata (15/12/2026, Marco: 'molte più categorie di cose abbastanza facili, più di 100').
# Uso (in quest'ordine): pavimento_categorie.py → pavimento_altre.py → pavimento_terza.py → pavimento_quinta.py
# Formato riga: RISPOSTA | titolo Wikipedia INGLESE | alternative/separate/da/barre
# (le voci senza foto libera su Wikipedia spariscono da sole nel gioco)
import json, os
P = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'pavimento', 'categorie.json')
D = json.load(open(P))
CAT = {c['id']: c for c in D['categorie']}

def nuova(id, nome, emoji, righe):
    if id in CAT: D['categorie'].remove(CAT[id])
    c = {'id': id, 'nome': nome, 'emoji': emoji, 'tipo': 'wiki', 'voci': []}
    gia = set()
    for r in righe.strip().split('\n'):
        if not r.strip(): continue
        p = [x.strip() for x in r.split('|')]
        v = {'r': p[0].upper(), 'w': p[1]}
        if len(p) > 2 and p[2]: v['alt'] = [a.strip().upper() for a in p[2].split('/')]
        if v['r'] in gia or v['w'] in gia: continue
        gia |= {v['r'], v['w']}; c['voci'].append(v)
    CAT[id] = c; D['categorie'].append(c)

nuova('fattoria', 'Animali della fattoria', '🐄', '''
Mucca|Cattle|VACCA/BOVINO
Toro|Bull
Vitello|Calf
Maiale|Pig|PORCO
Pecora|Sheep
Agnello|Lamb and mutton|AGNELLINO
Capra|Goat
Cavallo|Horse
Asino|Donkey|SOMARO/CIUCO
Mulo|Mule
Gallina|Chicken|POLLO
Gallo|Rooster
Pulcino|Chick (young chicken)|PULCINI
Anatra|Duck
Oca|Goose
Tacchino|Turkey (bird)
Coniglio|Rabbit
Faraona|Helmeted guineafowl
Piccione|Rock dove|COLOMBO
Pavone|Indian peafowl
Lama|Llama
Alpaca|Alpaca
Bufalo|Water buffalo|BUFALA
Bue|Ox
Pony|Pony
Cane pastore|Sheepdog
Quaglia|Common quail
Capretto|Kid (goat)
''')

nuova('savana', 'Animali della savana', '🦁', '''
Leone|Lion
Leonessa|Lioness
Elefante|African bush elephant|ELEFANTE AFRICANO
Giraffa|Giraffe
Zebra|Plains zebra
Ippopotamo|Hippopotamus
Rinoceronte|Rhinoceros
Ghepardo|Cheetah
Leopardo|Leopard
Iena|Spotted hyena
Gnu|Wildebeest
Gazzella|Gazelle
Antilope|Antelope
Impala|Impala
Bufalo africano|African buffalo
Facocero|Common warthog
Struzzo|Common ostrich
Suricato|Meerkat
Babbuino|Baboon
Avvoltoio|Old World vulture
Licaone|African wild dog
Coccodrillo|Nile crocodile
Fenicottero|Flamingo
Marabù|Marabou stork
Scimpanzé|Chimpanzee
Gorilla|Gorilla
Okapi|Okapi
Kudu|Greater kudu
Serval|Serval
''')

nuova('bosco', 'Animali del bosco', '🦊', '''
Volpe|Red fox
Lupo|Wolf
Orso|Brown bear|ORSO BRUNO
Cervo|Red deer
Daino|European fallow deer
Capriolo|Roe deer
Cinghiale|Wild boar
Scoiattolo|Red squirrel
Riccio|European hedgehog
Tasso|European badger
Lince|Eurasian lynx
Gufo|Eurasian eagle-owl
Civetta|Little owl
Picchio|Woodpecker
Ghiro|Edible dormouse
Talpa|European mole
Lepre|European hare
Puzzola|European polecat
Donnola|Least weasel
Martora|European pine marten
Procione|Raccoon
Alce|Moose
Castoro|Beaver
Lontra|Eurasian otter
Ghiandaia|Eurasian jay
Pettirosso|European robin
Cuculo|Common cuckoo
Salamandra|Fire salamander
Chiocciola|Snail|LUMACA
Camoscio|Chamois
Stambecco|Alpine ibex
Marmotta|Alpine marmot
''')

nuova('ghiacci', 'Animali dei ghiacci', '🐧', '''
Pinguino imperatore|Emperor penguin|PINGUINO
Orso polare|Polar bear|ORSO BIANCO
Foca|Pinniped
Tricheco|Walrus
Volpe artica|Arctic fox
Lepre artica|Arctic hare
Renna|Reindeer|CARIBÙ
Bue muschiato|Muskox
Leone marino|Sea lion
Elefante marino|Elephant seal
Orca|Orca
Beluga|Beluga whale
Narvalo|Narwhal
Pulcinella di mare|Atlantic puffin
Gufo delle nevi|Snowy owl
Lupo artico|Arctic wolf
Pinguino reale|King penguin
Leopardo delle nevi|Snow leopard
Pinguino di Adelia|Adélie penguin
Albatro|Albatross
Krill|Krill
Ermellino|Stoat
Balena franca|Bowhead whale
Foca leopardo|Leopard seal
Yak|Yak
''')

nuova('domestici', 'Animali domestici', '🐹', '''
Cane|Dog
Gatto|Cat
Criceto|Hamster
Porcellino d'India|Guinea pig|CAVIA
Coniglio nano|Netherland Dwarf rabbit|CONIGLIO
Pesce rosso|Goldfish
Canarino|Domestic canary
Pappagallino|Budgerigar|COCORITO
Furetto|Ferret
Tartaruga|Tortoise
Cincillà|Chinchilla
Gerbillo|Gerbil
Topolino|Fancy mouse|TOPO
Ratto|Fancy rat
Pesce combattente|Siamese fighting fish|BETTA
Pappagallo|Parrot
Calopsite|Cockatiel
Iguana|Green iguana
Geco leopardino|Common leopard gecko|GECO
Pitone|Ball python|SERPENTE
Axolotl|Axolotl
Pesce pagliaccio|Ocellaris clownfish
Cavallo|Horse
''')

nuova('verdure', 'Verdure', '🥕', '''
Carota|Carrot
Patata|Potato
Pomodoro|Tomato
Zucchina|Zucchini|ZUCCHINE
Melanzana|Eggplant|MELANZANE
Peperone|Bell pepper|PEPERONI
Cipolla|Onion
Aglio|Garlic
Insalata|Lettuce|LATTUGA
Spinaci|Spinach
Broccoli|Broccoli
Cavolfiore|Cauliflower
Cavolo|Cabbage|VERZA
Carciofo|Artichoke
Asparago|Asparagus|ASPARAGI
Sedano|Celery
Finocchio|Fennel
Piselli|Pea
Fagiolini|Green bean
Mais|Maize|PANNOCCHIA
Zucca|Pumpkin
Cetriolo|Cucumber
Ravanello|Radish
Barbabietola|Beetroot
Porro|Leek
Rucola|Arugula
Radicchio|Radicchio
Cavolini di Bruxelles|Brussels sprout
Funghi|Champignon mushroom
Peperoncino|Chili pepper
Cetrioli sottaceto|Pickled cucumber|SOTTACETI
Patata dolce|Sweet potato|PATATA AMERICANA
Rapa|Turnip
Bietola|Chard
Cavolo rosso|Red cabbage
''')

nuova('forme', 'Forme geometriche', '🔺', '''
Cerchio|Circle
Quadrato|Square
Triangolo|Triangle
Rettangolo|Rectangle
Rombo|Rhombus
Pentagono|Pentagon
Esagono|Hexagon
Ottagono|Octagon
Ellisse|Ellipse|OVALE
Trapezio|Trapezoid
Parallelogramma|Parallelogram
Stella|Star polygon
Cuore|Heart symbol
Cubo|Cube
Sfera|Sphere
Cilindro|Cylinder
Cono|Cone
Piramide|Square pyramid
Prisma|Triangular prism
Spirale|Spiral
Croce|Christian cross|CROCE CRISTIANA
Freccia|Arrow (symbol)
Mezzaluna|Crescent
Tetraedro|Tetrahedron
Icosaedro|Icosahedron
Toro|Torus|CIAMBELLA
Elica|Helix
Cubo di Rubik|Rubik's Cube
''')

nuova('colazione', 'Colazione', '🥐', '''
Cornetto|Croissant|BRIOCHE
Cappuccino|Cappuccino
Caffè|Espresso|ESPRESSO
Latte|Milk
Biscotti|Biscuit
Fette biscottate|Rusk
Marmellata|Fruit preserves|CONFETTURA
Nutella|Nutella|CREMA DI NOCCIOLE
Miele|Honey
Burro|Butter
Cereali|Breakfast cereal
Yogurt|Yogurt
Pancake|Pancake
Waffle|Waffle
Uova strapazzate|Scrambled eggs
Uovo fritto|Fried egg|UOVO ALL'OCCHIO DI BUE
Bacon|Bacon|PANCETTA
Toast|Toast|PANE TOSTATO
Spremuta d'arancia|Orange juice|SUCCO D'ARANCIA
Tè|Tea
Muesli|Muesli
Porridge|Porridge
Ciambella|Doughnut|DONUT
Muffin|Muffin
Plumcake|Pound cake
Crêpe|Crêpe
Cioccolata calda|Hot chocolate
Avocado toast|Avocado toast
Bagel|Bagel
Pain au chocolat|Pain au chocolat|SACCOTTINO
''')

nuova('fastfood', 'Fast food', '🍔', '''
Hamburger|Hamburger
Cheeseburger|Cheeseburger
Patatine fritte|French fries|PATATINE
Hot dog|Hot dog
Pizza|Pizza
Kebab|Doner kebab
Crocchette di pollo|Chicken nugget|NUGGETS
Ali di pollo|Buffalo wing
Tacos|Taco
Burrito|Burrito
Nachos|Nachos
Panino|Sandwich|SANDWICH
Club sandwich|Club sandwich
Anelli di cipolla|Onion ring
Milkshake|Milkshake|FRAPPÈ
Cola|Cola|COCA COLA
Ketchup|Ketchup
Maionese|Mayonnaise
Senape|Mustard (condiment)
Piadina|Piadina
Fish and chips|Fish and chips
Falafel|Falafel
Sushi|Sushi
Poke|Poke (Hawaiian dish)
Quesadilla|Quesadilla
Pollo fritto|Fried chicken
Mozzarelle fritte|Mozzarella sticks
Gelato|Ice cream
Supplì|Supplì
Arancino|Arancini
''')

nuova('snack', 'Snack e dolciumi', '🍬', '''
Lecca lecca|Lollipop
Zucchero filato|Cotton candy
Marshmallow|Marshmallow
Liquirizia|Liquorice
Gomma da masticare|Chewing gum|CHEWING GUM/CICCA
Orsetti gommosi|Gummy bear|CARAMELLE GOMMOSE
Caramella|Hard candy
Cioccolato|Chocolate
Cioccolatino|Bonbon|PRALINA
Popcorn|Popcorn
Patatine|Potato chip
Pretzel|Pretzel
Salatini|Cracker (food)|CRACKER
Arachidi|Peanut|NOCCIOLINE
Mentine|Mint (candy)
Confetti|Dragée
Torrone|Nougat
Croccante|Brittle (food)
Mela caramellata|Candy apple
Barretta|Chocolate bar|TAVOLETTA
Bastoncino di zucchero|Candy cane
M&M's|M&M's
Ovetto Kinder|Kinder Surprise|KINDER SORPRESA
Lacci di liquirizia|Licorice rope
Pop-Tarts|Pop-Tarts
Grissini|Grissini
Taralli|Taralli
Tortilla chips|Tortilla chip
''')

nuova('salumi', 'Salumi', '🥓', '''
Prosciutto crudo|Prosciutto|CRUDO
Prosciutto cotto|Ham|COTTO
Salame|Salami
Mortadella|Mortadella
Speck|Speck
Bresaola|Bresaola
Coppa|Capocollo|CAPOCOLLO
Pancetta|Pancetta
Guanciale|Guanciale
Lardo|Lardo
Culatello|Culatello
Nduja|Nduja
Salsiccia|Sausage
Wurstel|Frankfurter Würstchen|WÜRSTEL
Cotechino|Cotechino Modena|COTECHINO
Zampone|Zampone
Porchetta|Porchetta
Soppressata|Soppressata
Finocchiona|Finocchiona
Chorizo|Chorizo
Jamón|Jamón ibérico|JAMON
Pastrami|Pastrami
Salame piccante|Pepperoni|PEPPERONI
Bacon|Bacon
Sanguinaccio|Blood sausage
Kabanos|Kabanos
''')

nuova('legumi', 'Cereali e legumi', '🌾', '''
Riso|Rice
Grano|Wheat|FRUMENTO
Mais|Maize
Orzo|Barley
Avena|Oat
Farro|Spelt
Segale|Rye
Quinoa|Quinoa
Miglio|Proso millet
Grano saraceno|Buckwheat
Cous cous|Couscous|COUSCOUS
Lenticchie|Lentil
Ceci|Chickpea
Fagioli|Common bean
Fave|Vicia faba
Piselli|Pea
Soia|Soybean
Lupini|Lupin bean
Fagioli borlotti|Borlotti bean|BORLOTTI
Fagioli cannellini|Cannellini bean|CANNELLINI
Edamame|Edamame
Arachidi|Peanut
Tofu|Tofu
Polenta|Polenta
Bulgur|Bulgur
Sorgo|Sorghum bicolor
Riso venere|Black rice|RISO NERO
''')

nuova('crostacei', 'Frutti di mare', '🦐', '''
Gambero|Shrimp|GAMBERETTO
Aragosta|Lobster
Astice|European lobster
Granchio|Crab
Scampo|Norway lobster
Cozza|Mussel|COZZE
Vongola|Clam|VONGOLE
Ostrica|Oyster
Capasanta|Scallop|CAPESANTE
Calamaro|Squid
Polpo|Octopus
Seppia|Cuttlefish
Riccio di mare|Sea urchin
Canocchia|Mantis shrimp|CICALA DI MARE
Granseola|Maja squinado
Gambero rosso|Aristaeomorpha foliacea
Cannolicchio|Razor clam|CANNOLICCHI
Lumachina di mare|Whelk
Tellina|Donax trunculus
Totano|Todarodes sagittatus
Granchio reale|Red king crab
Moscardino|Eledone moschata
Fasolaro|Callista chione
Paguro|Hermit crab
''')

nuova('fruttasecca', 'Frutta secca e semi', '🥜', '''
Noce|Walnut|NOCI
Nocciola|Hazelnut|NOCCIOLE
Mandorla|Almond|MANDORLE
Pistacchio|Pistachio|PISTACCHI
Arachide|Peanut|NOCCIOLINE
Anacardo|Cashew|ANACARDI
Castagna|Chestnut|CASTAGNE
Pinolo|Pine nut|PINOLI
Noce di cocco|Coconut|COCCO
Noce pecan|Pecan
Noce di macadamia|Macadamia
Noce brasiliana|Brazil nut
Datteri|Date palm
Fichi secchi|Dried fig
Uvetta|Raisin|UVA PASSA
Prugne secche|Prune
Albicocche secche|Dried apricot
Semi di girasole|Sunflower seed
Semi di zucca|Pumpkin seed
Semi di sesamo|Sesame|SESAMO
Semi di lino|Flax|LINO
Semi di chia|Chia seed|CHIA
Ghianda|Acorn
Mirtilli rossi secchi|Cranberry
Bacche di goji|Goji
''')

nuova('bagno', 'In bagno', '🛁', '''
Vasca da bagno|Bathtub|VASCA
Doccia|Shower
Lavandino|Sink|LAVABO
Water|Toilet|WC/GABINETTO
Bidet|Bidet
Specchio|Mirror
Spazzolino|Toothbrush
Dentifricio|Toothpaste
Filo interdentale|Dental floss
Asciugamano|Towel
Accappatoio|Bathrobe
Sapone|Soap|SAPONETTA
Shampoo|Shampoo
Spugna|Sponge (tool)
Carta igienica|Toilet paper
Pettine|Comb
Spazzola|Hairbrush
Asciugacapelli|Hair dryer|PHON/FON
Rasoio|Razor
Schiuma da barba|Shaving cream
Deodorante|Deodorant
Profumo|Perfume
Bilancia pesapersone|Weighing scale|BILANCIA
Paperella di gomma|Rubber duck|PAPERELLA
Tappetino|Bath mat
Cotton fioc|Cotton swab
Collutorio|Mouthwash
Forbicine|Nail clipper|TAGLIAUNGHIE
Sturalavandini|Plunger
Mattonelle|Tile|PIASTRELLE
''')

nuova('scuola', 'Scuola e cancelleria', '✏️', '''
Matita|Pencil
Penna|Ballpoint pen|BIRO
Gomma|Eraser
Temperino|Pencil sharpener|TEMPERAMATITE
Righello|Ruler
Squadra|Set square
Goniometro|Protractor
Compasso|Compass (drawing tool)
Quaderno|Notebook
Zaino|Backpack|CARTELLA
Astuccio|Pencil case
Forbici|Scissors
Colla|Glue stick|COLLA STICK
Pastelli|Colored pencil|MATITE COLORATE
Pennarelli|Marker pen|PENNARELLO
Evidenziatore|Highlighter
Lavagna|Blackboard
Gesso|Chalk
Calcolatrice|Calculator
Mappamondo|Globe
Pinzatrice|Stapler|SPILLATRICE
Graffetta|Paper clip
Puntina|Drawing pin
Scotch|Adhesive tape|NASTRO ADESIVO
Bianchetto|Correction fluid|CORRETTORE
Diario|Diary
Dizionario|Dictionary
Banco|Desk|SCRIVANIA
Cartellina|File folder
Post-it|Post-it note
''')

nuova('elettro', 'Elettrodomestici', '🔌', '''
Frigorifero|Refrigerator|FRIGO
Lavatrice|Washing machine
Lavastoviglie|Dishwasher
Forno|Oven
Microonde|Microwave oven|FORNO A MICROONDE
Asciugatrice|Clothes dryer
Aspirapolvere|Vacuum cleaner
Ferro da stiro|Clothes iron
Tostapane|Toaster
Frullatore|Blender
Bollitore|Electric kettle
Macchina del caffè|Coffeemaker|MACCHINETTA DEL CAFFÈ
Moka|Moka pot
Robot aspirapolvere|Robotic vacuum cleaner|ROOMBA
Friggitrice ad aria|Air fryer
Ventilatore|Mechanical fan
Condizionatore|Air conditioning|CONDIZIONATORE
Stufa|Space heater|STUFETTA
Televisore|Television set|TV/TELEVISIONE
Piastra per capelli|Hair iron
Sbattitore|Electric mixer|SBATTITORE ELETTRICO
Impastatrice|Stand mixer
Piano cottura|Kitchen stove|FORNELLI
Congelatore|Freezer
Cappa|Kitchen hood
Spremiagrumi|Juicer
Macchina per il pane|Bread machine
Bilancia da cucina|Kitchen scale
Deumidificatore|Dehumidifier
''')

nuova('mobili', 'Mobili', '🛋️', '''
Divano|Couch
Poltrona|Armchair
Sedia|Chair
Tavolo|Table (furniture)
Letto|Bed
Armadio|Wardrobe
Comodino|Nightstand
Libreria|Bookcase
Scrivania|Desk
Cassettiera|Chest of drawers|COMÒ
Sgabello|Stool (seat)
Mensola|Shelf (storage)|SCAFFALE
Credenza|Sideboard
Panca|Bench (furniture)
Culla|Bassinet
Letto a castello|Bunk bed
Amaca|Hammock
Pouf|Ottoman (furniture)
Sedia a dondolo|Rocking chair
Tavolino|Coffee table
Specchiera|Dressing table|TOELETTA
Divano letto|Sofa bed
Attaccapanni|Coat rack
Baule|Chest (furniture)
Lampadario|Chandelier
Lampada|Lamp|ABAT-JOUR
Tappeto|Carpet
Tenda|Curtain
Sedia da ufficio|Office chair
''')

nuova('giardino', 'Giardino e parco giochi', '🌳', '''
Altalena|Swing (seat)
Scivolo|Playground slide
Giostrina|Roundabout (play)|GIOSTRA
Altalena a bilico|Seesaw|DONDOLO
Sabbiera|Sandpit
Barbecue|Barbecue grill
Amaca|Hammock
Tosaerba|Lawn mower
Annaffiatoio|Watering can
Tubo da giardino|Garden hose|TUBO
Rastrello|Rake (tool)
Carriola|Wheelbarrow
Vaso|Flowerpot
Panchina|Bench (furniture)
Fontana|Fountain
Gazebo|Gazebo
Piscina gonfiabile|Inflatable|PISCINA
Trampolino elastico|Trampoline|TRAMPOLINO
Casetta sull'albero|Tree house
Siepe|Hedge
Nano da giardino|Garden gnome
Recinto|Fence|STACCIONATA
Serra|Greenhouse
Spaventapasseri|Scarecrow
Laghetto|Garden pond
Cesoie|Pruning shears
Pala|Shovel
Irrigatore|Irrigation sprinkler
Ombrellone|Patio umbrella
''')

nuova('spiaggia', 'Al mare', '⛱️', '''
Ombrellone|Beach umbrella
Sdraio|Deckchair|LETTINO
Asciugamano|Beach towel|TELO MARE
Secchiello|Bucket
Paletta|Spade|PALETTA
Castello di sabbia|Sandcastle
Infradito|Flip-flops|CIABATTE
Costume da bagno|Swimsuit|COSTUME
Bikini|Bikini
Occhiali da sole|Sunglasses
Crema solare|Sunscreen
Pinne|Swimfin
Maschera|Diving mask
Boccaglio|Snorkel
Salvagente|Lifebuoy
Materassino|Air mattress
Canotto|Inflatable boat
Pedalò|Pedalo
Tavola da surf|Surfboard
Racchettoni|Frescobol|RACCHETTONI
Pallone da spiaggia|Beach ball
Conchiglia|Seashell
Stella marina|Starfish
Faro|Lighthouse
Bagnino|Lifeguard
Granita|Granita
Gelato|Ice cream
Ghiacciolo|Ice pop
Cappello di paglia|Straw hat
Borsa frigo|Cooler
''')

nuova('neve', 'Neve e montagna', '⛷️', '''
Sci|Ski
Snowboard|Snowboard
Slittino|Sled|SLITTA
Pupazzo di neve|Snowman
Palla di neve|Snowball
Seggiovia|Chairlift
Funivia|Aerial tramway
Skilift|Surface lift
Baita|Mountain hut|RIFUGIO
Igloo|Igloo
Ciaspole|Snowshoe
Scarponi|Ski boot
Bastoncini|Ski pole
Casco|Ski helmet
Guanti|Glove
Sciarpa|Scarf
Berretto|Knit cap|CAPPELLO DI LANA
Pattini da ghiaccio|Ice skate|PATTINI
Spazzaneve|Snowplow
Gatto delle nevi|Snow groomer
Valanga|Avalanche
Fiocco di neve|Snowflake
Stalattite di ghiaccio|Icicle|GHIACCIOLO
Motoslitta|Snowmobile
Camino|Fireplace
Cioccolata calda|Hot chocolate
Vin brulé|Mulled wine
Fonduta|Fondue
Bob|Bobsleigh
Sci di fondo|Cross-country skiing|FONDO
''')

nuova('mestieri', 'Mestieri', '🧑‍🚒', '''
Pompiere|Firefighter|VIGILE DEL FUOCO
Poliziotto|Police officer|POLIZIA
Medico|Physician|DOTTORE
Infermiere|Nurse|INFERMIERA
Cuoco|Chef|CHEF
Pizzaiolo|Pizzaiolo
Panettiere|Baker|FORNAIO
Pescatore|Fisherman
Contadino|Farmer|AGRICOLTORE
Muratore|Bricklayer
Idraulico|Plumber
Elettricista|Electrician
Falegname|Carpenter
Meccanico|Mechanic
Postino|Mail carrier
Pilota|Aircraft pilot
Astronauta|Astronaut
Insegnante|Teacher|MAESTRA/PROFESSORE
Barbiere|Barber|PARRUCCHIERE
Sarto|Tailor
Calzolaio|Shoemaking
Giardiniere|Gardener
Veterinario|Veterinarian
Dentista|Dentist
Fotografo|Photographer
Pittore|Painter and decorator|IMBIANCHINO
Cameriere|Waiter
Barista|Bartender
Macellaio|Butcher
Spazzacamino|Chimney sweep
Fabbro|Blacksmith
Minatore|Miner
Bagnino|Lifeguard
Giudice|Judge
Sommozzatore|Underwater diving|SUB
''')

nuova('edifici', 'Edifici', '🏠', '''
Casa|House
Grattacielo|Skyscraper
Chiesa|Church (building)
Castello|Castle
Faro|Lighthouse
Mulino a vento|Windmill
Fienile|Barn
Igloo|Igloo
Capanna|Hut
Palafitta|Stilt house
Tenda|Tent
Moschea|Mosque
Tempio|Temple
Pagoda|Pagoda
Stadio|Stadium
Ospedale|Hospital
Scuola|School
Stazione|Train station
Aeroporto|Airport
Ponte|Bridge
Torre|Tower
Piramide|Pyramid
Palazzo|Palace
Villa|Villa
Baita|Log cabin
Condominio|Apartment building|PALAZZINA
Teatro|Theatre
Biblioteca|Library
Museo|Museum
Supermercato|Supermarket
Fabbrica|Factory
Trullo|Trullo
Casa sull'albero|Tree house
''')

nuova('strada', 'Per strada', '🚦', '''
Semaforo|Traffic light
Lampione|Street light
Strisce pedonali|Zebra crossing
Tombino|Manhole cover
Marciapiede|Sidewalk
Cassetta postale|Post box|BUCA DELLE LETTERE
Idrante|Fire hydrant
Panchina|Bench (furniture)
Fermata dell'autobus|Bus stop
Cestino|Waste container|BIDONE
Cassonetto|Dumpster
Parchimetro|Parking meter
Cabina telefonica|Telephone booth
Rotatoria|Roundabout
Cono stradale|Traffic cone|BIRILLO
Guardrail|Guard rail
Dosso|Speed bump
Edicola|Newsagent's shop
Fontanella|Drinking fountain
Rastrelliera|Bicycle parking rack|PORTABICI
Pista ciclabile|Bike lane
Autovelox|Traffic enforcement camera
Monopattino|Scooter (motorcycle)|SCOOTER
Strisce blu|Parking space|PARCHEGGIO
Benzinaio|Filling station|DISTRIBUTORE
Casello|Toll road|PEDAGGIO
Galleria|Tunnel
Sottopassaggio|Underpass
Vigile|Traffic police
Graffiti|Graffiti
''')

nuova('segnali', 'Segnali stradali', '🛑', '''
Stop|Stop sign
Dare precedenza|Yield sign|PRECEDENZA
Divieto di accesso|No entry sign|SENSO VIETATO
Divieto di sosta|No parking sign
Limite di velocità|Speed limit
Senso unico|One-way traffic
Rotatoria|Roundabout sign
Attraversamento pedonale|Pedestrian crossing sign
Lavori in corso|Road works sign|LAVORI
Curva pericolosa|Curve sign
Animali selvatici|Deer crossing|CERVO
Passaggio a livello|Level crossing
Strada sdrucciolevole|Slippery road sign
Divieto di sorpasso|No overtaking sign
Parcheggio|Parking sign|P
Ospedale|Hospital sign
Uscita di emergenza|Exit sign|USCITA
Divieto di fumo|No smoking sign|VIETATO FUMARE
Pericolo generico|Warning sign|PERICOLO
Bambini|Children crossing sign
Autostrada|Motorway sign
Strada chiusa|Road closed sign
Caduta massi|Falling rocks sign
Cartello marrone|Tourist sign
Segnale di fine|End of restriction sign
Area di servizio|Rest area
''')

nuova('cantiere', 'Mezzi da cantiere', '🚜', '''
Ruspa|Bulldozer|BULLDOZER
Escavatore|Excavator|SCAVATRICE
Gru|Crane (machine)
Betoniera|Concrete mixer
Camion|Dump truck|CAMION RIBALTABILE
Trattore|Tractor
Rullo compressore|Road roller|SCHIACCIASASSI
Muletto|Forklift
Mietitrebbia|Combine harvester
Terna|Backhoe loader
Pala gommata|Wheel tractor-scraper|PALA MECCANICA
Martello pneumatico|Jackhammer
Autogru|Mobile crane
Asfaltatrice|Asphalt paver
Spazzatrice|Street sweeper
Camion dei pompieri|Fire engine|AUTOPOMPA
Carro attrezzi|Tow truck
Camion dei rifiuti|Garbage truck
Piattaforma aerea|Aerial work platform
Gru a torre|Tower crane
Trivella|Drilling rig
Carrello elevatore|Telehandler
Mini escavatore|Compact excavator
Ponteggio|Scaffolding|IMPALCATURA
Betoniera a mano|Wheelbarrow|CARRIOLA
''')

nuova('natale', 'Natale', '🎄', '''
Albero di Natale|Christmas tree
Babbo Natale|Santa Claus
Renna|Reindeer
Presepe|Nativity scene
Panettone|Panettone
Pandoro|Pandoro
Torrone|Torrone
Pallina di Natale|Christmas ornament|PALLINA
Calza della Befana|Christmas stocking|CALZA
Befana|Befana
Agrifoglio|Ilex aquifolium
Vischio|Viscum album
Stella di Natale|Poinsettia
Bastoncino di zucchero|Candy cane
Pan di zenzero|Gingerbread|OMINO DI PAN DI ZENZERO
Ghirlanda|Wreath
Slitta|Sled
Campanella|Bell
Regali|Gift|REGALO
Candela|Candle
Luci di Natale|Christmas lights|LUCINE
Elfo|Christmas elf
Calendario dell'Avvento|Advent calendar
Pupazzo di neve|Snowman
Mercatino di Natale|Christmas market
Schiaccianoci|Nutcracker
Angioletto|Angel
Cometa|Star of Bethlehem
Vin brulé|Mulled wine
Struffoli|Struffoli
''')

nuova('halloween', 'Halloween', '🎃', '''
Zucca intagliata|Jack-o'-lantern|ZUCCA
Fantasma|Ghost
Strega|Witch|STREGHE
Scheletro|Human skeleton
Teschio|Human skull
Pipistrello|Bat
Ragnatela|Spider web
Ragno|Spider
Gatto nero|Black cat
Vampiro|Vampire
Mummia|Mummy
Zombie|Zombie
Lupo mannaro|Werewolf
Scopa|Broom
Calderone|Cauldron
Bara|Coffin
Lapide|Headstone
Cimitero|Cemetery
Castello stregato|Haunted house|CASA STREGATA
Caramelle|Candy
Maschera|Mask
Candela|Candle
Gufo|Owl
Corvo|Common raven
Frankenstein|Frankenstein's monster
Falce|Scythe
Spaventapasseri|Scarecrow
Mela caramellata|Candy apple
''')

nuova('campeggio', 'Campeggio', '⛺', '''
Tenda|Tent
Sacco a pelo|Sleeping bag
Falò|Bonfire|FUOCO
Torcia|Flashlight
Lanterna|Lantern
Zaino|Backpack
Bussola|Compass
Mappa|Map|CARTINA
Coltellino svizzero|Swiss Army knife
Borraccia|Water bottle
Fornelletto|Portable stove|FORNELLINO
Camper|Recreational vehicle|CAMPER
Roulotte|Caravan (trailer)
Amaca|Hammock
Marshmallow|Marshmallow
Binocolo|Binoculars
Corda|Rope
Accetta|Hatchet
Materassino|Sleeping pad
Repellente|Insect repellent|ANTIZANZARE
Canoa|Canoe
Canna da pesca|Fishing rod
Scarponi|Hiking boot
Bastoncini|Trekking pole
Sedia pieghevole|Folding chair
Ghiacciaia|Cooler|BORSA FRIGO
Gavetta|Mess kit
Fiammiferi|Match|FIAMMIFERO
Moschettone|Carabiner
''')

nuova('gioielli', 'Gioielli', '💍', '''
Anello|Ring (jewellery)
Collana|Necklace
Orecchini|Earring
Braccialetto|Bracelet
Orologio|Watch
Spilla|Brooch
Corona|Crown
Diadema|Tiara|TIARA
Ciondolo|Pendant
Medaglione|Locket
Fede nuziale|Wedding ring|FEDE
Anello di fidanzamento|Engagement ring|SOLITARIO
Perle|Pearl|PERLA
Cavigliera|Anklet
Piercing|Body piercing
Gemelli|Cufflink
Fermacravatta|Tie clip
Cammeo|Cameo (carving)
Rosario|Rosary
Catenina|Chain|CATENA
Diamante|Diamond
Smeraldo|Emerald
Rubino|Ruby
Zaffiro|Sapphire
Portagioie|Jewellery box
Bracciale tennis|Tennis bracelet
''')

nuova('trucco', 'Trucco e bellezza', '💄', '''
Rossetto|Lipstick
Mascara|Mascara
Smalto|Nail polish
Fondotinta|Foundation (cosmetics)
Cipria|Face powder
Fard|Rouge (cosmetics)|BLUSH
Ombretto|Eye shadow
Matita per occhi|Eye liner|EYELINER
Pennello da trucco|Cosmetic brush|PENNELLO
Specchietto|Compact (cosmetics)
Lucidalabbra|Lip gloss
Burrocacao|Lip balm
Ciglia finte|Artificial eyelashes
Piegaciglia|Eyelash curler
Pinzette|Tweezers
Lima per unghie|Nail file
Smalto semipermanente|Gel nails|GEL
Crema|Cream (pharmaceutical)
Maschera viso|Face mask (cosmetics)
Profumo|Perfume
Piastra|Hair iron
Bigodini|Hair roller
Phon|Hair dryer
Spugnetta|Makeup sponge|BEAUTY BLENDER
Struccante|Cleanser
Dischetti di cotone|Cotton pad
Tatuaggio|Tattoo
Henné|Henna
''')

nuova('cappelli', 'Cappelli', '🎩', '''
Cilindro|Top hat
Bombetta|Bowler hat
Cappello da cowboy|Cowboy hat|COWBOY
Sombrero|Sombrero
Berretto da baseball|Baseball cap|CAPPELLINO
Basco|Beret
Coppola|Flat cap
Panama|Panama hat
Fedora|Fedora
Cuffia|Knit cap|BERRETTO DI LANA
Elmetto|Combat helmet
Casco|Motorcycle helmet
Corona|Crown
Cappello da chef|Toque|TOQUE
Cappello da strega|Witch hat
Cappello da pirata|Tricorne|TRICORNO
Fez|Fez
Turbante|Turban
Cappello di paglia|Straw hat
Colbacco|Ushanka
Feluca|Bicorne|BICORNO
Mitra|Mitre
Elmo|Helmet
Sombrero vietnamita|Asian conical hat
Cappello da pescatore|Bucket hat|BUCKET HAT
Visiera|Visor
Cappuccio|Hood (headgear)
Cappello da festa|Party hat
Tocco|Square academic cap
''')

nuova('scarpe', 'Scarpe', '👟', '''
Scarpe da ginnastica|Sneakers|SNEAKERS
Stivali|Boot|STIVALE
Infradito|Flip-flops
Sandali|Sandal
Mocassini|Moccasin|MOCASSINO
Décolleté|Pump (shoe)|TACCO
Ciabatte|Slipper|PANTOFOLE
Ballerine|Ballet flat
Zoccoli|Clog|ZOCCOLO
Scarponi|Hiking boot
Stivali di gomma|Wellington boot
Anfibi|Combat boot
Scarpe da calcio|Football boot|SCARPINI
Scarpette da danza|Pointe shoe|PUNTE
Pattini a rotelle|Roller skates|PATTINI
Espadrillas|Espadrille
Stringate|Oxford shoe|FRANCESINE
Zeppe|Wedge (shoe)|ZEPPA
Crocs|Crocs
Converse|Chuck Taylor All-Stars|ALL STAR
Stivali texani|Cowboy boot
Babbucce|Babouche
Scarpe col tacco a spillo|Stiletto heel|TACCO A SPILLO
Polacchine|Chukka boot
Ugg|Ugg boots
Lacci|Shoelaces|STRINGHE
''')

nuova('ospedale', 'Dal dottore', '🩺', '''
Stetoscopio|Stethoscope
Siringa|Syringe
Termometro|Medical thermometer
Cerotto|Adhesive bandage
Benda|Bandage
Ambulanza|Ambulance
Sedia a rotelle|Wheelchair
Stampelle|Crutch|STAMPELLA
Gesso|Orthopedic cast
Radiografia|Radiography|RAGGI X
Pillola|Tablet (pharmacy)|PASTIGLIA/COMPRESSA
Sciroppo|Syrup
Mascherina|Surgical mask
Guanti|Medical glove
Barella|Stretcher
Flebo|Intravenous therapy
Misuratore di pressione|Sphygmomanometer|SFIGMOMANOMETRO
Defibrillatore|Defibrillation
Microscopio|Microscope
Bisturi|Scalpel
Camice|White coat
Cassetta del pronto soccorso|First aid kit|PRONTO SOCCORSO
Elicottero ambulanza|Air medical services|ELISOCCORSO
Abbassalingua|Tongue depressor
Apparecchio per i denti|Dental braces|APPARECCHIO
Occhiali|Glasses
Lenti a contatto|Contact lens
Risonanza magnetica|Magnetic resonance imaging
''')

nuova('laboratorio', 'Laboratorio', '🔬', '''
Microscopio|Microscope
Provetta|Test tube
Becher|Beaker (laboratory equipment)
Beuta|Erlenmeyer flask
Pipetta|Pipette
Bunsen|Bunsen burner|BECCO BUNSEN
Capsula di Petri|Petri dish|PIASTRA DI PETRI
Imbuto|Funnel
Magnete|Magnet|CALAMITA
Lente d'ingrandimento|Magnifying glass
Telescopio|Telescope
Bilancia|Analytical balance
Termometro|Thermometer
Cronometro|Stopwatch
Camice|Lab coat
Occhiali protettivi|Goggles
Prisma|Prism (optics)
Pila|Battery (electricity)|BATTERIA
Lampadina|Incandescent light bulb
Molecola|Molecule
Atomo|Atom
DNA|DNA
Cellula|Cell (biology)
Robot|Robot
Centrifuga|Laboratory centrifuge
Mortaio|Mortar and pestle
Cilindro graduato|Graduated cylinder
Tavola periodica|Periodic table
''')

nuova('metalli', 'Metalli e materiali', '⚗️', '''
Oro|Gold
Argento|Silver
Rame|Copper
Ferro|Iron
Alluminio|Aluminium
Piombo|Lead
Stagno|Tin
Zinco|Zinc
Mercurio|Mercury (element)
Platino|Platinum
Titanio|Titanium
Bronzo|Bronze
Ottone|Brass
Acciaio|Steel
Carbone|Coal
Diamante|Diamond
Legno|Wood
Vetro|Glass
Plastica|Plastic
Gomma|Natural rubber
Sughero|Cork (material)
Marmo|Marble
Granito|Granite
Cemento|Concrete
Mattone|Brick
Carta|Paper
Cartone|Cardboard
Lana|Wool
Cotone|Cotton
Seta|Silk
Cuoio|Leather|PELLE
Ceramica|Ceramic
''')

nuova('palestra', 'In palestra', '🏋️', '''
Manubri|Dumbbell|MANUBRIO
Bilanciere|Barbell
Kettlebell|Kettlebell
Tapis roulant|Treadmill
Cyclette|Stationary bicycle
Panca|Weight training bench|PANCA PIANA
Corda per saltare|Jump rope|CORDA
Tappetino|Yoga mat
Palla medica|Medicine ball
Fitball|Exercise ball|PALLA SVIZZERA
Elastico|Resistance band
Sbarra|Pull-up bar|SBARRA PER TRAZIONI
Ellittica|Elliptical trainer
Vogatore|Indoor rower
Sacco da boxe|Punching bag
Guantoni|Boxing glove
Step|Step aerobics
Piegamenti|Push-up|FLESSIONI
Addominali|Crunch (exercise)
Squat|Squat (exercise)
Plank|Plank (exercise)
Trazioni|Pull-up (exercise)
Stacco da terra|Deadlift
Spinning|Indoor cycling
Yoga|Yoga
Pilates|Pilates
Borraccia|Water bottle
Anelli|Rings (gymnastics)
''')

nuova('tavolo', 'Giochi da tavolo e carte', '🎲', '''
Scacchi|Chess
Dama|Draughts
Backgammon|Backgammon
Domino|Dominoes
Dadi|Dice|DADO
Carte da gioco|Playing card|CARTE
Carte napoletane|Neapolitan cards
Tombola|Tombola (game)|BINGO
Monopoli|Monopoly (game)|MONOPOLY
Scarabeo|Scrabble
Risiko|Risk (game)
Cluedo|Cluedo
Gioco dell'oca|Game of the Goose
Forza quattro|Connect Four
Battaglia navale|Battleship (game)
Mahjong|Mahjong
Go|Go (game)
Shangai|Pick-up sticks
Jenga|Jenga
Twister|Twister (game)
Indovina chi|Guess Who?
Uno|Uno (card game)
Mercante in fiera|Mercante in fiera
Tris|Tic-tac-toe
Puzzle|Jigsaw puzzle
Roulette|Roulette
Biliardo|Billiards
Calcio balilla|Table football|BIGLIARDINO
Ping pong|Table tennis
Freccette|Darts
Poker|Poker
''')

nuova('lunapark', 'Luna park', '🎡', '''
Ruota panoramica|Ferris wheel
Montagne russe|Roller coaster
Autoscontro|Bumper cars|AUTOSCONTRI
Giostra dei cavalli|Carousel|GIOSTRA
Casa degli specchi|House of mirrors
Tazze rotanti|Teacups (ride)|TAZZE
Tiro a segno|Shooting gallery
Zucchero filato|Cotton candy
Mela caramellata|Candy apple
Popcorn|Popcorn
Treno fantasma|Ghost train
Nave pirata|Pirate ship (ride)
Torre di caduta|Drop tower
Rapide|River rapids ride
Calcinculo|Chair-o-plane
Tagadà|Tagada (ride)
Pesca dei paperi|Hook-a-duck|PESCA DELLE PAPERELLE
Gonfiabile|Inflatable castle|CASTELLO GONFIABILE
Clown|Clown
Giocoliere|Juggling
Acrobata|Acrobatics
Circo|Circus
Palloncini|Toy balloon|PALLONCINO
Trenino|Miniature railway
Peluche|Stuffed toy
Gardaland|Gardaland
Disneyland|Disneyland Park (Paris)
''')

nuova('console', 'Console e videogiochi', '🎮', '''
PlayStation|PlayStation (console)
PlayStation 2|PlayStation 2
PlayStation 4|PlayStation 4
PlayStation 5|PlayStation 5
Xbox|Xbox (console)
Xbox 360|Xbox 360
Nintendo Switch|Nintendo Switch
Wii|Wii
Game Boy|Game Boy
Game Boy Advance|Game Boy Advance
Nintendo DS|Nintendo DS
Nintendo 64|Nintendo 64
Super Nintendo|Super Nintendo Entertainment System|SNES
NES|Nintendo Entertainment System
GameCube|GameCube
Sega Mega Drive|Sega Genesis|MEGA DRIVE
Atari 2600|Atari 2600
Commodore 64|Commodore 64
PSP|PlayStation Portable
Steam Deck|Steam Deck
Joystick|Joystick
Joypad|Gamepad|CONTROLLER
Cabinato|Arcade cabinet|SALA GIOCHI
Tetris|Tetris
Pac-Man|Pac-Man
Visore VR|Virtual reality headset|REALTÀ VIRTUALE
Tamagotchi|Tamagotchi
Wii Remote|Wii Remote
''')

nuova('calciatori', 'Calciatori famosi', '⚽', '''
Lionel Messi|Lionel Messi|MESSI
Cristiano Ronaldo|Cristiano Ronaldo|RONALDO/CR7
Kylian Mbappé|Kylian Mbappé|MBAPPÉ
Erling Haaland|Erling Haaland|HAALAND
Neymar|Neymar
Zlatan Ibrahimović|Zlatan Ibrahimović|IBRAHIMOVIC/IBRA
Francesco Totti|Francesco Totti|TOTTI
Alessandro Del Piero|Alessandro Del Piero|DEL PIERO
Gianluigi Buffon|Gianluigi Buffon|BUFFON
Andrea Pirlo|Andrea Pirlo|PIRLO
Paolo Maldini|Paolo Maldini|MALDINI
Roberto Baggio|Roberto Baggio|BAGGIO
Diego Maradona|Diego Maradona|MARADONA
Pelé|Pelé
Ronaldinho|Ronaldinho
Kaká|Kaká
Luka Modrić|Luka Modrić|MODRIC
Mohamed Salah|Mohamed Salah|SALAH
Robert Lewandowski|Robert Lewandowski|LEWANDOWSKI
Kevin De Bruyne|Kevin De Bruyne|DE BRUYNE
Gianluigi Donnarumma|Gianluigi Donnarumma|DONNARUMMA
Lautaro Martínez|Lautaro Martínez|LAUTARO
Rafael Leão|Rafael Leão|LEAO
Nicolò Barella|Nicolò Barella|BARELLA
Ciro Immobile|Ciro Immobile|IMMOBILE
Daniele De Rossi|Daniele De Rossi|DE ROSSI
Fabio Cannavaro|Fabio Cannavaro|CANNAVARO
Zinedine Zidane|Zinedine Zidane|ZIDANE
David Beckham|David Beckham|BECKHAM
Andrés Iniesta|Andrés Iniesta|INIESTA
Jude Bellingham|Jude Bellingham|BELLINGHAM
Vinícius Júnior|Vinícius Júnior|VINICIUS
Lamine Yamal|Lamine Yamal|YAMAL
''')

nuova('sportivi', 'Campioni dello sport', '🏆', '''
Valentino Rossi|Valentino Rossi
Jannik Sinner|Jannik Sinner|SINNER
Roger Federer|Roger Federer|FEDERER
Rafael Nadal|Rafael Nadal|NADAL
Novak Djokovic|Novak Djokovic|DJOKOVIC
Serena Williams|Serena Williams
Usain Bolt|Usain Bolt|BOLT
Michael Jordan|Michael Jordan|JORDAN
LeBron James|LeBron James|LEBRON
Kobe Bryant|Kobe Bryant|KOBE
Stephen Curry|Stephen Curry|CURRY
Michael Schumacher|Michael Schumacher|SCHUMACHER
Lewis Hamilton|Lewis Hamilton|HAMILTON
Max Verstappen|Max Verstappen|VERSTAPPEN
Charles Leclerc|Charles Leclerc|LECLERC
Federica Pellegrini|Federica Pellegrini|PELLEGRINI
Michael Phelps|Michael Phelps|PHELPS
Alberto Tomba|Alberto Tomba|TOMBA
Sofia Goggia|Sofia Goggia|GOGGIA
Gianmarco Tamberi|Gianmarco Tamberi|TAMBERI
Marcell Jacobs|Lamont Marcell Jacobs|JACOBS
Muhammad Ali|Muhammad Ali|ALI
Mike Tyson|Mike Tyson|TYSON
Tiger Woods|Tiger Woods
Simone Biles|Simone Biles|BILES
Marc Márquez|Marc Márquez|MARQUEZ
Francesco Bagnaia|Francesco Bagnaia|BAGNAIA/PECCO
Ayrton Senna|Ayrton Senna|SENNA
Marco Pantani|Marco Pantani|PANTANI
Bebe Vio|Bebe Vio
Tadej Pogačar|Tadej Pogačar|POGACAR
Carlos Alcaraz|Carlos Alcaraz|ALCARAZ
''')

nuova('cantanti', 'Cantanti internazionali', '🎤', '''
Taylor Swift|Taylor Swift
Beyoncé|Beyoncé
Rihanna|Rihanna
Lady Gaga|Lady Gaga
Ed Sheeran|Ed Sheeran
Justin Bieber|Justin Bieber
Ariana Grande|Ariana Grande
Billie Eilish|Billie Eilish
Dua Lipa|Dua Lipa
The Weeknd|The Weeknd
Bruno Mars|Bruno Mars
Shakira|Shakira
Adele|Adele
Michael Jackson|Michael Jackson
Madonna|Madonna
Elvis Presley|Elvis Presley|ELVIS
Freddie Mercury|Freddie Mercury
Eminem|Eminem
Drake|Drake (musician)
Harry Styles|Harry Styles
Katy Perry|Katy Perry
Bad Bunny|Bad Bunny
Coldplay|Chris Martin|CHRIS MARTIN
Elton John|Elton John
Snoop Dogg|Snoop Dogg
Kanye West|Kanye West|YE
Miley Cyrus|Miley Cyrus
Selena Gomez|Selena Gomez
Sabrina Carpenter|Sabrina Carpenter
Post Malone|Post Malone
Olivia Rodrigo|Olivia Rodrigo
Bob Marley|Bob Marley
''')

nuova('cantantiit', 'Cantanti italiani', '🎶', '''
Vasco Rossi|Vasco Rossi|VASCO
Laura Pausini|Laura Pausini|PAUSINI
Eros Ramazzotti|Eros Ramazzotti|RAMAZZOTTI
Tiziano Ferro|Tiziano Ferro
Jovanotti|Jovanotti
Ligabue|Luciano Ligabue
Gianna Nannini|Gianna Nannini
Zucchero|Zucchero Fornaciari
Andrea Bocelli|Andrea Bocelli|BOCELLI
Måneskin|Damiano David|DAMIANO
Marco Mengoni|Marco Mengoni|MENGONI
Elodie|Elodie (singer)
Annalisa|Annalisa (singer)
Mahmood|Mahmood (singer)
Blanco|Blanco (singer)
Ultimo|Ultimo (singer)
Sfera Ebbasta|Sfera Ebbasta
Lazza|Lazza
Geolier|Geolier
Fedez|Fedez
J-Ax|J-Ax
Gianni Morandi|Gianni Morandi|MORANDI
Adriano Celentano|Adriano Celentano|CELENTANO
Mina|Mina (Italian singer)
Lucio Dalla|Lucio Dalla|DALLA
Pino Daniele|Pino Daniele
Fabrizio De André|Fabrizio De André|DE ANDRÈ
Giorgia|Giorgia (singer)
Elisa|Elisa (Italian singer)
Emma Marrone|Emma Marrone|EMMA
Max Pezzali|Max Pezzali|PEZZALI
Cesare Cremonini|Cesare Cremonini|CREMONINI
Angelina Mango|Angelina Mango
Tananai|Tananai
Achille Lauro|Achille Lauro
''')

nuova('attori', 'Attori famosi', '🎬', '''
Leonardo DiCaprio|Leonardo DiCaprio|DICAPRIO
Brad Pitt|Brad Pitt
Johnny Depp|Johnny Depp
Tom Cruise|Tom Cruise
Tom Hanks|Tom Hanks
Will Smith|Will Smith
Scarlett Johansson|Scarlett Johansson
Jennifer Lawrence|Jennifer Lawrence
Angelina Jolie|Angelina Jolie
Margot Robbie|Margot Robbie
Zendaya|Zendaya
Tom Holland|Tom Holland
Robert Downey Jr.|Robert Downey Jr.|ROBERT DOWNEY JR
Keanu Reeves|Keanu Reeves
Dwayne Johnson|Dwayne Johnson|THE ROCK
Morgan Freeman|Morgan Freeman
Al Pacino|Al Pacino
Robert De Niro|Robert De Niro|DE NIRO
Meryl Streep|Meryl Streep
Julia Roberts|Julia Roberts
Emma Watson|Emma Watson
Daniel Radcliffe|Daniel Radcliffe
Timothée Chalamet|Timothée Chalamet|CHALAMET
Ryan Gosling|Ryan Gosling
Ryan Reynolds|Ryan Reynolds
Jim Carrey|Jim Carrey
Sophia Loren|Sophia Loren
Roberto Benigni|Roberto Benigni|BENIGNI
Pierfrancesco Favino|Pierfrancesco Favino|FAVINO
Monica Bellucci|Monica Bellucci|BELLUCCI
Checco Zalone|Checco Zalone|ZALONE
Jackie Chan|Jackie Chan
Marilyn Monroe|Marilyn Monroe
Charlie Chaplin|Charlie Chaplin|CHARLOT
''')

nuova('stadi', 'Stadi famosi', '🏟️', '''
San Siro|San Siro
Stadio Olimpico|Stadio Olimpico|OLIMPICO
Stadio Maradona|Stadio Diego Armando Maradona|MARADONA/SAN PAOLO
Allianz Stadium|Juventus Stadium|JUVENTUS STADIUM
Camp Nou|Camp Nou
Santiago Bernabéu|Santiago Bernabéu Stadium|BERNABEU
Wembley|Wembley Stadium
Old Trafford|Old Trafford
Anfield|Anfield
Maracanã|Maracanã Stadium|MARACANA
Allianz Arena|Allianz Arena
Signal Iduna Park|Westfalenstadion|WESTFALENSTADION
Parco dei Principi|Parc des Princes
Stade de France|Stade de France
La Bombonera|La Bombonera|BOMBONERA
Colosseo|Colosseum
Arena di Verona|Verona Arena
Madison Square Garden|Madison Square Garden
Stadio Azteca|Estadio Azteca|AZTECA
Nido d'Uccello|Beijing National Stadium
Wimbledon|Centre Court
Autodromo di Monza|Monza Circuit|MONZA
Tottenham Hotspur Stadium|Tottenham Hotspur Stadium
Emirates Stadium|Emirates Stadium
Stadio Artemio Franchi|Stadio Artemio Franchi|FRANCHI
Stadio Dall'Ara|Stadio Renato Dall'Ara|DALL'ARA
''')

nuova('ponti', 'Ponti famosi', '🌉', '''
Golden Gate|Golden Gate Bridge
Tower Bridge|Tower Bridge
Ponte di Brooklyn|Brooklyn Bridge
Ponte di Rialto|Rialto Bridge|RIALTO
Ponte Vecchio|Ponte Vecchio
Ponte dei Sospiri|Bridge of Sighs
Ponte Carlo|Charles Bridge
Ponte di Sydney|Sydney Harbour Bridge
Ponte di Øresund|Øresund Bridge
Ponte Sant'Angelo|Ponte Sant'Angelo
Ponte di Millau|Millau Viaduct|VIADOTTO DI MILLAU
Pont Neuf|Pont Neuf
Ponte Alessandro III|Pont Alexandre III
Ponte Galata|Galata Bridge
Ponte di Mostar|Stari Most|STARI MOST
Ponte della Costituzione|Ponte della Costituzione|PONTE DI CALATRAVA
Ponte del Diavolo|Ponte della Maddalena
Ponte Morandi|Ponte Morandi
Ponte di Tsing Ma|Tsing Ma Bridge
Ponte Akashi Kaikyō|Akashi Kaikyō Bridge
Ponte 25 de Abril|25 de Abril Bridge
Ponte Vasco da Gama|Vasco da Gama Bridge
Ponte di Chengyang|Chengyang Bridge
Ponte di Forth|Forth Bridge
Ponte di Erasmo|Erasmus Bridge
Ponte di vetro|Zhangjiajie Glass Bridge|PONTE DI VETRO DI ZHANGJIAJIE
''')

nuova('castelli', 'Castelli', '🏰', '''
Neuschwanstein|Neuschwanstein Castle
Castel Sant'Angelo|Castel Sant'Angelo
Castello Sforzesco|Sforza Castle
Castel del Monte|Castel del Monte, Apulia
Castel dell'Ovo|Castel dell'Ovo
Maschio Angioino|Castel Nuovo
Castello di Miramare|Miramare Castle|MIRAMARE
Castello Estense|Castello Estense
Castello di Windsor|Windsor Castle|WINDSOR
Torre di Londra|Tower of London
Castello di Edimburgo|Edinburgh Castle
Castello di Bran|Bran Castle|CASTELLO DI DRACULA
Mont-Saint-Michel|Mont-Saint-Michel
Castello di Chambord|Château de Chambord|CHAMBORD
Alhambra|Alhambra
Castello di Himeji|Himeji Castle
Castello di Praga|Prague Castle
Reggia di Caserta|Royal Palace of Caserta|CASERTA
Versailles|Palace of Versailles|REGGIA DI VERSAILLES
Castello di Fénis|Fénis Castle|FENIS
Rocca di Gradara|Gradara Castle|GRADARA
Castello di Malbork|Malbork Castle
Castello di Hohenzollern|Hohenzollern Castle
Castello di Eilean Donan|Eilean Donan
Cremlino|Moscow Kremlin
Castello Aragonese|Castello Aragonese|ISCHIA
Castello di Hogwarts|Alnwick Castle|ALNWICK
''')

nuova('mitologia', 'Dei e mitologia', '⚡', '''
Zeus|Zeus|GIOVE
Poseidone|Poseidon|NETTUNO
Ade|Hades|PLUTONE
Atena|Athena|MINERVA
Afrodite|Aphrodite|VENERE
Apollo|Apollo
Artemide|Artemis|DIANA
Ares|Ares|MARTE
Ermes|Hermes|MERCURIO
Era|Hera|GIUNONE
Efesto|Hephaestus|VULCANO
Dioniso|Dionysus|BACCO
Ercole|Heracles|ERACLE
Medusa|Medusa
Minotauro|Minotaur
Pegaso|Pegasus
Centauro|Centaur
Ciclope|Cyclops
Sirena|Siren (mythology)
Cerbero|Cerberus
Prometeo|Prometheus
Achille|Achilles
Ulisse|Odysseus|ODISSEO
Cavallo di Troia|Trojan Horse
Thor|Thor
Odino|Odin
Anubi|Anubis
Ra|Ra
Romolo e Remo|Romulus and Remus|LUPA
Fenice|Phoenix (mythology)
Drago|Dragon
Unicorno|Unicorn
''')

nuova('misure', 'Strumenti di misura', '📏', '''
Righello|Ruler
Metro|Tape measure|METRO A NASTRO
Bilancia|Weighing scale
Termometro|Thermometer
Orologio|Clock
Cronometro|Stopwatch
Clessidra|Hourglass
Meridiana|Sundial
Bussola|Compass
Barometro|Barometer
Contachilometri|Odometer
Tachimetro|Speedometer
Livella|Spirit level
Calibro|Calipers
Goniometro|Protractor
Metronomo|Metronome
Pluviometro|Rain gauge
Anemometro|Anemometer
Sismografo|Seismometer|SISMOMETRO
Contatore|Electricity meter
Misurino|Measuring cup
Termostato|Thermostat
Sestante|Sextant
Calendario|Calendar
Pedometro|Pedometer|CONTAPASSI
Manometro|Pressure measurement
''')

D['categorie'] = sorted(D['categorie'], key=lambda c: c['nome'])
json.dump(D, open(P, 'w'), ensure_ascii=False, indent=1)
print(len(D['categorie']), 'categorie,', sum(len(c['voci']) for c in D['categorie']), 'voci')
