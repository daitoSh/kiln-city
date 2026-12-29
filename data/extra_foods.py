def u(i, desc, name, alt, cat, unit, g, diet=0, free=False, src=None):
    foods.append(usda_row('U' + i, name, alt, cat, unit, g, diet, (src or f)(desc), free))

u('001', 'Milk, whole', 'Full cream milk', 'doodh', 'Dairy & eggs', 'glass', 200)
u('002', 'Milk, reduced fat (2%)', 'Toned milk', 'doodh', 'Dairy & eggs', 'glass', 200)
u('003', 'Milk, fat free (skim)', 'Skimmed milk', 'doodh', 'Dairy & eggs', 'glass', 200)
u('004', 'Yogurt, whole milk, plain', 'Curd', 'dahi, plain yogurt', 'Dairy & eggs', 'bowl', 150)
u('005', 'Yogurt, low fat milk, plain', 'Low-fat curd', 'dahi', 'Dairy & eggs', 'bowl', 150)
u('006', 'Yogurt, Greek, nonfat milk, plain', 'Greek yogurt', 'hung curd', 'Dairy & eggs', 'bowl', 150)
u('007', 'Buttermilk', 'Buttermilk', 'chaas, mattha', 'Dairy & eggs', 'glass', 200)
u('008', 'Cheese, fresh, queso fresco', 'Paneer', 'cottage cheese, raw paneer', 'Dairy & eggs', 'piece', 25, src=s)
foods[-1]['n']['sodium'] = 30
u('009', 'Cheese, processed cheese food', 'Cheese slice', 'processed cheese', 'Dairy & eggs', 'slice', 20)
u('010', 'Egg, whole, boiled or poached', 'Boiled egg', 'ubla anda, poached egg', 'Dairy & eggs', 'egg', 50, 1)
u('011', 'Egg, whole, fried with oil', 'Fried egg', 'half fry, anda', 'Dairy & eggs', 'egg', 50, 1)
u('012', 'Egg, white, cooked, no added fat', 'Egg white', 'anda', 'Dairy & eggs', 'egg white', 33, 1)
u('013', 'Ghee, clarified butter', 'Ghee', 'desi ghee', 'Dairy & eggs', 'teaspoon', 5)
u('014', 'Butter, stick', 'Butter', 'makhan', 'Dairy & eggs', 'teaspoon', 5)
u('015', 'Oil, sunflower, linoleic, (approx. 65%)', 'Cooking oil', 'tel, sunflower oil', 'Basics', 'teaspoon', 5, src=s)
u('016', 'Oil, mustard', 'Mustard oil', 'sarson ka tel', 'Basics', 'teaspoon', 5, src=s)
u('017', 'Sugar, white, granulated or lump', 'Sugar', 'cheeni', 'Basics', 'teaspoon', 4, free=True)
u('018', 'Sugar, turbinado', 'Jaggery', 'gur, raw sugar', 'Basics', 'piece', 10, free=True, src=s)
u('019', 'Honey', 'Honey', 'shehad', 'Basics', 'teaspoon', 7, free=True)

