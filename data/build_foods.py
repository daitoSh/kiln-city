import csv, json, re, sys
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
FDC = Path(sys.argv[1])
FNDDS = FDC / 'FoodData_Central_survey_food_csv_2024-10-31'
SR = FDC / 'FoodData_Central_sr_legacy_food_csv_2018-04'

INDB = {'kcal': 'energy_kcal', 'protein': 'protein_g', 'carbs': 'carb_g', 'fat': 'fat_g', 'fibre': 'fibre_g',
        'sugar': 'freesugar_g', 'calcium': 'calcium_mg', 'iron': 'iron_mg', 'magnesium': 'magnesium_mg',
        'phosphorus': 'phosphorus_mg', 'potassium': 'potassium_mg', 'sodium': 'sodium_mg', 'zinc': 'zinc_mg',
        'vitc': 'vitc_mg', 'b1': 'vitb1_mg', 'b2': 'vitb2_mg', 'b3': 'vitb3_mg', 'b6': 'vitb6_mg', 'folate': 'folate_ug'}
NBR = {'kcal': '208', 'protein': '203', 'carbs': '205', 'fat': '204', 'fibre': '291', 'calcium': '301', 'iron': '303',
       'magnesium': '304', 'phosphorus': '305', 'potassium': '306', 'sodium': '307', 'zinc': '309', 'vitc': '401',
       'b1': '404', 'b2': '405', 'b3': '406', 'b6': '415', 'folate': '435', 'b12': '418', 'vita': '320', 'vitd': '328',
       'satfat': '606', 'totalsugar': '269'}

NOT_VEG = r'chicken|mutton|fish|prawn|keema|meat|lamb|bacon|salami|ham\b|kheema|gushtaba|roghan|machli|jhinga|yakhni|consomme|boti|shammi|masala chops|club sandwich|bolognese|luncheon|submarine'
EGG = r'\begg|omel|\banda\b|\bande\b|meringue|souffle|custard|mousse|mayonnaise|sponge|gateau|\bcake|pastry|french toast|pancake|flan|pavlova|eclair|puff|snow'
VEG_OK = r'eggless|vegetarian egg|vegeterian|vegetarian|without egg|cakes?\)|milk cake|rice cake|eggplant|khoya|soya|bhujia \(potato'
KEEP_FAT = r'burfi|ladoo|cookie|biscuit|chutney|mayonnaise|dressing|icing|pastry|pickle|sauce|baghar|masala|cake|straws|horns|chocolate|sandwich|coffee drops|salad|omelette'
FRIED_FAT = [(r'dahi vada', 9), (r'raita', 5), (r'kadhi', 6), (r'kofta|curry|korma|dum aloo|chaman|jackfruit sabzi|jackfruit/kathal|sweet and sour|chilli paneer|manchurian|yakhni|tomato fish|spaghetti|soup|creamed|spinach and mushroom', 9),
             (r'pulao', 7), (r'uttapam|cheela|appam', 7), (r'poori|bhatura', 20), (r'mathri|namak para|muthia|murukku|sev|papdi|chips', 32),
             (r'gulab|mal ?pua', 13), (r'gunjia|ghujia', 22), (r'samosa|kachori', 17.5), (r'vada', 11), (r'burger|cheese toast', 13),
             (r'bhel|corn chaat|khakhra', 9), (r'fish|kebab|chops|scotch', 13), (r'.', 14)]
DROP = r'premix|powder \(|garam masala|chat masala|kashmiri masala|spice blend|baghar|icing|glace|frosting|flaky pastry|choux pastry|short crust|filling|pickled cabbage|pav bhaji masala|gravy for|infant food|shishu|stock|white sauce|egg sauce|brown sauce|bread sauce|mustard sauce|sajina|aspic|cereal mix|pulse mix|boiled egg|poached egg|fried egg'

