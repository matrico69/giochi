#!/usr/bin/env python3
# ============================================================
#  🛒 PREZZI VERI per "Il Prezzo è Giusto" (17/12/2026, richiesta di Marco)
#  Scarica da Open Prices (prices.openfoodfacts.org, dati aperti ODbL: scontrini veri
#  caricati dalla gente) i prezzi dei supermercati con la FOTO del prodotto (Open Food Facts)
#  e scrive giochi/prezzo/supermercato.json. Prima tutti quelli in ITALIA, poi i prodotti
#  di marche famose comprati in altri paesi europei (stessi prodotti che conosciamo).
#  Lo lancia il robot .github/workflows/prezzi.yml (qui nel workspace non c'è internet).
# ============================================================
import json, time, urllib.request, urllib.parse, os, re, sys

API = 'https://prices.openfoodfacts.org/api/v1/prices'
OUT = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'prezzo', 'supermercato.json')
MAX = 2500
PAESI_EXTRA = ['FR', 'ES', 'DE', 'BE', 'NL', 'AT', 'PT', 'LU', 'IE', 'CH']
MARCHE = ['nutella', 'ferrero', 'kinder', 'barilla', 'coca-cola', 'coca cola', 'lindt', 'haribo', 'milka', 'nestl', 'danone',
  'red bull', 'pringles', 'lavazza', 'mulino bianco', 'heinz', 'kellogg', 'oreo', 'pepsi', 'fanta', 'sprite', 'monster', 'activia',
  'philadelphia', 'président', 'president', 'galbani', 'twix', 'mars', 'snickers', 'm&m', 'bonne maman', 'nescaf', 'evian', 'san pellegrino',
  'sanpellegrino', 'perrier', "lay's", 'lays', 'doritos', 'ritter sport', 'toblerone', "côte d'or", 'cote d or', 'knorr', 'hellmann',
  'ben & jerry', 'magnum', 'algida', 'carte d', 'buitoni', 'de cecco', 'rummo', 'garofalo', 'mutti', 'cirio', 'rio mare', 'findus',
  'loacker', 'pavesi', 'balocco', 'parmalat', 'granarolo', 'müller', 'muller', 'yakult', 'alpro', 'oatly', 'nesquik', 'kit kat', 'kitkat',
  'smarties', 'bounty', 'maltesers', 'tic tac', 'mentos', 'chupa', 'hariboo', 'lipton', 'schweppes', 'san benedetto', 'levissima',
  'heineken', 'peroni', 'moretti', 'corona', 'carlsberg', 'beck', 'guinness', 'jack daniel', 'bacardi', 'martini', 'aperol', 'campari',
  'illy', 'kimbo', 'segafredo', 'nespresso', 'dolce gusto', 'barilla', 'philips', 'gillette', 'nivea', 'colgate', 'dove', 'pantene']

def get(params, tent=4):
    url = API + '?' + urllib.parse.urlencode(params)
    for i in range(tent):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'caciara-prezzo/1.0 (gioco tra amici)'}), timeout=30) as r:
                return json.load(r)
        except Exception as e:
            print('  riprovo', e, file=sys.stderr); time.sleep(2 + i * 3)
    return {'items': []}

def pulito(s):
    return re.sub(r'\s+', ' ', (s or '').strip())

def voce(it):
    p = it.get('product') or {}
    nome = pulito(p.get('product_name') or it.get('product_name'))
    img = p.get('image_url') or ''
    prezzo = it.get('price')
    if not nome or not img or not prezzo or it.get('price_per') or it.get('type') != 'PRODUCT': return None
    if it.get('currency') != 'EUR' or not (0.2 <= float(prezzo) <= 300): return None
    if it.get('price_is_discounted'):                      # prezzo pieno, non in offerta
        prezzo = it.get('price_without_discount') or None
        if not prezzo: return None
    loc = it.get('location') or {}
    marca = pulito((p.get('brands') or '').split(',')[0])
    return {
        'codice': it.get('product_code'),
        'nome': nome[:70], 'marca': marca[:40], 'qta': pulito(p.get('quantity'))[:20],
        'prezzo': round(float(prezzo), 2), 'img': img,
        'negozio': pulito(loc.get('osm_brand') or loc.get('osm_name'))[:30],
        'citta': pulito(loc.get('osm_address_city'))[:30], 'paese': loc.get('osm_address_country_code') or '',
        'data': it.get('date') or '',
    }

def raccogli(paese, pagine, filtro=None):
    out = []
    for pg in range(1, pagine + 1):
        j = get({'currency': 'EUR', 'type': 'PRODUCT', 'size': 100, 'page': pg, 'order_by': '-date',
                 'location__osm_address_country_code': paese})
        items = j.get('items') or []
        for it in items:
            v = voce(it)
            if v and (not filtro or filtro(v)): out.append(v)
        print(f'{paese} pagina {pg}: {len(items)} prezzi, tenuti {len(out)}')
        if pg >= (j.get('pages') or 0) or not items: break
        time.sleep(.4)
    return out

famoso = lambda v: any(m in (v['marca'] + ' ' + v['nome']).lower() for m in MARCHE)
tutti = raccogli('IT', 60)
for c in PAESI_EXTRA:
    if len(tutti) >= MAX * 1.5: break
    tutti += raccogli(c, 25, famoso)

# un prezzo per prodotto: il più recente (prima l'Italia)
per = {}
for v in tutti:
    k = v['codice'] or v['nome'].lower()
    if k not in per or (per[k]['paese'] != 'IT' and v['paese'] == 'IT') or (per[k]['paese'] == v['paese'] and v['data'] > per[k]['data']):
        per[k] = v
lista = sorted(per.values(), key=lambda v: (v['paese'] != 'IT', v['nome']))[:MAX]
for v in lista: v.pop('codice', None)
json.dump({'fonte': 'Open Prices (prices.openfoodfacts.org) · ODbL · foto Open Food Facts', 'aggiornato': time.strftime('%Y-%m-%d'),
           'prodotti': lista}, open(OUT, 'w'), ensure_ascii=False, indent=0)
print('Scritti', len(lista), 'prodotti (', sum(v['paese'] == 'IT' for v in lista), 'in Italia )')