for i, (d, n, a, unit, g, src) in enumerate([
    ('Banana, raw', 'Banana', 'kela', 'medium', 118, f), ('Apple, raw', 'Apple', 'seb', 'medium', 180, f),
    ('Orange, raw', 'Orange', 'santra, narangi', 'medium', 140, f), ('Mango, raw', 'Mango', 'aam', 'medium', 200, f),
    ('Papaya, raw', 'Papaya', 'papita', 'bowl', 150, f), ('Guava, raw', 'Guava', 'amrood, peru', 'medium', 100, f),
    ('Watermelon, raw', 'Watermelon', 'tarbooj', 'bowl', 150, f), ('Grapes, raw', 'Grapes', 'angoor', 'bowl', 100, f),
    ('Pineapple, raw', 'Pineapple', 'ananas', 'bowl', 150, f), ('Pomegranate, raw', 'Pomegranate', 'anaar', 'bowl', 100, f),
    ('Pear, raw', 'Pear', 'nashpati', 'medium', 170, f), ('Strawberries, raw', 'Strawberries', '', 'bowl', 100, f),
    ('Cantaloupe, raw', 'Muskmelon', 'kharbooja', 'bowl', 150, f), ('Plum, raw', 'Plum', 'aloo bukhara', 'piece', 65, f),
    ('Sapodilla, raw', 'Chikoo', 'sapota', 'medium', 100, s), ('Custard-apple, (bullock\'s-heart), raw', 'Custard apple', 'sitaphal, sharifa', 'medium', 150, s),
    ('Jackfruit, raw', 'Jackfruit', 'kathal, ripe', 'bowl', 100, s), ('Litchis, raw', 'Lychee', 'litchi', 'piece', 10, s)]):
    u(f'1{i:02d}', d, n, a, 'Fruit', unit, g, src=src)

for i, (d, n, a, unit, g) in enumerate([
    ('Cucumber, raw', 'Cucumber', 'kheera', 'bowl', 100), ('Carrots, raw', 'Carrot', 'gajar', 'medium', 60),
    ('Tomatoes, raw', 'Tomato', 'tamatar', 'medium', 100), ('Onions, raw', 'Onion', 'pyaaz', 'medium', 100), ('Beets, raw', 'Beetroot', 'chukandar', 'medium', 80),
    ('Potato, boiled, from fresh, peel not eaten, no added fat', 'Boiled potato', 'aloo', 'medium', 120),
    ('Sweet potato, boiled, no added fat', 'Boiled sweet potato', 'shakarkand', 'medium', 130),
    ('Corn, fresh, cooked, no added fat', 'Boiled corn', 'bhutta, makka', 'bowl', 100)]):
    u(f'2{i:02d}', d, n, a, 'Vegetables', unit, g)

for i, (d, n, a, unit, g) in enumerate([
    ('Almonds, unroasted', 'Almonds', 'badam', '10 pieces', 12), ('Cashews, unroasted', 'Cashews', 'kaju', '10 pieces', 15),
    ('Walnuts, excluding honey roasted', 'Walnuts', 'akhrot', '4 halves', 10), ('Pistachio nuts, unsalted', 'Pistachios', 'pista', '10 pieces', 7),
    ('Peanuts, roasted, unsalted', 'Roasted peanuts', 'moongfali', 'handful', 30), ('Raisins', 'Raisins', 'kishmish', 'tablespoon', 10),
    ('Peanut butter', 'Peanut butter', '', 'tablespoon', 16), ('Chia seeds', 'Chia seeds', '', 'tablespoon', 12), ('Flax seeds', 'Flax seeds', 'alsi', 'tablespoon', 10),
    ('Pumpkin seeds, unsalted', 'Pumpkin seeds', 'kaddu ke beej', 'tablespoon', 10), ('Coconut, fresh', 'Fresh coconut', 'nariyal', 'piece', 30)]):
    u(f'3{i:02d}', d, n, a, 'Nuts & seeds', unit, g)