CATS = [('Soups & salads', r'\bsoup|\bsalad|\braita|\bstew\b'),
        ('Meat & fish', r'^(?!.*(vegetarian|vegeterian|sandwich|samosa|parantha|pakora|cutlet|pizza|pancake|patties|pie|souffle|biryani|pulao|burger|chowmein|lasagn|spaghetti|macaroni)).*(' + NOT_VEG + r'|nargisi|scotch egg)'),
        ('Chutneys & pickles', r'mayonnaise(?! (sandwich|vegetable))|dressing'),
        ('Rice', r'\brice\b(?! (flakes|kheer|dosa|puttu|murukku|moong|cutlet|upma|dal|flour))(?!.*(sweet|pudding))|pulao|biryani|khich|khitch|tahar|vangi bhat'),
        ('Snacks', r'kaathi roll|spring roll|vada\b|pakora|samosa|cutlet|sandwich|kachori'),
        ('Sabzi', r'paneer (in butter|curry)|kofta curry'),
        ('Sweets', r'coffee (biscuit|ice cream|pear|drops)|chocolate souffle|sorbet|fruit loaf|coconut finger|ginger bread|melting moments|charlotte|orange and pineapple cream|bavarian|fruit delight|cream buns|choux'),
        ('Snacks', r'chowmein|noodle|penne|pasta(?! salad)|fettuccine|spaghetti|macaroni|lasagn|shepherd|handvo|scotch egg'),
        ('Drinks', r'\btea\b|\bchai\b|coffee|juice|sharbat|\blassi|shake|squash|punch|lemonade|cooler|nog|canjee|jal jeera|thandai|smoothie|kehwa|hot cocoa|hot chocolate|panna|sattu drink|kesariya|kanji|ka pani|lem-o|gingo|mintade|milk drink'),
        ('Sweets', r'\bkheer\b|halwa|burfi|ladoo|gulab|rasgulla|rasmalai|murki|payasam|jamun|phirni|kulfi|ice cream|cake|pudding|souffle|mousse|custard|pie\b|tart|biscuit|cookie|pastry|chikki|brittle|shrikhand|rabri|malpua|mal pua|tukre|chum chum|rajbogh|rasbhari|dil bahar|gateau|jam\b|jelly|murabba|marmalade|candy|eclair|chocolate|poda|kesari bath|putharekulu|sorbet|meringue|sweet rice|gunjia|ghujia|fudge|swiss roll|trifle|triffle|orange cream|banana cream|horns|flan|whip|sunday|fool|pavlova|snowball|sauce,? cherry|preserve|sweet couscous|peach melba|butterscotch'),
        ('Breads', r'chapati|roti|parantha|poori|naan|bhatura|thepla|khakhra$|puranpoli|bread roll'),
        ('Breakfast', r'idli|dosa|uttapam|upma|poha|cheela|chilla|appam|puttu|porridge|daliya|dalia|oat|flakes|omelette|bhurji|egg|pancake|jave|pesarattu|cornflakes|sajina|muesli'),
        ('Rice', r'rice|pulao|biryani|khich|khitch|tahar|bhat\b'),
        ('Dal & legumes', r'\bdal\b|sambar|rasam|channa|chickpea|rajmah|lobia|kadhi|moong|masoor|moth|urad|dhansak|lentil|gatte|kidney bean|soya|beans'),
        ('Snacks', r'pakora|samosa|vada|cutlet|kachori|dhokla|bonda|chaat|chat$|bhel|tikki|mathri|namak|muthia|sev\b|papdi|murukku|chips|spring roll|sandwich|burger|pizza|toast|patties|patty|kaathi|murmura|puff|gobi 65|manchurian|fritter|cheese ball|namkeen|mixture|pav bhaji|popcorn|straws|sago'),
        ('Meat & fish', NOT_VEG + r'|scotch'),
        ('Soups & salads', r'soup|salad|raita|stew'),
        ('Chutneys & pickles', r'chutney|pickle|sauce|dip|dressing|mayonnaise|ketchup|achar|puree')]
SERVING = {'Drinks': ('cup', 150), 'Sweets': ('piece', 40), 'Breads': ('piece', 40), 'Breakfast': ('bowl', 150), 'Rice': ('bowl', 150),
           'Dal & legumes': ('bowl', 150), 'Snacks': ('piece', 50), 'Meat & fish': ('bowl', 150), 'Soups & salads': ('bowl', 150),
           'Chutneys & pickles': ('tablespoon', 15), 'Sabzi': ('bowl', 150)}
UNIT_CAP = {'tea cup': 150, 'tall glass': 300, 'juice glass': 200, 'bowl': 200, 'soup bowl': 200, 'curry bowl': 200, 'small bowl': 150, 'plate': 300, 'cup': 200, 'dish': 250, 'jar': 0, 'glass jar': 0, 'box': 0,
            'cake': 0, 'chicken': 0, 'joint': 0, 'fish': 0, 'gm': 0, 'ml': 0, 'candy': 15, 'gulab jamun': 50, 'vada': 60, 'cutlet': 70, 'burfi': 35,
            'piece': 120, 'ladoo': 40, 'biscuit': 20, 'cookie': 25, 'samosa': 100, 'kachori': 60, 'poori': 30, 'pakora': 30, 'dosa': 180, 'patty': 90,
            'kebab': 60, 'kabab': 60, 'kofta': 60, 'cheela': 100, 'large piece': 150, 'tablespoon': 20, 'souffle dish': 150, 'casserole dish': 250, 'shallow dish': 200, 'small casserole dish': 200, 'half-pints': 0}
