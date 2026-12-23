/**
 * What can stand on a printed list. Everything here has to look at home under the list's title.
 * Every consonant of an item counts, over all its words, see katapayadi.ts.
 */
export interface ListWords {
  /** Things as people really write them down. */
  items: readonly string[];
  /** Any word of the first group goes with any word of the second: "six" with "lemons". */
  phrases: readonly (readonly [readonly string[], readonly string[]])[];
  /** Short words for a digit that fits nothing else. Used only when needed. */
  fillers: readonly string[];
}

const words = (text: string): string[] =>
  text
    .split(',')
    .map((w) => w.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
const groups = (...pairs: [string, string][]): ListWords['phrases'] =>
  pairs.map(([first, second]) => [words(first), words(second)] as const);

export const MARKET_WORDS: ListWords = {
  items: words(`
tea, oats, pie, peas, rye, soy, yam, yams, ice, eel, ale, oil, egg, eggs, bun, buns, ham, jam,
nuts, cod, figs, dip, gin, rum, gum, milk, rice, pears, pear, plums, plum, corn, leek, leeks,
kale, tuna, beets, beet, dates, soup, soda, loaf, tacos, beans, pita, miso, brie, feta, tofu,
kiwi, kiwis, veal, pork, beef, lamb, duck, crab, clams, sage, dill, mint, salt, whey, curd,
flan, tart, rolls, wraps, chips, cola, wine, beer, mead, yuzu, okra, taro, nori, sake, boba,
chia, flax, hemp, malt, bran, grits, suet, lard, apple, apples, lemon, lemons, mango, mangoes,
onion, onions, olives, pasta, flour, sugar, cocoa, peach, peaches, grapes, guava, guavas, chili,
curry, broth, bread, cream, bacon, steak, salad, salsa, thyme, cloves, anise, cumin, cider,
latte, mocha, juice, honey, berries, melon, bagels, bagel, donuts, candy, jelly, syrup, gravy,
sauce, scones, crepes, wafers, yeast, basil, chives, capers, chard, limes, lime, butter, cheese,
yogurt, tomato, tomatoes, potato, potatoes, carrot, carrots, celery, radish, radishes, pepper,
peppers, ginger, garlic, walnuts, almonds, peanuts, raisins, noodles, muffins, waffles, cereal,
pickles, pickle, salmon, shrimp, turkey, lentils, quinoa, hummus, banana, bananas, orange,
oranges, spinach, avocado, avocados, oatmeal, popcorn, vinegar, mustard, ketchup, vanilla,
nutmeg, paprika, oregano, parsley, cilantro, broccoli, cucumber, zucchini, eggplant, apricots,
coconut, cashews, pecans, hazelnuts, pistachios, espresso, sardines, anchovies, ricotta,
cheddar, gouda, gruyere, salami, chorizo, ramen, udon, pesto, aioli, tahini, kimchi, tempeh,
seitan, polenta, couscous, risotto, gnocchi, ravioli, biscuits, pretzels, crackers, granola,
sorbet, gelato, custard, pudding, brownies, truffles, fudge, toffee, bay leaf, bay leaves, black
tea, green tea, iced tea, oat milk, soy milk, rice milk, soy sauce, olive oil, corn oil, sesame
oil, brown rice, wild rice, white rice, red wine, white wine, sea salt, rock salt, rye bread,
corn bread, pita bread, sweet corn, sweet potato, red onion, green onion, red pepper, green
beans, black beans, kidney beans, navy beans, pinto beans, lima beans, mung beans, soy beans,
fava beans, baked beans, split peas, snow peas, chickpeas, egg noodles, rice noodles, ice cream,
sour cream, whipped cream, cream cheese, goat cheese, blue cheese, swiss cheese, feta cheese,
apple juice, orange juice, lime juice, lemon juice, tomato juice, grape juice, apple pie, pecan
pie, cherry pie, pumpkin pie, peach pie, key lime pie, pie crust, pizza dough, pizza, tomato
paste, tomato soup, chicken soup, pea soup, miso soup, bean soup, chicken, chicken wings, ground
beef, roast beef, beef stock, stew meat, veal chops, lamb chops, pork chops, spare ribs, ribs,
hot dogs, sausage, sausages, bologna, prosciutto, pancetta, pastrami, corned beef, jerky, ham
hock, french fries, fries, onion rings, tortillas, taco shells, nachos, dip mix, cake mix, cake,
cupcakes, cookies, donut holes, cinnamon, cinnamon rolls, vanilla extract, baking soda, baking
powder, brown sugar, cane sugar, maple syrup, corn syrup, agave, molasses, marmalade, jam jar,
peanut butter, almond butter, apple butter, apple sauce, hot sauce, bbq sauce, fish sauce,
tartar sauce, tabasco, mayo, relish, dijon mustard, dijon, wasabi, sriracha, teriyaki, curry
paste, curry powder, chili powder, chili flakes, garlic powder, garlic bread, bread crumbs,
croutons, cayenne, cardamom, coriander, turmeric, saffron, rosemary, tarragon, dill pickles,
marjoram, fennel, fenugreek, sumac, star anise, allspice, peppercorns, poppy seeds, chia seeds,
flax seeds, hemp seeds, sesame seeds, sunflower seeds, pumpkin seeds, pine nuts, brazil nuts,
mixed nuts, trail mix, soda water, tonic water, mineral water, seltzer, ginger ale, root beer,
lemonade, limeade, coffee, coffee beans, decaf, hot cocoa, cocoa powder, chai, chai tea, mint
tea, herbal tea, oolong, matcha, kombucha, kefir, buttermilk, skim milk, half and half, oat
bran, rolled oats, bran flakes, corn flakes, muesli, wheat germ, wheat flour, rye flour, oat
flour, corn starch, semolina, bulgur, barley, farro, millet, amaranth, buckwheat, arugula,
romaine, iceberg lettuce, lettuce, cabbage, red cabbage, bok choy, collards, collard greens,
kohlrabi, watercress, endive, radicchio, escarole, cauliflower, asparagus, artichoke,
artichokes, brussels sprouts, sprouts, mushrooms, shiitake, portobello, squash, acorn squash,
butternut squash, pumpkin, parsnips, turnips, turnip, rutabaga, jicama, yucca, plantain,
plantains, shallots, scallions, jalapeno, jalapenos, habanero, poblano, serrano, chipotle,
tomatillos, edamame, bamboo shoots, water chestnuts, seaweed, sauerkraut, strawberries,
blueberries, raspberries, blackberries, cranberries, cherries, papaya, pineapple, pomegranate,
persimmon, tangerines, clementines, grapefruit, kumquats, nectarines, cantaloupe, honeydew,
watermelon, lychee, quince, prunes, currants, dried figs, dried mango, dried apricots, fruit
salad, fruit cake, potato salad, potato chips, egg salad, tuna salad, cole slaw, halibut,
haddock, trout, tilapia, catfish, scallops, oysters, mussels, lobster, calamari, caviar, smoked
salmon, lox, mozzarella, parmesan, provolone, havarti, jarlsberg, jack cheese, asiago,
gorgonzola, camembert, edam, cottage cheese, string cheese, ghee, margarine, shortening, oat
cakes, rice cakes, rice pudding, bread rolls, sourdough, baguette, focaccia, ciabatta, naan,
english muffins, hamburger buns, croissants, danish, eclairs, macaroni, spaghetti, linguine,
fettuccine, penne, rigatoni, lasagna, orzo, ziti, vermicelli, jello, gelatin, sherbet,
popsicles, mints, licorice, caramels, marshmallows, nougat, taffy, jelly beans, gummy bears,
bubble gum, chewing gum, dark chocolate, milk chocolate, chocolate, vodka, bourbon, tequila,
whisky, brandy, sherry, port wine, vermouth, champagne, prosecco, rose wine, lager, stout,
daikon, dumplings, dal, duck eggs, quail, quail eggs, quesadillas, queso, java coffee, java
beans, juice box, juice boxes, jerk chicken, jasmine rice, jasmine tea, jujubes, juniper,
vegetables, veggies, veggie dip, veggie burgers, vanilla beans, vinaigrette, virgin oil, kabobs,
kebabs, kelp, wine vinegar, winter squash, wontons, walnut oil, whole wheat, whole milk, white
bread, white beans, wheat bread, kosher salt, king crab, xanthan gum, lentil soup, lemon peel,
lemon zest, lime zest, leaf lettuce, lima, zest, zucchini bread, matzo, meat, meatballs,
meatloaf, minced beef, mince, mustard greens, mustard seed, mahi mahi, honey mustard, ham steak,
hoagies, herbs, hot peppers, hibiscus tea, hazelnut milk, tea bags, tangelo, tapioca, tomato
sauce, tuna steak, truffle oil, tart cherries, turkey bacon, granola bars, grape jam, fig jam,
plum jam, peach jam, berry jam, grapeseed oil, ginger root, ginger beer, ginger tea, garam
masala, goat milk, goji, green chili, green apples, snap peas, sesame, soba, soup mix, stock
cubes, saltines, salad mix, sea bass, snapper, swordfish, sirloin, seltzer water, simple syrup,
fish, fish sticks, fresh mint, fresh basil, fresh dill, frozen peas, frozen corn, frozen pizza,
fudge bars, flat bread, fig bars, red lentils, red beans, red grapes, rice vinegar, ribeye,
ramps, raw honey, radish greens, rum cake, cream of tartar, chicken stock, chicken broth,
chutney, celery salt, celeriac, coconut milk, coconut oil, coconut water, cooking oil, cooking
wine, clam chowder, corn tortillas, corn dogs, club soda, cherry jam, cherry tomatoes, panko,
pancake mix, peanut oil, peppermint, pickled beets, pie filling, pumpernickel, pound cake, pot
roast, pot pie, nutella, napa cabbage, navel oranges, nectar, bean dip, bean sprouts, beef
jerky, bell pepper, bell peppers, bouillon, burger buns, burrito, bratwurst, brisket, bread
flour, berry pie, bison, soap, dish soap, hand soap, paper towels, napkins, foil, tin foil, wax
paper, zip bags, trash bags, freezer bags, sponges, bleach, detergent, laundry soap, fabric
softener, shampoo, conditioner, toothpaste, toothbrush, dental floss, floss, tissues, toilet
paper, cotton balls, cotton swabs, band aids, light bulbs, batteries, matches, candles, dog
food, cat food, cat litter, dog treats, bird seed, razors, lotion, sunscreen, mouthwash,
deodorant, vitamins, aspirin, diapers, baby wipes, wipes, baby food, plastic wrap, paper plates,
paper cups, straws, toothpicks, coffee filters, lip balm, hand cream, shaving cream, stamps,
tape, glue, pens, notebook, envelopes, mop, broom, dust pan, dust cloth, bucket, gloves, hair
ties, hair gel, body wash, window cleaner, oven cleaner, dryer sheets, water filter, juice
pouches, ice cubes, ice pops, charcoal, lighter, birthday card, gift wrap, flowers, roses,
potting soil, plant food, hair dye, food dye, spare key, dove soap, dairy, dosa, deli meats, dog
bones, dog chews, dog leash, dog biscuits, dish cloths, dish brush, dish towels, duct tape, day
old bread, vitamin c, vitamin d, jute twine, jute bag, vase, jar, jars, jar lids, jam jars, jug,
jeans, jiffy mix, jaffa cakes, jaffa oranges, wax, wok, wicks, wool socks, kids snacks, kids
cereal, kids soap, kids toothpaste, kids socks, key ring, key chain, key tags, kettle, kettle
chips, kitchen roll, kitchen towels, kitchen sponge, kitchen foil, kitchen scale, vegetable oil,
vegetable stock, veg stock, veg soup, vapor rub, vegemite, jacket potatoes, jaggery, vidalia
onions, book, cook book, new mop, new socks, new pans, new broom, new towels, new vase, new
sponge, new kettle, new bulbs, bic pens, beads, lamp oil, lamp, magazine, mug, mugs, map, milk
crate, nails, screws, hooks, string, twine, yarn, thread, buttons, needles, scissors, markers,
crayons, pencils, eraser, ruler, stickers, tray, trays, lids, jar opener, can opener, corkscrew,
ice tray, ice pack, water jug, hose, seeds, tulips, daisies, violets, herb pots, lavender, moth
balls, mouse traps, ant traps, bug spray, insect spray, picture frame, zip ties, zinc, zinc
tablets, cough drops, cough syrup, throat drops, face wash, face mask, nail polish, nail file,
eye drops, ear plugs, hand wipes, wet wipes, dust bags, doilies, dominoes, playing cards,
puzzle, toy, toys, toy car, ball, balloons, party hats, party cups, gift bag, gift card, ribbon,
tissue paper, bubble wrap, padlock, extension cord, fuses, batteries aa, waxed paper, windshield
wipers, wrapping paper, vinyl gloves, velcro, velcro strips, violet soap, watch battery, weed
killer, IKEA, Nivea, jute, vine tomatoes, diet soda, diet cola, date, kava, keys, envy apples,
BBQ, BBQ sauce, BBQ ribs, Bud, cava, fava, viva towels, Tide, moka pot, moka, rake, hook, menu,
pen, robe, soybeans, memo pad, foam, tote, tote bag, hat, hats, linen, lace, Lego, Lego set,
nail, mail, mail box, box, boxes, radio, rags, jam doughnuts, wagyu, waxed bags, dry cleaning,
dry shampoo, dog bed, dog tag, dove cream, dove bars, wicker basket, wool hat, wool, jacket,
jacket zip, vest, vests, velvet ribbon, knives, knife, kneepads, kite, kite string, vaseline,
vintage lamp, jar labels, jello cups, jam tarts, ovaltine, java, dough, dry yeast, dry rub, dry
mustard, dry sherry, wok oil, wheat, kebab, kombu, kaffir lime, veal stock, veal bones, vidalia
onion, jackfruit, juice of lemon, juice of lime, juniper berries, wakame, wasabi peas, walnut
halves, warm milk, warm water, water, white miso, wild garlic, nigella, nut butter, bouquet
garni, black pepper, black garlic, double cream, demerara sugar, dashi, dashi stock, dijon mayo,
zaatar, masa, mace, mirin, madeira, marsala, marrow, morels, mussel stock, leftover rice,
leftover bread, leftover ham, leftover chicken, lemon thyme, lemon grass, lime leaf, lime
leaves, lardons, lemongrass, laksa paste, liver pate, amaro, eels, elk, venison, house plants
`),
  phrases: groups(
    [
      'two, three, four, five, six, seven, eight, nine, ten',
      'eggs, apples, lemons, limes, onions, pears, plums, peaches, mangoes, kiwis, bananas, oranges, potatoes, tomatoes, carrots, leeks, beets, peppers, figs, avocados, cucumbers, bagels, donuts, muffins, rolls, buns, tortillas, wraps, radishes, turnips, artichokes, shallots, papayas, yams, steaks, sausages, waffles, scones, yogurts, sodas, beers, candles, light bulbs, stamps, pens, napkins, sponges, batteries',
    ],
    [
      'buy, need, get, more, extra, maybe, some, buy more, need more, cheap, organic',
      'milk, eggs, bread, tea, rice, oats, pasta, sugar, flour, butter, cheese, cream, honey, jam, soup, juice, beans, nuts, olives, pickles, chips, salsa, coffee, cocoa, yogurt, ham, bacon, beef, pork, tuna, cookies, crackers, cereal, candy, soda, water, wine, beer, ketchup, mustard, mayo, relish, noodles, tofu, hummus, mints, gum, raisins, syrup, vinegar, salt, pepper, garlic, ginger, dill, basil, thyme, mint, sage, lentils, barley, couscous, quinoa, polenta, chili, cumin, curry, paprika, almonds, walnuts, pecans, cashews, peanuts, pie, cake, vodka, rum, gin, kale, jelly, veal, vanilla, duck, dates, dip, donuts, deli meat, dumplings, wraps, waffles, naan, nutmeg, buns, bagels, bananas, avocados, broccoli, oil, oatmeal, lemonade, lamb, lettuce, apples, lemons, limes, onions, pears, plums, peaches, mangoes, kiwis, oranges, potatoes, tomatoes, carrots, leeks, beets, peppers, figs, cucumbers, radishes, grapes, berries, corn, peas, soap, napkins, foil, tape, batteries, tissues, sponges, stamps, candles, wipes, vitamins',
    ],
    [
      'fresh',
      'basil, mint, dill, thyme, sage, parsley, peas, corn, figs, bread, milk, eggs, fish, salmon, tuna, cod, crab, shrimp, pasta, juice, berries, cherries, peaches, spinach, kale, chard, ginger, garlic, beans, mozzarella, yeast, cream, herbs, salad, salsa, okra, leeks, beets, rolls, bagels, limes, lemons, plums, mangoes, flowers',
    ],
    [
      'large, small, big, local',
      'apples, lemons, limes, onions, pears, plums, peaches, mangoes, kiwis, bananas, oranges, potatoes, tomatoes, carrots, leeks, beets, peppers, figs, avocados, cucumbers, radishes, turnips, zucchini, yams, melons, grapes, berries, cherries, squash, cabbage, papaya, okra, celery, eggplant',
    ],
    [
      'ripe, very ripe, juicy',
      'peaches, pears, plums, oranges, limes, lemons, mangoes, tomatoes, melon, berries, apples, avocados, bananas, figs, papaya, kiwis, cherries',
    ],
    [
      'green',
      'apples, onions, peppers, beans, olives, grapes, cabbage, lentils, tea, chili, peas',
    ],
    [
      'red',
      'apples, onions, peppers, potatoes, cabbage, lentils, grapes, beans, wine, plums, pears, candles, roses',
    ],
    [
      'baby',
      'carrots, spinach, kale, beets, corn, potatoes, leeks, food, wipes, shampoo, oil, powder, soap',
    ],
    [
      'mini',
      'bagels, muffins, carrots, pretzels, marshmallows, pizzas, donuts',
    ],
    [
      'frozen',
      'peas, corn, spinach, berries, mango, okra, pizza, waffles, fish, shrimp, yogurt, dumplings, fries, bagels',
    ],
    [
      'low fat, low salt',
      'milk, yogurt, cheese, butter, crackers, soup, chips, mayo, cream, nuts, popcorn, broth',
    ],
    [
      'hot, iced, strong',
      'tea, coffee, cocoa, chai',
    ],
    [
      'raw',
      'honey, nuts, almonds, milk, cashews, sugar, peanuts, beets, carrots',
    ],
    [
      'dark',
      'rum, chocolate, beer, rye, bread, soy sauce, sugar, honey, cocoa, socks',
    ],
    [
      'white',
      'rice, bread, wine, sugar, beans, onions, vinegar, pepper, chocolate, tea, fish, miso, rum, corn, socks, candles, paint',
    ],
    [
      'dry',
      'wine, beans, pasta, yeast, vermouth, dog food, mustard, sherry, noodles, lentils, cider, shampoo',
    ],
    [
      'spicy',
      'salsa, nuts, mustard, noodles, chips, pickles, ramen, sausage, dip, mayo, peanuts, ketchup, olives',
    ],
    [
      'sweet',
      'corn, onions, pickles, peas, potatoes, relish, wine, tea, peppers, chili, basil, cider, mustard, cherries',
    ],
    [
      'sour',
      'cream, cherries, candy, pickles, apples, beer',
    ],
    [
      'jumbo',
      'eggs, shrimp, muffins, buns, hot dogs, olives, onions, peanuts, scallops, raisins, bagels, pretzels',
    ],
    [
      'mixed',
      'nuts, greens, berries, herbs, vegetables, beans, olives, peppers, spice, peel, lettuce, seeds',
    ],
    [
      'whole',
      'milk, chicken, wheat bread, almonds, cloves, oats, nutmeg, cashews, trout, grain rice, duck',
    ],
    [
      'diced, chopped, canned',
      'tomatoes, ham, onions, carrots, peppers, potatoes, beets, mango, leeks, celery, dates, garlic, spinach, olives',
    ],
    [
      'kosher, vegan',
      'pickles, hot dogs, salami, cheese, mayo, burgers, sausage, jerky, wine, cake, candy, chili',
    ],
    [
      'wild',
      'rice, salmon, garlic, mushrooms, berries, blueberries, honey, thyme',
    ],
    [
      'warm',
      'bread, pita, rolls, naan, cider, socks, gloves',
    ],
    [
      'wide',
      'noodles, egg noodles, rice noodles',
    ],
    [
      'deli',
      'ham, turkey, salad, rolls, pickles, mustard, roast beef, cheese, bread, wraps',
    ],
    [
      'day old',
      'bread, rolls, bagels, baguette, buns',
    ],
    [
      'kids',
      'cereal, snacks, yogurt, juice, milk, vitamins, shampoo, socks',
    ],
    [
      'apple, lemon, lime, peach, pear, plum, mango, guava, kiwi, fig, cherry, berry, orange, banana, grape, apricot, coconut, blueberry, raspberry, strawberry, cranberry, date, pineapple',
      'jam, juice, pie, cake, tart, sorbet, yogurt, muffins, candy, jelly, soda',
    ],
    [
      'leek, potato, onion, tomato, pea, bean, beet, carrot, celery, corn, squash, pumpkin, spinach, kale, cabbage, mushroom, lentil, barley, noodle, beef, chicken, turkey, crab, clam, fish, miso, ramen, wonton, vegetable',
      'soup, salad, dip, stew, pie, curry',
    ],
    [
      'almond, oat, coconut, cashew, hazelnut, chocolate, vanilla',
      'milk',
    ],
    [
      'peanut, almond, cashew, maple, honey, cinnamon',
      'butter',
    ],
    [
      'almond, peanut, walnut, pecan, hazelnut, oat, coconut, sesame, poppy, honey, maple, ginger, cinnamon, vanilla, chocolate, caramel, coffee, date, raisin, corn, bran',
      'cake, bread, cookies, bars, muffins, scones, granola, donuts',
    ],
    [
      'beef, pork, lamb, veal, chicken, turkey, duck',
      'stock, mince, ribs, roast, chops, stew, curry, kebabs, jerky, sausage, strips, broth',
    ],
    [
      'goat, sheep, swiss, blue, soft, hard, jack, mild, sharp, aged, brie, feta, gouda, cheddar',
      'cheese',
    ],
    [
      'bag of',
      'chips, rice, sugar, flour, nuts, oats, coffee, onions, potatoes, ice, beans, apples, lemons, oranges, popcorn, lentils, carrots, charcoal',
    ],
    [
      'box of',
      'tea, cereal, crackers, cookies, pasta, salt, matches, candles, raisins, chocolates, tissues, nails, crayons',
    ],
    [
      'jar of',
      'honey, jam, olives, pickles, salsa, mustard, mayo, relish, peanut butter, capers, tahini, pesto',
    ],
    [
      'jug of',
      'milk, juice, water, cider, iced tea, lemonade',
    ],
    [
      'tub of',
      'butter, yogurt, hummus, ice cream, cream cheese, feta, salsa, soap',
    ],
    [
      'tin of',
      'tuna, beans, cocoa, mints, cookies, sardines, paint, tea, tomatoes',
    ],
    [
      'pack of',
      'gum, noodles, bacon, ham, batteries, napkins, pens, cards, wipes, gloves, socks, seeds',
    ],
    [
      'can of',
      'soup, beans, tuna, corn, peas, soda, beer, paint, chickpeas',
    ],
    [
      'case of',
      'beer, wine, water, soda, cat food',
    ],
    [
      'bottle of',
      'wine, water, oil, vinegar, ketchup, syrup, rum, gin, vodka, soy sauce',
    ],
    [
      'dozen',
      'eggs, bagels, donuts, rolls, limes, lemons, oysters, roses, muffins',
    ],
    [
      'paper, plastic',
      'bags, cups, plates, straws, spoons, forks',
    ],
    [
      'small, large, zip, trash, lunch, freezer, vacuum',
      'bags',
    ],
    [
      'dish, hand, face, laundry, body, bar',
      'soap',
    ],
    [
      'dog, cat, bird, fish, puppy, kitten',
      'food',
    ],
    [
      'dog, cat',
      'treats, toys, brush, bed, bowl',
    ],
  ),
  fillers: ['bao', 'DIY', 'ivy', 'Joy', 'key'],
};

/** For a list about the house: everything from the shop, and things to do. */
export const HOME_WORDS: ListWords = {
  ...MARKET_WORDS,
  items: [
    ...MARKET_WORDS.items,
    ...words(`
vacuum bags, door mat, desk lamp, wood glue, wood chips, wood polish, new lamp, washing powder,
vacuum filter, DIY, TV guide, new TV, vet, vet visit, vet bill, judo kit, judo class, van wash,
bed sheets, bed linen, movie night, movie tickets, movie snacks, wood oil, wood stain, wood
screws, tidy desk, rug, sofa, sofa cover, tile, tiles, tile cleaner, fir tree, floor wax, floor
mop, call mom, call dad, call bank, call vet, pay rent, pay bills, pay phone bill, mow lawn,
water plants, wash car, wash rug, wash towels, wash jeans, walk dog, clean oven, clean fridge,
fix tap, fix door, fix bike, fix shelf, fix lamp, fix light, dust shelves, mop floor, empty
bins, fold laundry, iron shirts, oil hinges, book dentist, book haircut, bake pie, bake cake,
bake bread, make soup, make jam, make salad, make lunch, make dinner, make tea, cook rice, cook
beans, wipe table, wipe windows, feed cat, feed fish, defrost fridge, defrost chicken, dad
jokes, jumper cables, vacuum, vacuum stairs, vacuum rug, jigsaw, jigsaw puzzle, joinery glue,
dad cap, dog walk, dog wash, dog vet, web cam, wifi bill, wifi, wi fi cable, jogging shoes,
jewelry box, varnish, vanity mirror, violin strings, ukulele strings, knife block, wallet, wall
paint, wall hooks, wall clock, weekly planner, wedding card, wedding gift, van tires
`),
  ],
};

export const TRAVEL_WORDS: ListWords = {
  items: words(`
bay, sea, ice, oak, air, quay, dune, dunes, pier, dock, road, path, lane, cafe, gate, hall,
menu, trip, tour, view, peak, hill, hills, lake, pond, cave, caves, arch, fort, dome, port,
ship, ships, boat, boats, sail, sails, rail, tram, taxi, walk, hike, swim, camp, tent, map, bus,
cab, van, sun, sky, fog, inn, pub, spa, hut, bag, hat, cap, rain, wind, snow, mist, tide, tides,
wave, waves, sand, reef, pine, pines, palm, palms, town, city, park, isle, cape, cove, gulf,
moor, vale, glen, dawn, noon, dusk, hotel, motel, lodge, cabin, cabins, villa, train, ferry,
ferries, plane, metro, trail, ridge, cliff, cliffs, coast, beach, river, canal, fjord, delta,
oasis, mesa, plaza, tower, ruins, mural, guide, photo, photos, diary, clock, lobby, suite,
aisle, stamp, stamps, route, track, kayak, kayaks, yacht, yachts, barge, wagon, jeep, scooter,
bikes, boots, scarf, gloves, pouch, trunk, flask, torch, radio, watch, harbor, island, islands,
valley, canyon, desert, forest, meadow, glacier, summit, bridge, tunnel, avenue, street, market,
bazaar, museum, temple, shrine, palace, castle, garden, gardens, arcade, station, airport,
terminal, customs, ticket, tickets, voucher, receipt, compass, lantern, journal, postcard,
postcards, luggage, backpack, suitcase, passport, layover, gull, gulls, seagulls, seals, seal,
crab, crabs, clams, mussels, oysters, starfish, jellyfish, dolphins, whales, whale, pelican,
pelicans, heron, herons, puffins, tern, terns, sandpiper, cormorant, osprey, eagle, otter,
otters, turtles, kelp, seaweed, driftwood, shells, seashells, pebbles, rocks, boulders, sea
glass, sea foam, sea cave, sea wall, sea breeze, sea lions, sea grass, sea mist, salt air, salt
marsh, marsh, lagoon, estuary, inlet, channel, sandbar, sand dunes, sand castle, tide pools,
tide pool, tide table, low tide, high tide, rip tide, surf, surfers, swell, foam, spray,
breakers, jetty, wharf, marina, boardwalk, buoy, buoys, anchor, lighthouse, beacon, fog horn,
foghorn, fishing nets, fishing boat, fish market, fish and chips, nets, ropes, rope, oars,
canoe, canoes, raft, dinghy, sloop, tugboat, trawler, cruise ship, sail boats, boat ramp, boat
house, boat ride, bus stop, bus ride, train ride, tram stop, taxi ride, ferry ride, ferry dock,
day trip, day pass, beach walk, beach chair, beach towel, beach ball, beach hut, picnic, picnic
table, lunch, dinner, breakfast, tea house, tea room, tea time, coffee, coffee shop, ice cream,
gift shop, book shop, bakery, chapel, church, church bells, clock tower, windmill, water tower,
water mill, cottage, cottages, farm, barn, stone wall, stone bridge, footpath, foot bridge,
stairs, steps, lookout, viewpoint, north wind, east wind, west wind, south wind, north shore,
south shore, west coast, east coast, warm rain, light rain, rain coat, rain boots, rainbow,
clouds, grey clouds, blue sky, clear sky, red sky, sunrise, sunset, sun hat, sunscreen,
sunglasses, moon, full moon, stars, starry sky, storm, thunder, lightning, heather, wildflowers,
pine trees, palm trees, oak trees, oak tree, olive trees, fern, ferns, moss, grass, reeds,
cedar, cedars, vineyard, orchard, sheep, goats, cows, horses, ponies, fox, rabbit, deer, lizard,
crickets, bees, butterflies, dragonfly, crows, crow, swans, swan, geese, ducks, duck pond, owl,
owls, hawk, hawks, kites, kite, camera, binoculars, sketchbook, notebook, pencil, water bottle,
trail mix, trail map, road map, city map, bike path, bike ride, bike rental, mile marker, camp
fire, camp site, campfire, campsite, hammock, sleeping bag, waterfall, waterfalls, creek, brook,
stream, spring, hot spring, old town, old mill, old fort, old pier, town hall, town square,
village, fishing village, fountain, statue, monument, gallery, theater, cinema, music, jazz
band, live music, street food, seafood, chowder, clam chowder, lobster roll, wine bar, juice
bar, jazz bar, java cafe, vista, vistas, volcano, voyage, viaduct, van ride, jungle, jackets,
jacket, quarry, quiet cove, quiet bay, quiet beach, quiet lane, quiet road, dry dock, dock side,
dirt road, dog walk, dam, dew, zoo, maze, map shop, museum shop, mud flats, mountain, mountains,
mosaic, morning walk, motor boat, mooring, hidden cove, hiking boots, hillside, headland, harbor
seals, harbor view, hostel, houseboat, exit sign, long walk, long hike, lunch box, ladder, lava
rock, lily pond, kiosk, key ring, keepsake, wood smoke, woods, wooden boat, wet socks, wading
pool, wide beach, white sand, warm sun, wild roses, wild ponies, wild goats, gondola, granite,
gravel path, green hills, golden sand, guest house, guide book, souvenirs, snorkel, swimmers,
sandals, scenic route, shipwreck, shade, shallow water, railway, rowboat, rock pools, rocky
shore, roadside stand, river boat, river bank, fresh air, flat rocks, floating dock, flip flops,
foggy bay, first light, night walk, night train, night sky, narrow road, nature trail, nap, bay
view, bench, benches, balcony, bird song, bird watching, blue boat, bonfire, bluff, bluffs,
pavilion, pathway, ponds, plankton, plum trees, promenade, postcard shop, calm sea, calm water,
cold water, cold wind, cliff walk, cliff path, coral, coral reef, cable car, crab shack, cave
tour, cafe terrace, cobblestones, jet, jets, ivory shells, jura, jam, traffic jam, logs, log
cabin, log, home, hive, lava, elm, elms, leaf, leaves, top deck, tipi, lily, lilies, loop trail,
loop, dive, dive shop, dive boat, dell, dogs, days, mud, moat, moth, moths, mule, mules,
anemone, bed and breakfast, bar, nave, book, nook, pool, pools, clay, rook, rooks, gear, game,
gem, jade water, jade sea, jade pool, wine, weir, keys, light, lights, lights out, lamp, lamps,
lamp post, last light, long pier, long jetty, late lunch, late dinner, late bus, last tram, last
bus, tugs, tug, tuk tuk, tin roof, tin mine, hot tea, hot soup, hot sun, hot day, huts, hotel
lobby, haze, haystack, hay bales, hay cart, tavern, vineyards, vine, vines, viking ship, view
tower, view deck, veranda, verandas, jumbo shrimp, jam tart, javelin, jaunt, jolly crew, jewel
box, jewelry stall, jetties, jazz, jazz club, jeans, jug of wine, juice, juice stand, jasmine,
jar of shells, jars, vans, vases, veil of fog, venue, vicar, violets, violin, visitors, voices,
tar, tea stall, tea hut, tea garden, thatched roof, thick fog, thin mist, toast, tomb, tombs,
tortoise, tourists, trees, trams, trawlers, truck, tulips, tundra, taverna, towpath, toll road,
toll gate, toucan, lace shop, ladies, lake house, lagoons, lamb, lambs, landing, lantern light,
larks, laundry, lavender, lawn, ledge, lemon trees, lemons, library, lifeboat, lift, lifts,
lighthouses, lime trees, limestone, linen shop, lions, lobsters, locals, lock, locks, low
clouds, low sun, low wall, dairy farm, dairy, deck, deck chair, deck chairs, deep water, diner,
ditch, dock master, dolphin, donkey, donkeys, doorway, dove, doves, downtown, dragonflies,
drizzle, dry sand, dry stone wall, dusty road, dusty track, quince tree, quiet harbor, quiet
inn, quiet water, quiet night, quiet day, ale, tea, hay
`),
  phrases: groups(
    [
      'two, three, four, five, six, seven, eight, nine, ten, many, a few, more, some',
      'gulls, boats, ships, seals, crabs, ducks, geese, swans, terns, herons, whales, dolphins, puffins, pelicans, kites, sails, yachts, kayaks, canoes, islands, coves, caves, cabins, huts, towers, bridges, barns, farms, sheep, goats, cows, ponies, horses, foxes, rabbits, otters, turtles, pines, palms, oaks, benches, cafes, shops, inns, pubs, hills, lakes, ponds, dunes, reefs, cliffs, bays, piers, docks, ferries, trains, buses, bikes, tents, shells, starfish, jellyfish, stops, miles, days, nights, photos, postcards, stamps, tickets, maps, coins',
    ],
    [
      'old, new, small, big, little, tiny, quiet, long, wide, narrow, steep, busy, empty, pretty, nice, lovely, calm, sunny, windy, foggy, misty, rocky, sandy, muddy, shady, hidden, next, first, last, blue, white, red, green, grey, wooden, stone, warm, cool, dark, low, high, tall, dusty, sleepy, cozy, dim, quaint, deep, damp, dull, tidy, leafy, lonely, distant, weathered, another, local, historic',
      'bay, cove, pier, dock, road, path, lane, cafe, gate, hill, lake, pond, cave, arch, fort, port, boat, ship, town, city, park, isle, cape, hotel, lodge, cabin, villa, ferry, train, trail, ridge, cliff, coast, beach, river, canal, tower, harbor, island, valley, bridge, tunnel, street, market, museum, temple, castle, garden, station, chapel, church, farm, barn, wall, mill, inn, pub, lighthouse, marina, jetty, village, square, bakery, windmill, cottage, dune, lagoon, inlet, forest, meadow, orchard, quay, hut, house, bench, stairs, footpath, view, hall, shop, bus, tram, van, jeep, kayak, canoe, wagon, yacht, motel',
    ],
    [
      'near, past, via, visit, walk to, view of, photo of, above, below, behind, beyond, next to, close to, saw, see, by',
      'bay, cove, pier, dock, road, path, lane, cafe, gate, hill, lake, pond, cave, arch, fort, port, boat, ship, town, city, park, isle, cape, hotel, lodge, cabin, villa, ferry, train, trail, ridge, cliff, coast, beach, river, canal, tower, harbor, island, valley, bridge, tunnel, street, market, museum, temple, castle, garden, station, chapel, church, farm, barn, wall, mill, inn, pub, lighthouse, marina, jetty, village, square, bakery, windmill, cottage, dune, lagoon, inlet, forest, meadow, orchard, quay, hut, house, bench, stairs, footpath, view, hall, shop, bus, tram, van, jeep, kayak, canoe, wagon, yacht, motel',
    ],
    [
      'warm, cold, cool, calm, clear, dry, wet, windy, foggy, misty, sunny, rainy, long, quiet, busy, early, late, lazy, dull, hot, mild, breezy, stormy, cloudy, first, last, next',
      'morning, evening, day, night, noon, dawn, dusk, afternoon, weekend, week',
    ],
    [
      'light, heavy, warm, cold, soft, strong, sudden, some, more, no, sea, north, south, east, west',
      'rain, wind, fog, mist, snow, breeze, sun, clouds, waves, tide, swell, spray',
    ],
    [
      'bay, sea, lake, river, harbor, hill, mountain, valley, beach, island, garden, city, canal, park, ocean, dune',
      'view, walk, path, road, trail, cafe, hotel, tour, house, inn, bench, lodge, map, trip, wind, breeze',
    ],
    [
      'bus, tram, train, ferry, boat, taxi, museum, park, day, van, bike, kayak',
      'ticket, tickets, map, stop, tour, ride, pass, fare, trip',
    ],
    [
      'lonely, lost, quiet, distant, noisy, loud, wild, white, grey, black, brown, small, big, tiny, more, no, saw, see, hear, watch, feed, sketch, photo of, old, young, lazy, hungry, sleepy, silver',
      'gull, gulls, heron, herons, whale, whales, swan, swans, duck, ducks, geese, seal, seals, otter, otters, fox, owl, owls, hawk, eagle, crab, crabs, turtle, turtles, goats, sheep, cows, ponies, terns, pelican, puffins',
    ],
    [
      'cafe, hotel, museum, park, chapel, garden, harbor, village, castle, station, market, church, inn, city, island',
      'menu, lobby, garden, gate, door, wall, clock, cat, steps, bench, music, bells, tower, shop, roof, window, lights, stairs, view, map, mural',
    ],
    [
      'drove to, day at, week at, old dock at, jog to, jog past, wade in',
      'bay, cove, lake, beach, harbor, island, park, river, village',
    ],
  ),
  fillers: ['lea', 'ivy', 'quay', 'emu'],
};