u('400', 'Bread, white', 'White bread', 'double roti', 'Breads', 'slice', 28)
u('401', 'Bread, whole wheat', 'Brown bread', 'whole wheat, atta bread', 'Breads', 'slice', 30)
u('402', 'Bread, multigrain', 'Multigrain bread', '', 'Breads', 'slice', 30)
u('403', 'Roll, white, soft', 'Pav', 'bun', 'Breads', 'piece', 40)
u('410', 'Oatmeal, regular or quick, made with milk, no added fat', 'Oats with milk', '', 'Breakfast', 'bowl', 200)
u('411', 'Oatmeal, regular or quick, made with water, no added fat', 'Oats with water', '', 'Breakfast', 'bowl', 200)
u('420', 'Chicken breast, grilled without sauce, skin not eaten', 'Grilled chicken breast', '', 'Meat & fish', 'piece', 120, 2)
u('421', 'Chicken leg, drumstick and thigh, grilled without sauce, skin not eaten', 'Grilled chicken leg', '', 'Meat & fish', 'piece', 100, 2)
u('422', 'Goat', 'Cooked mutton pieces', 'goat, bakra', 'Meat & fish', 'piece', 40, 2)
u('423', 'Fish, salmon, grilled', 'Grilled salmon', '', 'Meat & fish', 'piece', 120, 2)
u('424', 'Fish, mackerel, grilled', 'Grilled mackerel', 'bangda', 'Meat & fish', 'piece', 100, 2)
u('425', 'Fish, tuna, canned', 'Canned tuna', '', 'Meat & fish', 'bowl', 100, 2)
u('426', 'Shrimp, steamed or boiled', 'Boiled prawns', 'jhinga', 'Meat & fish', 'bowl', 100, 2)
u('430', 'Chickpeas, from dried, no added fat', 'Boiled chickpeas', 'chole, kabuli chana', 'Dal & legumes', 'bowl', 150)
u('431', 'Kidney beans, from dried, no added fat', 'Boiled rajma', 'kidney beans', 'Dal & legumes', 'bowl', 150)
u('432', 'Lentils, from dried, no added fat', 'Boiled lentils', 'masoor, plain dal', 'Dal & legumes', 'bowl', 150)
u('433', 'Mung beans, cooked', 'Boiled moong', 'green gram', 'Dal & legumes', 'bowl', 150)
u('440', 'Potato chips, plain', 'Potato chips', 'wafers', 'Snacks', 'small packet', 30)
u('441', 'Potato, french fries, NFS', 'French fries', '', 'Snacks', 'bowl', 100)
u('442', 'Popcorn, popped in oil, no butter added', 'Popcorn', '', 'Snacks', 'bowl', 25)
u('443', 'Wonton, dumpling or pot sticker, steamed', 'Steamed chicken momo', 'dumpling', 'Snacks', 'piece', 25, 2)
u('444', 'Dumpling, no meat', 'Steamed veg momo', 'dumpling', 'Snacks', 'piece', 25)
u('445', 'Soup, ramen noodles, water added', 'Instant noodles, cooked', 'maggi style', 'Snacks', 'plate', 250)
u('446', 'Noodles, cooked', 'Plain cooked noodles', '', 'Snacks', 'bowl', 150, 1)
u('450', 'Coconut water, unsweetened', 'Coconut water', 'nariyal pani', 'Drinks', 'glass', 200)
u('451', 'Coffee, brewed', 'Black coffee', '', 'Drinks', 'cup', 150)
u('452', 'Soft drink, cola', 'Cola', 'soft drink', 'Drinks', 'can', 330, free=True)
u('453', 'Beer', 'Beer', '', 'Drinks', 'glass', 330)
u('454', 'Whiskey', 'Whisky', 'rum, vodka, spirits', 'Drinks', 'peg', 30)
u('455', 'Wine, red', 'Red wine', '', 'Drinks', 'glass', 150)
u('460', 'Nutritional powder mix, whey based, NFS', 'Whey protein powder', '', 'Basics', 'scoop', 30)
u('461', 'Chocolate candy', 'Chocolate bar', '', 'Sweets', 'small bar', 25, free=True)

flour = s('Wheat flour, white, all-purpose, unenriched')
atta = s("Wheat flour, whole-grain (Includes foods for USDA's Food Distribution Program)")
besan = s('Chickpea flour (besan)')
soy = s('Soy flour, defatted')
P = dict(flour=flour, atta=atta, besan=besan, soy=soy, sugar=f('Sugar, white, granulated or lump'), oil=s('Oil, sunflower, linoleic, (approx. 65%)'),
         ghee=f('Ghee, clarified butter'), cabbage=s('Cabbage, raw'), milk=f('Milk, whole'), butter=f('Butter, stick'), water={})