UNIT_FIX = {'Idli': ('idli', 40), 'Boiled rice (Uble chawal)': ('bowl', 150), 'Poha': ('bowl', 120)}

COOKED_KCAL = {'Plain dosa': 210, 'Uttapam': 180, 'Poha': 160, 'Rice moong dal cheela': 200, 'Instant idli': 140, 'Semolina idli': 150, 'Besan bathua chilla/cheela': 200,
               'Jowar dosa': 200, 'Moong bean dosa': 200, 'Tamarind rice': 180, 'Rice dal porridge': 110, 'Sprouts upma': 150, 'Namkeen daliya': 130,
               'Maa chaane ki dal': 110, 'Appam': 200, 'Semolina dosa': 190}

def r3(x):
    return float(f'{x:.3g}')

def slim(n):
    return {k: r3(v) for k, v in n.items() if v is not None}

def cat_of(name, fallback='Sabzi'):
    for c, pat in CATS:
        if re.search(pat, name, re.I):
            return c
    return fallback

def diet_of(name):
    if re.search(r'vegetarian|vegeterian|eggless|without egg|vegetable yakhni|murmura|puffed (rice|wheat)', name, re.I):
        return 0
    if re.search(NOT_VEG, name, re.I):
        return 2
    if re.search(EGG, name, re.I) and not re.search(VEG_OK, name, re.I):
        return 1
    return 0

def split_name(raw):
    m = re.match(r'^(.*?)\s*\((.+)\)\s*$', raw.strip())
    return (m[1].strip(), m[2].strip()) if m else (raw.strip(), '')

def load_indb():
    rows = list(openpyxl.load_workbook(ROOT / 'data/indb.xlsx', read_only=True).worksheets[0].iter_rows(values_only=True))
    h = {k: i for i, k in enumerate(rows[0])}
    out, stats = [], dict(dropped=0, oil=0, energy=0)
    for r in rows[1:]:
        raw = r[h['food_name']].strip()
        if re.search(DROP, raw, re.I):
            stats['dropped'] += 1
            continue
        n = {k: float(r[h[c]] or 0) for k, c in INDB.items()}
        n['satfat'] = float(r[h['sfa_mg']] or 0) / 1000
        n['vita'] = float(r[h['vita_ug']] or 0) + float(r[h['carotenoids_ug']] or 0) / 12
        atwater = 4 * n['carbs'] + 4 * n['protein'] + 9 * n['fat'] + 2 * n['fibre']
        if abs(atwater - n['kcal']) > max(25, .2 * n['kcal']):
            if re.search('soup|consomme|sauce', raw, re.I):
                stats['dropped'] += 1
                continue
            n['kcal'] = atwater
            stats['energy'] += 1
        e, u = r[h['energy_kcal']], r[h['unit_serving_energy_kcal']]
        grams = 100 * u / e if e and u else 0
        fixed = False
        if n['fat'] > 24 and not re.search(KEEP_FAT + ('' if not re.search('pakora|samosa|vada|cutlet|fish', raw, re.I) else '|$^'), raw, re.I) or (n['fat'] > 24 and re.search('pakora|samosa|vada|chilla|spaghetti|burger|cheese toast|fish|manchurian', raw, re.I)):
            t = next(v for p, v in FRIED_FAT if re.search(p, raw, re.I))
            oil = (n['fat'] - t) / (1 - t / 100)
            k = 100 / (100 - oil)
            sat = max(n['satfat'] - oil * .11, t * .11) * k
            fat, kc = t, max(n['kcal'] - oil * 9, 20) * k
            n = {a: v * k for a, v in n.items()}
            n.update(fat=fat, kcal=kc, satfat=min(sat, fat * .6))
            grams /= k
            fixed = True
            stats['oil'] += 1
        name, alt = split_name(raw)
        cat = cat_of(raw)
        unit = r[h['servings_unit']] or ''
        cap = UNIT_CAP.get(unit, 400)
        if not grams or not unit or cap == 0:
            unit, grams = SERVING[cat]
        grams = min(grams, cap or grams)
        if re.search('pakora', raw) and unit == 'plate':
            unit, grams = 'pakora', 25
        if unit == 'vada':
            grams = max(grams, 45)
        if name in COOKED_KCAL and n['kcal'] > COOKED_KCAL[name]:
            k = n['kcal'] / COOKED_KCAL[name]
            n = {a: v / k for a, v in n.items()}
            grams = min(grams * k, 200)
        if cat == 'Sweets' and grams > 150:
            unit, grams = ('bowl' if re.search('kheer|custard|ice cream|pudding|souffle|mousse|halwa|cream', raw, re.I) else 'slice'), 120
        if cat == 'Chutneys & pickles' and grams > 60:
            unit, grams = 'tablespoon', 15
        if name == 'Bhel puri':
            unit, grams = 'plate', 150
        if raw in UNIT_FIX:
            unit, grams = UNIT_FIX[raw]
        out.append(dict(id=r[h['food_code']], name=name, alt=alt, cat=cat, unit=unit, g=round(grams), diet=diet_of(raw), src='INDB*' if fixed else 'INDB', n=slim(n)))
    return out, stats

def load_usda(folder, by_nbr_id):
    names = {}
    for r in csv.DictReader(open(folder / 'food.csv')):
        names.setdefault(r['description'], r['fdc_id'])
    idmap = {v: k for k, v in NBR.items()}
    if not by_nbr_id:
        real = {r['id']: r['nutrient_nbr'].split('.')[0] for r in csv.DictReader(open(folder / 'nutrient.csv'))}
        idmap = {i: idmap[n] for i, n in real.items() if n in idmap}
    vals = {}
    for r in csv.DictReader(open(folder / 'food_nutrient.csv')):
        if r['nutrient_id'] in idmap:
            vals.setdefault(r['fdc_id'], {})[idmap[r['nutrient_id']]] = float(r['amount'])
    return lambda d: dict(vals[names[d]])

def usda_row(i, name, alt, cat, unit, g, diet, n, free_sugar):
    total = n.pop('totalsugar', 0)
    n['sugar'] = total if free_sugar else 0
    return dict(id=i, name=name, alt=alt, cat=cat, unit=unit, g=g, diet=diet, src='USDA', n=slim(n))

def main():
    foods, stats = load_indb()
    f, s = load_usda(FNDDS, True), load_usda(SR, False)
    exec((ROOT / 'data/extra_foods.py').read_text(), dict(foods=foods, f=f, s=s, usda_row=usda_row, slim=slim))
    seen = {}
    for x in foods:
        seen.setdefault(x['name'].lower(), []).append(x)
    for xs in seen.values():
        if len(xs) > 1:
            for x in xs:
                x['name'] = f"{x['name']} ({x['alt']})" if x['alt'] and x['alt'].lower() not in x['name'].lower() else x['name']
    ids = [x['id'] for x in foods]
    assert len(ids) == len(set(ids))
    for x in foods:
        n = x['n']
        assert 0 <= n['kcal'] <= 905 and n['fat'] <= 100.5 and x['g'] > 0, x
        at = 4 * n['carbs'] + 4 * n['protein'] + 9 * n['fat']
        if not re.search('wine|beer|whisk|rum|vodka', x['name'], re.I) and abs(at - n['kcal']) > max(45, .3 * n['kcal']):
            print('CHECK', x['name'], n['kcal'], round(at))
    (ROOT / 'assets/foods.json').write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in foods) + '\n]\n')
    body = json.dumps([{k: v for k, v in x.items()} for x in foods], ensure_ascii=False, separators=(',', ':'))
    assert '$foods$' not in body
    (ROOT / 'supabase/migrations').mkdir(parents=True, exist_ok=True)
    (ROOT / 'supabase/migrations/20261229000200_foods.sql').write_text(
        'insert into public.foods (id, name, alt, cat, unit, unit_g, diet, src, n)\n'
        "select x->>'id', x->>'name', x->>'alt', x->>'cat', x->>'unit', (x->>'g')::numeric, (x->>'diet')::smallint, x->>'src', x->'n'\n"
        'from jsonb_array_elements($foods$' + body + "$foods$::jsonb) x\n"
        'on conflict (id) do update set name = excluded.name, alt = excluded.alt, cat = excluded.cat, unit = excluded.unit, unit_g = excluded.unit_g, diet = excluded.diet, src = excluded.src, n = excluded.n;\n')
    print(len(foods), stats)
    c = {}
    for x in foods:
        c[x['cat']] = c.get(x['cat'], 0) + 1
    print(c)
    for q in sys.argv[2:]:
        for x in foods:
            if q.lower() in (x['name'] + x['alt']).lower():
                print(x['name'], '|', x['cat'], x['unit'], x['g'], 'diet', x['diet'], x['src'], {k: x['n'].get(k) for k in ('kcal', 'protein', 'carbs', 'fat', 'iron')})

main()