B = {x['name']: x['n'] for x in foods}

def mix(i, name, alt, cat, unit, parts, diet=0, pieces=1):
    total = sum(parts.values())
    keys = {k for p in parts for k in (P[p] if p in P else B[p]) if k != 'totalsugar'} | {'sugar'}
    n = {}
    for k in keys:
        if k == 'b12' and any(p not in P and 'b12' not in B[p] for p in parts):
            continue
        if k == 'vitd' and any(p not in P and 'vitd' not in B[p] for p in parts):
            continue
        n[k] = sum(g * ((100 if p == 'sugar' else 0) if k == 'sugar' and p in P else (P[p] if p in P else B[p]).get(k, 0)) for p, g in parts.items()) / total
    foods.append(dict(id='M' + i, name=name, alt=alt, cat=cat, unit=unit, g=round(total / pieces), diet=diet, src='Recipe', n=slim(n)))

u('470', 'Nutritional powder mix (EAS Soy Protein Powder)', 'Soy protein powder', '', 'Basics', 'scoop', 30)
mix('01', 'Vada pav', 'batata vada, wada pav', 'Snacks', 'piece', {'Pav': 45, 'Potato bonda': 75, 'Garlic chutney/Poondu chutney': 8})
mix('02', 'Pani puri', 'golgappa, puchka, gol gappe', 'Snacks', 'plate of 6', {'Papdi': 30, 'Boiled potato': 60, 'Boiled chickpeas': 20, 'Jal jeera': 150})
mix('03', 'Sev puri', 'dahi puri', 'Snacks', 'plate of 6', {'Papdi': 40, 'Boiled potato': 60, 'Sev': 20, 'Onion': 20, 'Tomato': 20, 'Green chutney': 15})
mix('04', 'Papdi chaat', 'dahi papdi', 'Snacks', 'plate', {'Papdi': 45, 'Boiled potato': 50, 'Curd': 80, 'Sev': 10, 'Boiled chickpeas': 25, 'sugar': 8})
mix('05', 'Chole bhature', 'chola bhatura', 'Breads', 'plate', {'Bhatura': 150, 'Chickpeas curry': 200, 'Onion': 25})
mix('06', 'Misal pav', 'usal', 'Snacks', 'plate', {'Pav': 80, 'Boiled moong': 130, 'oil': 12, 'Sev': 25, 'Onion': 25, 'Tomato': 30, 'Boiled potato': 30})
mix('07', 'Dabeli', 'kutchi dabeli', 'Snacks', 'piece', {'Pav': 45, 'Boiled potato': 55, 'Roasted peanuts': 8, 'butter': 5, 'Sev': 5, 'sugar': 4})
mix('08', 'Jalebi', 'jilapi', 'Sweets', 'piece', {'flour': 9, 'sugar': 17, 'oil': 5, 'water': 9})
mix('09', 'Mysore pak', '', 'Sweets', 'piece', {'besan': 8, 'sugar': 15, 'ghee': 13, 'water': 2})
mix('10', 'Fried veg momo', 'dumpling', 'Snacks', 'piece', {'flour': 9, 'cabbage': 10, 'oil': 3.5, 'water': 4})
mix('11', 'Egg roll', 'kathi roll, frankie, anda roll', 'Snacks', 'roll', {'Plain parantha/paratha': 80, 'Fried egg': 50, 'Onion': 25, 'Cucumber': 15}, 1)
mix('12', 'Chicken roll', 'kathi roll, frankie', 'Snacks', 'roll', {'Plain parantha/paratha': 80, 'Tandoori chicken': 70, 'Onion': 25, 'Mayonnaise': 8}, 2)
mix('13', 'Ven pongal', 'khara pongal', 'Breakfast', 'bowl', {'Boiled rice': 110, 'Boiled moong': 40, 'ghee': 9, 'Cashews': 4})
mix('14', 'Litti chokha', '', 'Breads', 'plate of 2', {'atta': 80, 'besan': 40, 'ghee': 12, 'water': 60, 'Boiled potato': 80, 'Tomato': 30, 'Onion': 20})
mix('15', 'Soya chunks, cooked', 'nutrela, meal maker', 'Dal & legumes', 'bowl', {'soy': 40, 'water': 80})
mix('16', 'Bun maska', 'maska pav', 'Snacks', 'piece', {'Pav': 60, 'butter': 12})
mix('17', 'Veg thali', 'meals, dal roti sabzi chawal', 'Rice', 'thali', {'Chapati/Roti': 72, 'Boiled rice': 120, 'Washed moong dal': 130, 'Potato cauliflower': 100, 'Curd': 80, 'Cucumber': 30})
mix('18', 'Butter roti', 'ghee roti', 'Breads', 'roti', {'Chapati/Roti': 36, 'butter': 4})
mix('19', 'Milk tea with sugar', 'chai, doodh wali chai', 'Drinks', 'cup', {'milk': 60, 'water': 82, 'sugar': 8})
mix('20', 'Milk tea without sugar', 'chai, phiki chai', 'Drinks', 'cup', {'milk': 60, 'water': 90})
mix('21', 'Filter coffee', 'kaapi, milk coffee', 'Drinks', 'cup', {'milk': 90, 'water': 52, 'sugar': 8})
mix('22', 'Chicken biryani', 'murgh biryani, dum biryani', 'Rice', 'plate', {'Boiled rice': 170, 'Chicken curry': 120, 'ghee': 8}, 2)
mix('23', 'Dal chawal', 'dal rice', 'Rice', 'plate', {'Boiled rice': 180, 'Washed moong dal': 180})
mix('24', 'Rajma chawal', 'rajma rice', 'Rice', 'plate', {'Boiled rice': 180, 'Kidney bean curry': 180})
mix('25', 'Butter naan', '', 'Breads', 'naan', {'Naan': 90, 'butter': 8})
mix('26', 'Aloo tikki', 'potato patty', 'Snacks', 'piece', {'Boiled potato': 55, 'flour': 4, 'oil': 5})
mix('27', 'Egg biryani', 'anda biryani', 'Rice', 'plate', {'Boiled rice': 180, 'Boiled egg': 100, 'Potato curry': 50, 'ghee': 8}, 1)
mix('28', 'Ghee dosa', 'nei dosa, butter dosa', 'Breakfast', 'dosa', {'Plain dosa': 90, 'ghee': 8})

for name, more in {'Paneer in butter sauce': 'paneer butter masala, paneer makhani', 'Vegetable chowmein': 'hakka noodles, veg noodles', 'Chicken chowmein': 'chicken hakka noodles',
                   'Washed moong dal': 'dal tadka, yellow dal, moong dal', 'Sev': 'bhujia, namkeen', 'Kidney bean curry': 'rajma masala', 'Chickpeas curry': 'chole, chana masala',
                   'Potato curry': 'aloo sabzi, aloo curry', 'Plain urad dal vada': 'medu vada, sambar vada', 'Chapati/Roti': 'phulka, wheat roti', 'Okra/Lady\'s fingers fry': 'bhindi fry, bhindi masala',
                   'Spinach paneer': 'saag paneer', 'Hot tea': 'light tea', 'Pea paneer curry': 'mutter paneer', 'Gram flour chilla/cheela': 'besan chilla', 'Boiled rice': 'steamed rice, white rice, plain rice',
                   'Mutton biryani/biriyani': 'gosht biryani', 'Dal moong': 'moong dal snack'}.items():
    hit = [x for x in foods if x['name'] == name]
    assert hit, name
    for x in hit:
        x['alt'] = f"{x['alt']}, {more}".strip(', ')
