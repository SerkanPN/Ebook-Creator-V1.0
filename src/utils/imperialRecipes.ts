import { EbookChapter, EbookImage, EbookProject } from '../types/ebook';

export type CulinaryVisualStyle =
  | 'copper-stew'
  | 'iznik-poultry'
  | 'stuffed-fruit'
  | 'roast-banquet'
  | 'skewer-grill'
  | 'velvet-soup'
  | 'royal-pilaf'
  | 'palace-pastry'
  | 'imperial-dessert';

function createCulinaryPlateSvg(
  style: CulinaryVisualStyle,
  accentHex: string,
  highlightHex: string,
  bgStartHex: string,
  bgEndHex: string
): string {
  const esc = (c: string) => c.replace('#', '%23');
  const a = esc(accentHex);
  const h = esc(highlightHex);
  const b1 = esc(bgStartHex);
  const b2 = esc(bgEndHex);

  let centerpiece = '';
  if (style === 'copper-stew') {
    centerpiece = `
      <circle cx="300" cy="340" r="210" fill="%2378350f" stroke="%23b45309" stroke-width="10"/>
      <circle cx="300" cy="340" r="185" fill="%23451a03"/>
      <circle cx="300" cy="340" r="165" fill="${a}" opacity="0.9"/>
      <circle cx="245" cy="300" r="32" fill="${h}" opacity="0.9"/>
      <circle cx="335" cy="295" r="28" fill="%23fde68a" opacity="0.85"/>
      <circle cx="285" cy="370" r="36" fill="%23451a03" opacity="0.75"/>
      <circle cx="355" cy="365" r="24" fill="${h}" opacity="0.9"/>
      <circle cx="230" cy="355" r="22" fill="%23fef3c7" opacity="0.8"/>
      <ellipse cx="290" cy="325" rx="18" ry="11" fill="%23fef9c3" opacity="0.7"/>
      <ellipse cx="325" cy="390" rx="14" ry="9" fill="%23fef9c3" opacity="0.65"/>
    `;
  } else if (style === 'iznik-poultry') {
    centerpiece = `
      <circle cx="300" cy="340" r="215" fill="%23f8fafc" stroke="%231d4ed8" stroke-width="10"/>
      <circle cx="300" cy="340" r="192" fill="none" stroke="%230284c7" stroke-width="4" stroke-dasharray="10 8"/>
      <circle cx="300" cy="340" r="168" fill="%23fffbeb"/>
      <ellipse cx="300" cy="340" rx="115" ry="88" fill="${a}" opacity="0.95"/>
      <ellipse cx="275" cy="325" rx="58" ry="42" fill="${h}" opacity="0.85"/>
      <circle cx="345" cy="345" r="24" fill="%23f59e0b" opacity="0.85"/>
      <circle cx="245" cy="375" r="12" fill="%23fef3c7" opacity="0.9"/>
      <circle cx="315" cy="295" r="10" fill="%23fef3c7" opacity="0.9"/>
      <circle cx="360" cy="310" r="9" fill="%2378350f" opacity="0.65"/>
    `;
  } else if (style === 'stuffed-fruit') {
    centerpiece = `
      <circle cx="300" cy="340" r="210" fill="%239a3412" stroke="%23d97706" stroke-width="8"/>
      <circle cx="300" cy="340" r="182" fill="%23291509"/>
      <circle cx="300" cy="350" r="125" fill="${h}"/>
      <ellipse cx="300" cy="310" rx="92" ry="62" fill="${a}"/>
      <ellipse cx="300" cy="310" rx="68" ry="44" fill="%237c2d12" opacity="0.9"/>
      <circle cx="282" cy="306" r="9" fill="%23fef3c7"/>
      <circle cx="315" cy="302" r="8" fill="%23fde68a"/>
      <circle cx="300" cy="322" r="10" fill="%23d97706"/>
      <ellipse cx="300" cy="215" rx="55" ry="20" fill="${h}" stroke="${a}" stroke-width="4"/>
    `;
  } else if (style === 'roast-banquet') {
    centerpiece = `
      <ellipse cx="300" cy="345" rx="235" ry="165" fill="%23b45309" stroke="%23f59e0b" stroke-width="7"/>
      <ellipse cx="300" cy="345" rx="205" ry="138" fill="%23451a03"/>
      <ellipse cx="300" cy="340" rx="142" ry="96" fill="${a}"/>
      <ellipse cx="285" cy="322" rx="95" ry="62" fill="${h}" opacity="0.82"/>
      <circle cx="360" cy="355" r="22" fill="%23fef3c7" opacity="0.85"/>
      <circle cx="235" cy="365" r="18" fill="%2365a30d" opacity="0.8"/>
      <circle cx="385" cy="320" r="15" fill="%23dc2626" opacity="0.8"/>
    `;
  } else if (style === 'skewer-grill') {
    centerpiece = `
      <circle cx="300" cy="340" r="210" fill="%23f8fafc" stroke="%230f766e" stroke-width="8"/>
      <circle cx="300" cy="340" r="185" fill="%23fffbeb"/>
      <ellipse cx="300" cy="345" rx="145" ry="105" fill="%23fde68a" opacity="0.7"/>
      <line x1="160" y1="295" x2="440" y2="295" stroke="%2394a3b8" stroke-width="6"/>
      <line x1="160" y1="375" x2="440" y2="375" stroke="%2394a3b8" stroke-width="6"/>
      <rect x="200" y="275" width="42" height="40" rx="10" fill="${a}"/>
      <rect x="260" y="275" width="42" height="40" rx="10" fill="${h}"/>
      <rect x="320" y="275" width="42" height="40" rx="10" fill="${a}"/>
      <rect x="215" y="355" width="42" height="40" rx="10" fill="${h}"/>
      <rect x="275" y="355" width="42" height="40" rx="10" fill="${a}"/>
      <rect x="335" y="355" width="42" height="40" rx="10" fill="${h}"/>
    `;
  } else if (style === 'velvet-soup') {
    centerpiece = `
      <circle cx="300" cy="340" r="210" fill="%23f8fafc" stroke="%231d4ed8" stroke-width="10"/>
      <circle cx="300" cy="340" r="180" fill="%23e0f2fe"/>
      <circle cx="300" cy="340" r="156" fill="${a}"/>
      <circle cx="300" cy="340" r="120" fill="${h}" opacity="0.72"/>
      <path d="M240 330 Q300 295 355 340 Q300 375 240 330 Z" fill="%23f59e0b" opacity="0.65"/>
      <ellipse cx="275" cy="318" rx="12" ry="7" fill="%23fef9c3"/>
      <ellipse cx="322" cy="358" rx="12" ry="7" fill="%23fef9c3"/>
    `;
  } else if (style === 'royal-pilaf') {
    centerpiece = `
      <circle cx="300" cy="340" r="215" fill="%23f8fafc" stroke="%230284c7" stroke-width="9"/>
      <circle cx="300" cy="340" r="185" fill="%23fffbeb"/>
      <circle cx="300" cy="340" r="150" fill="${a}"/>
      <circle cx="300" cy="340" r="110" fill="${h}" opacity="0.88"/>
      <circle cx="265" cy="315" r="11" fill="%237c2d12" opacity="0.8"/>
      <circle cx="330" cy="308" r="10" fill="%23b91c1c" opacity="0.85"/>
      <circle cx="290" cy="365" r="10" fill="%23b91c1c" opacity="0.85"/>
      <circle cx="345" cy="355" r="11" fill="%23fef3c7" opacity="0.95"/>
      <ellipse cx="245" cy="345" rx="13" ry="8" fill="%23fef3c7" opacity="0.9"/>
      <ellipse cx="308" cy="332" rx="14" ry="8" fill="%23fef3c7" opacity="0.95"/>
    `;
  } else if (style === 'palace-pastry') {
    centerpiece = `
      <circle cx="300" cy="340" r="215" fill="%239a3412" stroke="%23d97706" stroke-width="10"/>
      <circle cx="300" cy="340" r="184" fill="%23451a03"/>
      <polygon points="300,190 435,280 390,445 210,445 165,280" fill="${a}" stroke="${h}" stroke-width="5"/>
      <polygon points="300,225 395,295 362,415 238,415 205,295" fill="${h}" opacity="0.85"/>
      <line x1="300" y1="190" x2="300" y2="445" stroke="%2378350f" stroke-width="3" opacity="0.6"/>
      <line x1="165" y1="280" x2="390" y2="445" stroke="%2378350f" stroke-width="3" opacity="0.6"/>
      <line x1="435" y1="280" x2="210" y2="445" stroke="%2378350f" stroke-width="3" opacity="0.6"/>
    `;
  } else {
    centerpiece = `
      <circle cx="300" cy="340" r="210" fill="%23f8fafc" stroke="%23d97706" stroke-width="8"/>
      <circle cx="300" cy="340" r="182" fill="%23fefce8"/>
      <rect x="200" y="240" width="90" height="90" rx="14" transform="rotate(12 245 285)" fill="${a}"/>
      <rect x="295" y="245" width="90" height="90" rx="14" transform="rotate(-8 340 290)" fill="${h}"/>
      <rect x="245" y="330" width="95" height="90" rx="14" transform="rotate(4 292 375)" fill="${a}"/>
      <circle cx="245" cy="285" r="16" fill="%2315803d" opacity="0.85"/>
      <circle cx="340" cy="290" r="16" fill="%23f59e0b" opacity="0.85"/>
      <circle cx="292" cy="375" r="16" fill="%23b91c1c" opacity="0.85"/>
    `;
  }

  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 840" width="600" height="840"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${b1}"/><stop offset="100%" stop-color="${b2}"/></linearGradient></defs><rect width="600" height="840" fill="url(%23bg)"/><circle cx="140" cy="140" r="190" fill="${h}" opacity="0.08"/><circle cx="480" cy="210" r="160" fill="${a}" opacity="0.1"/>${centerpiece}</svg>`;
}

export const IMPERIAL_RIGHT_PAGE_BG =
  '/assets/aistudio/Mutancana__A_Royal_Ottoman_Recipe_0767319f_2K.jpg_91728d7c_2K_c4680d96.jpg';

export const OTTOMAN_TILE_WATERMARK =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500"><polygon points="250,40 310,190 460,250 310,310 250,460 190,310 40,250 190,190" fill="none" stroke="%23b45309" stroke-width="8" opacity="0.22"/><circle cx="250" cy="250" r="125" fill="none" stroke="%23b45309" stroke-width="5" opacity="0.18"/><circle cx="250" cy="250" r="65" fill="none" stroke="%23b45309" stroke-width="4" opacity="0.2"/><rect x="115" y="115" width="270" height="270" transform="rotate(45 250 250)" fill="none" stroke="%23b45309" stroke-width="5" opacity="0.16"/></svg>';

interface RawImperialRecipe {
  num: number;
  id: string;
  category: string;
  title: string;
  subtitle: string;
  story: string;
  prepTime: string;
  cookTime: string;
  servings: string;
  difficulty: 'Easy' | 'Medium' | 'Mastercraft';
  ingredients: string[];
  steps: { heading: string; detail: string }[];
  imagePrompt: string;
  visualStyle: CulinaryVisualStyle;
  palette: [string, string, string, string]; // accent, highlight, bg1, bg2
}

const RAW_IMPERIAL_RECIPES: RawImperialRecipe[] = [
  // PART 1: MEAT, FRUIT & RICH PALACE DISHES (11 RECIPES)
  {
    num: 1,
    id: 'imp-01-mutancana',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Mutancana (Honeyed Lamb & Dried Fruit Stew)',
    subtitle: 'Honeyed & Sumac-Glazed Braised Lamb with Dried Fruits',
    story:
      'Dating back to the 15th century and the kitchens of Edirne and Topkapi Palace during the reign of Mehmed the Conqueror, Mutancana appears line by line in the 1469 imperial kitchen ledger as the Sultan’s personal favorite. It crowns Central Asia’s ancient marriage of meat and dried fruit with Istanbul’s refined spice, sumac, and honey equilibrium.',
    prepTime: '25 mins',
    cookTime: '55 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    ingredients: [
      '600 g diced lamb shoulder or leg (trimmed of sinew, walnut-sized cubes)',
      '2 tbsp clarified butter (sade yag) or unsalted butter',
      '15 pearl onions, peeled whole',
      '6 sun-dried apricots, halved',
      '6 dried damson plums (prunes), pitted',
      '4 dried figs, stems trimmed and quartered',
      '1/2 cup raw blanched whole almonds',
      '2 tbsp pure wildflower honey',
      '1 tbsp ground or crushed sumac (steeped 15 mins in 1/2 cup boiling water and strained)',
      '1.5 cups hot beef or lamb stock',
      '1 tsp rock salt',
    ],
    steps: [
      {
        heading: 'Steep the Sumac Infusion',
        detail:
          'Steep the sumac in 1/2 cup boiling water for 15 minutes before cooking. Strain through fine cheesecloth or a sieve so only the clear, ruby-tart infusion enters the pot.',
      },
      {
        heading: 'Sear the Lamb',
        detail:
          'Melt and heat clarified butter in a wide, heavy-bottomed copper or cast-iron Dutch oven. Arrange the lamb cubes in a single layer and sear undisturbed for 3 minutes, then turn to brown all sides.',
      },
      {
        heading: 'Brown Onions & Almonds',
        detail:
          'Add whole peeled pearl onions and blanched almonds. Saute over medium heat for 5 minutes until the onions lightly caramelize and the almonds turn golden.',
      },
      {
        heading: 'Slow Braise',
        detail:
          'Pour in hot stock and add rock salt. Bring to a boil, reduce heat to the lowest setting, cover tightly, and simmer 35–40 minutes until the lamb shreds easily.',
      },
      {
        heading: 'Sweet-Tart Glaze',
        detail:
          'Once tender and the broth reduces by half, fold in apricots, prunes, strained sumac water, and honey gently without crushing the fruit.',
      },
      {
        heading: 'Finish with Figs & Rest',
        detail:
          'Nestle quartered dried figs on top last so they remain intact. Cover and simmer 10 minutes until glossy. Rest 10 minutes before serving hot.',
      },
    ],
    imagePrompt:
      'Top-down 45-degree editorial food photography of Ottoman palace dish Mutancana, tender braised lamb cubes glazed with honey and sumac, whole peeled almonds, dried apricots, figs, and prunes in a rich dark glossy sauce, served in a handcrafted hammered copper bowl on a dark walnut wooden table, soft natural side window light, warm moody atmosphere, 8k resolution.',
    visualStyle: 'copper-stew',
    palette: ['#78350f', '#d97706', '#291509', '#0f0a06'],
  },
  {
    num: 2,
    id: 'imp-02-mahmudiye',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Mahmûdiye (Honeyed & Spiced Palace Chicken)',
    subtitle: 'Sultan Mahmud’s Cinnamon, Honey & Apricot Braised Chicken',
    story:
      'Created in the first half of the 19th century by Topkapi Palace head chefs in honor of Sultan Mahmud II (1808–1839), Mahmudiye embodies the graceful transition when Ottoman cuisine encountered European refinement while fiercely preserving classical palace craft.',
    prepTime: '25 mins',
    cookTime: '50 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '4 boneless chicken thighs (or half a heritage chicken cut into large pieces)',
      '2 tbsp clarified butter',
      '1 large yellow onion, finely sliced',
      '1/2 cup whole blanched almonds',
      '1/2 cup dried apricots, diced',
      '2 tbsp dried currants (soaked in warm water 10 mins and drained)',
      '2 tbsp pure wildflower honey',
      'Juice of 1/2 fresh lemon',
      '1 level tsp ground cinnamon',
      '1.5 cups hot chicken stock',
      '1 tsp salt and 1/2 tsp freshly cracked black pepper',
    ],
    steps: [
      {
        heading: 'Toast the Almonds',
        detail:
          'Melt 1 tbsp clarified butter in the pot and toast blanched whole almonds until golden. Remove with a slotted spoon and set aside.',
      },
      {
        heading: 'Brown the Chicken',
        detail:
          'Add remaining 1 tbsp clarified butter and sear chicken pieces over high heat for 5–6 minutes until golden.',
      },
      {
        heading: 'Simmer with Onion & Stock',
        detail:
          'Add sliced onions and saute until translucent. Pour in hot stock, salt, and pepper. Cover and simmer over low heat for 25 minutes.',
      },
      {
        heading: 'Caramelize & Spice',
        detail:
          'Stir in diced apricots, currants, honey, fresh lemon juice, and cinnamon, whisking gently so the spice dissolves smoothly.',
      },
      {
        heading: 'Reduce the Glaze',
        detail:
          'Cook uncovered over medium-low heat for 10–12 minutes until the sauce coats the chicken like a bright amber glaze. Scatter toasted almonds over top to serve.',
      },
    ],
    imagePrompt:
      'Professional food photography of Ottoman palace dish Mahmudiye, golden glazed chicken pieces cooked with dried apricots, currants, cinnamon, and honey, garnished with roasted whole peeled almonds, served in an ornate Iznik ceramic plate on a dark rustic wood table, soft directional window light, 8k.',
    visualStyle: 'iznik-poultry',
    palette: ['#b45309', '#f59e0b', '#1e293b', '#090d16'],
  },
  {
    num: 3,
    id: 'imp-03-terkib-i-cesidiyye',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Terkib-i Çeşidiyye (Imperial Chestnut & Lamb Medley)',
    subtitle: 'Imperial Medley of Lamb, Chestnuts, Chickpeas & Apricots',
    story:
      'Meaning "Composition of Varieties," this 18th-century showcase dish was served at Topkapi Palace ambassadorial receptions (Galebe Divani banquets) to display the empire’s abundance—bringing Bursa chestnuts, Damascus almonds, and Malatya apricots into a single royal pot.',
    prepTime: '30 mins',
    cookTime: '60 mins',
    servings: '6 servings',
    difficulty: 'Medium',
    ingredients: [
      '500 g diced lamb shoulder or loin',
      '1 cup cooked chickpeas, outer skins slipped off',
      '1 cup boiled, peeled whole chestnuts',
      '1/4 cup blanched almonds',
      '1/4 cup pine nuts',
      '6 dried apricots, halved',
      '2 tbsp clarified butter',
      '1 medium onion, finely diced',
      '1.5 tbsp honey or mulberry molasses',
      '1 tsp ground cinnamon and 1/2 tsp allspice',
      '2 cups hot beef stock and 1 tsp salt',
    ],
    steps: [
      {
        heading: 'Refine Chickpeas & Chestnuts',
        detail:
          'Rub skins off cooked chickpeas for a palace-smooth finish. Keep chestnuts firm so they hold their shape.',
      },
      {
        heading: 'Braise the Lamb',
        detail:
          'Melt clarified butter, soften diced onions, add lamb cubes and sear until browned. Add hot stock and salt; cover and simmer 35 minutes.',
      },
      {
        heading: 'Dry-Toast the Nuts',
        detail:
          'In a dry pan over low heat, toast almonds and pine nuts while shaking continuously until lightly blushed.',
      },
      {
        heading: 'Unite All Elements',
        detail:
          'Add skinned chickpeas, whole chestnuts, apricots, cinnamon, allspice, and honey. Gently shake the pot by its handles instead of stirring to protect the chestnuts.',
      },
      {
        heading: 'Final Simmer',
        detail:
          'Cover and simmer on lowest heat 15–20 minutes until thickened. Garnish with toasted almonds and pine nuts before serving.',
      },
    ],
    imagePrompt:
      '45-degree angle food photography of Ottoman dish Terkib-i Cesidiyye, rich lamb stew with whole chestnuts, chickpeas, dried apricots, almonds, and pine nuts in a glossy amber broth, served in a vintage Ottoman brass-rimmed ceramic bowl on a dark oak table, dramatic soft side lighting, 8k.',
    visualStyle: 'copper-stew',
    palette: ['#92400e', '#eab308', '#1c140d', '#0c0907'],
  },
  {
    num: 4,
    id: 'imp-04-kavun-dolmasi',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Kavun Dolması (Stuffed Melon)',
    subtitle: 'Whole Roasted Golden Melon Filled with Spiced Lamb & Pine Nut Pilaf',
    story:
      'One of the crowning glories of Sultan Suleiman the Magnificent’s 16th-century late-summer banquets. Turning an entire firm sweet melon into an edible roasting vessel infuses spiced lamb and aromatic rice with the fruit’s caramelized nectar.',
    prepTime: '30 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Mastercraft',
    ingredients: [
      '1 medium firm, sweet yellow melon (Kirkagac or Canary variety)',
      '250 g ground lamb',
      '1/2 cup Baldo or short-grain rice (soaked 15 mins in warm water, drained)',
      '1 medium onion, finely minced',
      '2 tbsp clarified butter',
      '1.5 tbsp pine nuts',
      '2 tbsp whole blanched almonds',
      '1.5 tbsp dried currants (soaked in warm water)',
      '1 tsp allspice, 1 tsp cinnamon, 1 tsp salt, 1/2 tsp black pepper',
      '1/2 cup hot beef stock',
    ],
    steps: [
      {
        heading: 'Carve the Melon Vessel',
        detail:
          'Slice a 3–4 cm lid off the stem end. Scoop out seeds and hollow part of the flesh leaving a sturdy 1.5 cm wall. Finely dice 2 tbsp of scooped melon flesh.',
      },
      {
        heading: 'Toast Nuts & Saute Aromatics',
        detail:
          'Melt clarified butter in a wide skillet. Toast pine nuts and almonds until pale gold, then soften minced onions.',
      },
      {
        heading: 'Brown Meat & Rice',
        detail:
          'Brown the ground lamb over high heat. Stir in drained rice, currants, diced melon flesh, salt, and spices for 2–3 minutes.',
      },
      {
        heading: 'Par-Cook the Stuffing',
        detail:
          'Pour in 1/4 cup hot stock, cover, and simmer 5–6 minutes until rice absorbs the liquid while remaining al dente.',
      },
      {
        heading: 'Fill & Roast',
        detail:
          'Loosely spoon stuffing into the melon, crown with its lid, set upright in a baking dish with remaining stock, and bake at 180°C (350°F) for 40–45 minutes until tender and blistered. Rest 10 minutes before slicing.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Kavun Dolmasi, a whole roasted golden melon with its top lid removed, stuffed with spiced minced lamb, rice, pine nuts, currants, and whole almonds, served on an ornate copper platter on a dark walnut table, steam rising gently, soft natural window light, 8k.',
    visualStyle: 'stuffed-fruit',
    palette: ['#d97706', '#facc15', '#2a1808', '#110b05'],
  },
  {
    num: 5,
    id: 'imp-05-ayva-dolmasi',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Ayva Dolması (Stuffed Quince)',
    subtitle: 'Whole Quinces Braised in Ruby Grape Molasses Glaze',
    story:
      'Recorded across 17th-century winter palace ledgers, Stuffed Quince was prized both by royal chefs and palace physicians for aiding digestion and fortifying the body against winter chills, leveraging quince seeds for natural pectin and crimson color.',
    prepTime: '25 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    ingredients: [
      '4 medium, round, even-sized quinces',
      '250 g medium-fat ground lamb',
      '1/4 cup rinsed short-grain rice',
      '1 medium onion (grated and squeezed dry)',
      '1.5 tbsp clarified butter',
      '2.5 tbsp pure grape molasses (or 2 tbsp honey)',
      '1 tsp allspice, 1/2 tsp ground cinnamon, 1 tsp salt, 1/2 tsp black pepper',
      '1.5 cups hot water',
    ],
    steps: [
      {
        heading: 'Hollow the Quinces',
        detail:
          'Peel quinces thinly, reserving peels and cores. Cut off stem caps, core carefully without cracking the walls, and hold in acidulated lemon water.',
      },
      {
        heading: 'Knead the Filling',
        detail:
          'Knead ground lamb, rice, squeezed onion, 1/2 tbsp softened butter, salt, and spices thoroughly for 4–5 minutes.',
      },
      {
        heading: 'Stuff & Line the Pan',
        detail:
          'Pack meat filling into quinces and replace caps. Line a wide shallow pan with reserved quince peels and seeds (for natural amber-ruby color), and stand quinces upright.',
      },
      {
        heading: 'Braise in Molasses Sauce',
        detail:
          'Whisk hot water, grape molasses, and remaining butter; pour around the quinces. Cover and simmer gently for 40–45 minutes until fork-tender.',
      },
    ],
    imagePrompt:
      'Professional food photography of Ottoman Ayva Dolmasi, whole peeled quinces stuffed with spiced minced lamb and rice, glazed in a deep ruby-amber grape molasses sauce, arranged in a shallow hammered copper pan on a dark wooden table, soft side lighting, 8k.',
    visualStyle: 'stuffed-fruit',
    palette: ['#991b1b', '#fbbf24', '#261111', '#0e0707'],
  },
  {
    num: 6,
    id: 'imp-06-elmali-yahni',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Elmalı Yahni (Apple Lamb Stew)',
    subtitle: 'Tuffâhiyye — Tart Green Apple, Pearl Onion & Cinnamon Braise',
    story:
      'Recorded under the classical name "Tuffâhiyye" in 16th-century feast registers, this dish exemplifies Ottoman humoral medicine: tart green apples and warming cinnamon balance the rich warmth of lamb to promote effortless digestion.',
    prepTime: '20 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '500 g diced lamb shoulder or leg',
      '3 tart green apples (Granny Smith)',
      '15 pearl onions, peeled whole',
      '2 tbsp clarified butter',
      '1 tbsp pure honey',
      '1 whole cinnamon stick',
      '1.5 cups hot lamb stock',
      '1 tsp salt and 1/2 tsp black pepper',
    ],
    steps: [
      {
        heading: 'Sear Lamb & Onions',
        detail:
          'Heat clarified butter, sear diced lamb over high heat until browned, then toss whole pearl onions for 3–4 minutes.',
      },
      {
        heading: 'Simmer Until Tender',
        detail:
          'Add hot stock, cinnamon stick, salt, and pepper. Cover and braise gently 30–35 minutes until lamb is tender.',
      },
      {
        heading: 'Add Thick Apple Wedges',
        detail:
          'Peel, core, and cut apples into 6–8 thick wedges so they hold their shape. Add wedges and honey, shaking the pot lightly instead of stirring.',
      },
      {
        heading: 'Finish & Serve',
        detail:
          'Simmer covered 10–12 minutes until apples soften. Discard cinnamon stick and serve hot.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Elmali Yahni, tender lamb cubes and pearl onions braised with golden-green apple wedges, cinnamon stick, and honey glaze, served in a traditional turquoise-patterned Iznik ceramic bowl on a dark wood surface, soft window light, 8k.',
    visualStyle: 'copper-stew',
    palette: ['#65a30d', '#facc15', '#152010', '#0a1008'],
  },
  {
    num: 7,
    id: 'imp-07-balli-tavuk',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Tavuk-ı Aseliyye (Honey-Glazed Chicken)',
    subtitle: 'Crispy Butter-Fried Chicken Coated in Spiced Honey & Almonds',
    story:
      'A prized specialty of Topkapi Palace’s private Sultan’s kitchen (Kushane Mutfağı). Palace chefs never cooked poultry in a single step: chicken was gently poached first for velvet tenderness, dried, crisp-fried in clarified butter, and glazed in aromatic honey.',
    prepTime: '20 mins',
    cookTime: '50 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '4 bone-in chicken leg quarters (or 1 small heritage chicken quartered)',
      '3 tbsp clarified butter',
      '2 tbsp pure wildflower honey',
      '1/4 cup blanched slivered almonds',
      '1 tsp ground cinnamon',
      '1/2 tsp ground ginger',
      '1 tsp salt and 5 whole black peppercorns',
    ],
    steps: [
      {
        heading: 'Poach Gently',
        detail:
          'Submerge chicken in hot water with salt and whole peppercorns. Simmer gently 30 minutes until tender yet intact on the bone.',
      },
      {
        heading: 'Dry & Crisp-Fry',
        detail:
          'Drain chicken on a rack for 5 minutes so skin dries completely. Fry both sides in smoking-hot clarified butter until crisp and deep golden.',
      },
      {
        heading: 'Simmer Spiced Honey Glaze',
        detail:
          'In a saucepan, simmer honey, 4 tbsp poaching broth, cinnamon, and ginger for 2–3 minutes until syrupy.',
      },
      {
        heading: 'Glaze & Garnish',
        detail:
          'Plate crispy chicken, drizzle hot spiced honey glaze across the skin, and scatter toasted slivered almonds over top.',
      },
    ],
    imagePrompt:
      'Close-up food photography of Ottoman Balli Tavuk, crispy golden-brown roasted chicken pieces glazed with spiced honey sauce, topped with toasted slivered almonds, served on an antique copper platter over a dark walnut table, warm side light, 8k.',
    visualStyle: 'iznik-poultry',
    palette: ['#b45309', '#fbbf24', '#26180a', '#100a04'],
  },
  {
    num: 8,
    id: 'imp-08-hunkar-begendi',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Hünkâr Beğendi (Sultan’s Delight)',
    subtitle: 'Smoky Roasted Eggplant Veloute Crowned with Braised Lamb',
    story:
      'Born in 1869 at Dolmabahce and Beylerbeyi Palaces during Sultan Abdulaziz’s grand banquets for French Empress Eugenie. By fusing classic French roux-based creaminess with smoky Ottoman roasted eggplant and lamb stew, palace chefs earned the sovereign’s ultimate praise: "The Sultan Liked It."',
    prepTime: '30 mins',
    cookTime: '50 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    ingredients: [
      'Lamb Stew: 500 g diced lamb shoulder, 1 finely diced onion, 2 ripe peeled grated tomatoes, 2 tbsp clarified butter, 1.5 cups hot water, 1 tsp salt, 1/2 tsp pepper',
      'Eggplant Puree: 4 large globe eggplants',
      '2 tbsp unsalted butter and 2 tbsp all-purpose flour',
      '1.5 cups warm whole milk',
      '1/2 cup finely grated aged kashar or sharp provolone cheese',
      '1 tsp salt and a pinch of freshly grated nutmeg',
    ],
    steps: [
      {
        heading: 'Braise the Lamb',
        detail:
          'Sear lamb in clarified butter, saute onion until translucent, stir in grated tomatoes for 3 minutes, add water and seasoning, and braise covered 35–40 minutes.',
      },
      {
        heading: 'Char the Eggplants',
        detail:
          'Prick whole eggplants and blister directly over open flame until skins blacken and interiors collapse. Peel, soak 5 minutes in lemon water, squeeze dry, and chop finely.',
      },
      {
        heading: 'Build the Velvety Puree',
        detail:
          'Cook flour in butter for 2 minutes without browning. Fold in chopped eggplant and mash with a wooden spoon for 3 minutes.',
      },
      {
        heading: 'Whisk Milk & Aged Cheese',
        detail:
          'Stream in warm milk gradually while whisking until silky. Off the heat, fold in grated aged cheese, salt, and nutmeg until melted.',
      },
      {
        heading: 'Crown & Serve',
        detail:
          'Spoon smoky puree onto warm plates, form a shallow well in the center, and ladle the tender lamb stew with its jus over top.',
      },
    ],
    imagePrompt:
      'Food photography of classic Ottoman Hunkar Begendi, smoky creamy roasted eggplant puree topped with tender braised lamb stew in a rich tomato-butter jus, garnished with fresh parsley, served on an Iznik porcelain plate on a dark wooden table, soft window light, 8k.',
    visualStyle: 'copper-stew',
    palette: ['#b91c1c', '#f5f5f4', '#1f1612', '#0b0807'],
  },
  {
    num: 9,
    id: 'imp-09-nar-asi',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Nar Aşı (Pomegranate Lamb Stew)',
    subtitle: 'Nardeng Aşı — Ruby Pomegranate-Molasses Lamb & Pearl Onions',
    story:
      'Prepared with "nardeng" (concentrated sour pomegranate syrup stored in dedicated imperial cellar barrels since the 16th century), this royal autumn stew enchants both eye and palate with its jewel-like ruby sheen and sweet-tart equilibrium.',
    prepTime: '15 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '500 g diced lamb shoulder',
      '15 pearl onions, peeled whole',
      '2 tbsp clarified butter',
      '3 tbsp pure unsweetened pomegranate molasses',
      '1 tbsp grape molasses or wildflower honey',
      '1/2 cup fresh pomegranate arils (for garnish)',
      '1.5 cups hot lamb stock',
      '1 tsp salt and 1/2 tsp black pepper',
    ],
    steps: [
      {
        heading: 'Sear Lamb & Onions',
        detail:
          'Brown diced lamb in hot clarified butter, add whole pearl onions, and saute 4 minutes.',
      },
      {
        heading: 'Braise Until Tender',
        detail:
          'Pour in hot stock, salt, and pepper. Cover and simmer over low heat 35 minutes.',
      },
      {
        heading: 'Reduce Nardeng Sauce',
        detail:
          'Stir in pomegranate molasses and grape molasses. Boil uncovered 8–10 minutes until syrupy and ruby-bright.',
      },
      {
        heading: 'Garnish & Serve',
        detail:
          'Transfer to a warm bowl and scatter crisp fresh pomegranate seeds over top for contrast.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Nar Asi, braised lamb cubes and pearl onions in a glossy deep ruby pomegranate molasses sauce, garnished with fresh jewel-like pomegranate seeds, served in a hammered copper bowl on a dark walnut table, moody soft lighting, 8k.',
    visualStyle: 'copper-stew',
    palette: ['#9f1239', '#fb7185', '#280d14', '#100508'],
  },
  {
    num: 10,
    id: 'imp-10-visneli-yahni',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Vişneli Yahni (Sour Cherry Lamb Stew)',
    subtitle: 'Crimson Morello Cherry Braised Lamb with Cinnamon',
    story:
      'Prepared from sour cherries harvested in the royal gardens of Kutahya and Istanbul and dried for winter palace banquets. In 17th-century registers, sour cherries’ brisk acidity is celebrated for cutting through rich lamb fat effortlessly.',
    prepTime: '15 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '500 g diced lamb shoulder',
      '1 cup pitted sour cherries (fresh, frozen, or rehydrated dried)',
      '1 medium yellow onion, finely diced',
      '2 tbsp clarified butter',
      '1 tbsp pure honey or sugar',
      '1.5 cups hot lamb stock',
      '1 tsp salt and 1/2 tsp ground cinnamon',
    ],
    steps: [
      {
        heading: 'Brown Onions & Lamb',
        detail:
          'Soften diced onion in clarified butter, add lamb cubes, and brown over high heat.',
      },
      {
        heading: 'Simmer Lamb',
        detail:
          'Pour in hot stock and salt; cover and simmer 35 minutes until lamb is tender.',
      },
      {
        heading: 'Infuse Sour Cherries',
        detail:
          'Add pitted sour cherries, honey, and cinnamon. Gently swirl the pot to keep cherries whole.',
      },
      {
        heading: 'Glaze',
        detail:
          'Simmer 10–12 minutes over low heat until cherries dye the sauce a deep garnet hue. Serve hot.',
      },
    ],
    imagePrompt:
      'Professional food photography of Ottoman Visneli Yahni, tender lamb pieces cooked with whole sour cherries in a rich dark crimson glaze, served in a white and cobalt blue Iznik ceramic dish on a dark wooden table, soft directional light, 8k.',
    visualStyle: 'iznik-poultry',
    palette: ['#881337', '#e11d48', '#1f1018', '#0d060a'],
  },
  {
    num: 11,
    id: 'imp-11-kestaneli-kuzu-yahnisi',
    category: 'Part I: Imperial Meat & Fruit Dishes',
    title: 'Kestaneli Kuzu Yahnisi (Chestnut Lamb Stew)',
    subtitle: 'Winter Palace Braise of Lamb, Bursa Chestnuts & Allspice',
    story:
      'Long before potatoes arrived in Anatolia, plump chestnuts dispatched by special imperial couriers from Bursa’s Mount Uludag anchored Topkapi’s winter stews and ranked among the Imperial Council’s most cherished cold-weather dishes.',
    prepTime: '25 mins',
    cookTime: '50 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    ingredients: [
      '500 g large lamb shoulder cubes',
      '250 g peeled whole chestnuts',
      '15 pearl onions, peeled whole',
      '2 tbsp clarified butter',
      '1 tsp allspice, 1/2 tsp cinnamon, 1 tsp salt, 1/2 tsp black pepper',
      '2 cups hot lamb stock',
    ],
    steps: [
      {
        heading: 'Score & Peel Chestnuts',
        detail:
          'Score raw chestnuts along their rounded side, boil 10 minutes, and peel outer shells and inner skins while warm, keeping kernels whole.',
      },
      {
        heading: 'Sear Lamb & Onions',
        detail:
          'Brown lamb in clarified butter, add pearl onions, and saute 4 minutes.',
      },
      {
        heading: 'First Braise',
        detail:
          'Add stock and salt; cover and simmer 25 minutes until lamb is half-tender.',
      },
      {
        heading: 'Simmer with Chestnuts',
        detail:
          'Add whole chestnuts, allspice, cinnamon, and pepper. Shake pot lightly instead of stirring, cover, and simmer 20 minutes more until melt-in-the-mouth tender.',
      },
    ],
    imagePrompt:
      'Food photography of Ottoman Kestaneli Kuzu Yahnisi, succulent lamb stew with whole golden chestnuts and pearl onions in a rich aromatic broth, served in an antique Ottoman copper dish on a dark walnut table, warm soft window lighting, 8k.',
    visualStyle: 'copper-stew',
    palette: ['#78350f', '#ca8a04', '#23160c', '#0e0905'],
  },

  // PART 2: KEBABS, ROASTS & FRIED DELICACIES (7 RECIPES)
  {
    num: 12,
    id: 'imp-12-pirincli-kaz-kebabi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Pirinçli Kaz Kebabı (Rice-Stuffed Roasted Goose)',
    subtitle: 'Grand Winter Solstice Roast Filled with Pine Nut & Currant Pilaf',
    story:
      'Starting in the 16th century, roasted goose stuffed with spiced pilaf crowned Topkapi Palace winter feasts—especially Islamic New Year and Winter Solstice (Seb-i Yelda) banquets. Roasted by masters of the Biryancilar hearth, the spiced rice slowly absorbs the goose’s golden drippings.',
    prepTime: '35 mins',
    cookTime: '2 hrs 15 mins',
    servings: '6–8 servings',
    difficulty: 'Mastercraft',
    ingredients: [
      '1 cleaned whole young goose (approx. 3–3.5 kg)',
      '2 cups Baldo rice (soaked 20 mins in salted water, drained)',
      '2 medium onions, finely diced',
      '2 tbsp clarified butter or unsalted butter',
      '2 tbsp pine nuts and 1/4 cup blanched almonds',
      '2 tbsp dried currants (soaked in warm water)',
      '1 tsp allspice, 1 tsp cinnamon, 1 tsp pepper, 2 tsp salt',
      '2 cups hot chicken or goose stock',
      'Glaze: 1 tbsp grape molasses whisked with 2 tbsp hot water',
    ],
    steps: [
      {
        heading: 'Parboil the Goose',
        detail:
          'Simmer whole goose in salted water covering it for 45 minutes so meat stays succulent. Drain and reserve 2 cups of rich goose broth.',
      },
      {
        heading: 'Cook the Aromatic Stuffing',
        detail:
          'In clarified butter, toast pine nuts and almonds, soften onions, toast rice for 3 minutes, add currants and spices, and simmer 10 minutes with 2 cups goose broth.',
      },
      {
        heading: 'Stuff & Truss',
        detail:
          'Fill the goose cavity loosely with warm pilaf and stitch closed securely with kitchen twine.',
      },
      {
        heading: 'Glaze & Roast',
        detail:
          'Brush skin with grape molasses glaze, pour 1 cup water into pan, cover with parchment and foil, and roast at 180°C (350°F) for 1 hour. Uncover and crisp at 200°C (400°F) for 30 minutes.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Pirincli Kaz Kebabi, whole crispy golden-brown roasted goose carved open to reveal aromatic spiced pilaf rice with pine nuts, currants, and almonds inside, served on a large hammered copper platter on a dark walnut table, soft natural side lighting, 8k.',
    visualStyle: 'roast-banquet',
    palette: ['#9a3412', '#f59e0b', '#27140a', '#0f0804'],
  },
  {
    num: 13,
    id: 'imp-13-kuzu-dolmasi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Kuzu Dolması (Imperial Stuffed Lamb)',
    subtitle: 'Ceremonial Slow-Roasted Lamb Filled with Spiced Liver & Almond Pilaf',
    story:
      'The undisputed centerpiece of Sûr-ı Hümâyun—Topkapi Palace’s royal weddings and princes’ circumcision festivals. Slowly roasted in garden spit hearths or stone ovens, the whole lamb arrived stuffed with jewel-toned liver and nut pilaf to be carved personally by the Chief Chef.',
    prepTime: '40 mins',
    cookTime: '3 hrs',
    servings: '10–12 servings',
    difficulty: 'Mastercraft',
    ingredients: [
      '1 whole milk-fed lamb rack/saddle (or bone-in shoulder & rib cage, 4–5 kg)',
      '3 cups rinsed Baldo rice',
      '300 g lamb liver, trimmed and finely diced',
      '2 large onions, finely diced',
      '3 tbsp clarified butter',
      '3 tbsp pine nuts, 3 tbsp dried currants, 1/2 cup blanched almonds',
      '1 tsp allspice, 1 tsp cinnamon, 1 tsp pepper, 2 tsp salt',
      '3.5 cups hot beef stock',
      'Exterior Rub: 2 tbsp yogurt, 1 tbsp melted clarified butter, 1 tsp salt',
    ],
    steps: [
      {
        heading: 'Prepare Liver Pilaf',
        detail:
          'Toast pine nuts and almonds in clarified butter, soften onions, sear diced liver 4–5 minutes, toast rice and currants with spices, and par-cook 10 minutes with stock.',
      },
      {
        heading: 'Stuff the Lamb',
        detail:
          'Season lamb interior and exterior with salt, pack cooled pilaf inside the rib cavity, and stitch tightly closed with butcher twine.',
      },
      {
        heading: 'Yogurt-Butter Baste',
        detail:
          'Whisk yogurt and melted clarified butter and brush generously over the lamb.',
      },
      {
        heading: 'Slow Royal Roast',
        detail:
          'Seal tightly over water in a roasting pan with wet parchment and foil; slow-roast at 160°C (320°F) for 2.5 hours, then uncover and crisp at 200°C (400°F) for 30 minutes.',
      },
    ],
    imagePrompt:
      'Grand banquet food photography of Ottoman Kuzu Dolmasi, slow-roasted golden crispy whole lamb rack stuffed with spiced liver and almond pilaf rice, garnished with roasted almonds and fresh herbs, served on an ornate antique brass tray over a dark oak table, dramatic window lighting, 8k.',
    visualStyle: 'roast-banquet',
    palette: ['#7c2d12', '#fbbf24', '#22130b', '#0d0704'],
  },
  {
    num: 14,
    id: 'imp-14-orman-kebabi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Orman Kebabı (Palace Forest Kebab)',
    subtitle: 'Saray Usulü — Demi-Glace Lamb Braise with Caramelized Roots & Thyme',
    story:
      'Prepared in the 18th century for the royal court returning from hunting excursions in Belgrad Forest and Kagithane meadows. Unlike rustic versions using tomato paste, the palace kitchen relied purely on bone-rich reduced lamb jus and wild mountain thyme.',
    prepTime: '25 mins',
    cookTime: '55 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '600 g diced lamb shoulder or leg',
      '2 medium potatoes, large dice',
      '2 carrots, thick rounds or large dice',
      '1 cup cooked fresh green peas',
      '15 pearl onions, peeled whole',
      '2 tbsp clarified butter',
      '2 cups hot bone-in lamb stock',
      '1 tsp fresh thyme (or wild dried oregano/thyme)',
      '1/2 tsp allspice, 1 tsp salt, 1/2 tsp black pepper',
    ],
    steps: [
      {
        heading: 'Sear Meat & Pearl Onions',
        detail:
          'Brown lamb in hot clarified butter, add whole pearl onions, and saute 4 minutes.',
      },
      {
        heading: 'Braise in Bone Broth',
        detail:
          'Add hot stock and salt; cover and simmer 30 minutes until half tender.',
      },
      {
        heading: 'Crisp-Saute Vegetables Separately',
        detail:
          'In palace fashion, lightly saute potato and carrot cubes in 1 tsp clarified butter for 3–4 minutes so they never crumble in the stew.',
      },
      {
        heading: 'Simmer & Finish',
        detail:
          'Fold in golden vegetables, peas, allspice, thyme, and pepper. Cover and simmer 20 minutes until glazed and tender.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Saray Usulu Orman Kebabi, tender braised lamb cubes with pearl onions, golden potato cubes, carrots, and bright green peas in a rich glossy brown demi-glace jus, garnished with thyme sprigs, served in an Iznik ceramic bowl on a dark walnut table, soft side light, 8k.',
    visualStyle: 'copper-stew',
    palette: ['#78350f', '#84cc16', '#1b1d12', '#0a0b07'],
  },
  {
    num: 15,
    id: 'imp-15-kirma-tavuk-kebabi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Kırma Tavuk Kebabı (Flattened Palace Chicken)',
    subtitle: '19th-Century Spatchcocked Crispy Chicken with Garlic-Almond Jus',
    story:
      'Recorded in the 1844 Ottoman classic Melceü’t-Tabbâhîn, this ingenious technique lightly cracked the bird’s breastbone and ribs with the back of a cleaver—creating the 19th-century palace ancestor of spatchcock roasting so every piece stays moist while absorbing roasted almond-garlic butter.',
    prepTime: '20 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    ingredients: [
      '1 small whole heritage chicken (or 4 bone-in leg quarters)',
      '2 tbsp clarified butter',
      'Marinade: juice of 1 grated onion, 2 tbsp olive oil, 1 tsp salt, 1/2 tsp pepper, 1/2 tsp cinnamon',
      'Topping Sauce: 1 tbsp clarified butter, 2 crushed garlic cloves, 1/4 cup blanched slivered almonds, 1/2 cup hot chicken broth',
    ],
    steps: [
      {
        heading: 'Flatten & Marinate',
        detail:
          'Remove backbone with kitchen shears, lightly press ribs flat with the dull edge of a cleaver, rub thoroughly with onion-cinnamon marinade, and rest 1 hour.',
      },
      {
        heading: 'Cast-Iron Sear & Roast',
        detail:
          'Sear skin-side down in 2 tbsp hot clarified butter for 5 minutes until crisp, flip for 3 minutes, then roast at 190°C (375°F) for 30 minutes.',
      },
      {
        heading: 'Garlic-Almond Butter Jus',
        detail:
          'Toast slivered almonds in 1 tbsp clarified butter, flash crushed garlic for 30 seconds, add hot chicken broth, and simmer 2 minutes.',
      },
      {
        heading: 'Serve Hot',
        detail:
          'Pour hot almond-garlic glaze over the crisp flattened chicken and serve immediately.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Kirma Tavuk Kebabi, flattened whole golden-crispy roasted chicken basted in butter, topped with toasted slivered almonds and glossy garlic-broth glaze, served on a hammered copper platter over a dark wood table, warm natural light, 8k.',
    visualStyle: 'roast-banquet',
    palette: ['#b45309', '#fde047', '#261708', '#100a04'],
  },
  {
    num: 16,
    id: 'imp-16-sut-kebabi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Süt Kebabı (Milk-Marinated Lamb Skewers)',
    subtitle: 'Melt-in-the-Mouth Grilled Lamb Tenderized in Fresh Whole Milk',
    story:
      'Developed by Topkapi’s Kebapçılar Guild and favored at Sultan Abdulhamid II’s Yildiz Palace table. Lactic acid in whole milk gently relaxes muscle fibers while onion juice and cracked black pepper create a delicate smoky crust over embers.',
    prepTime: '20 mins (+4 hrs chill)',
    cookTime: '15 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '600 g trimmed lamb tenderloin or boneless leg cubes',
      '1 cup whole milk',
      '1 large onion (grated and strained for juice only)',
      '2 tbsp olive oil',
      '1 tsp freshly cracked black pepper',
      '1 tsp salt (added just before grilling)',
      '1 tbsp melted clarified butter (for basting)',
    ],
    steps: [
      {
        heading: 'Whisk Milk Marinade',
        detail:
          'Combine milk, onion juice, olive oil, and pepper. Omit salt at this stage so the lamb stays plump.',
      },
      {
        heading: 'Chill to Tenderize',
        detail:
          'Submerge lamb cubes completely, cover, and refrigerate at least 4 hours (or overnight).',
      },
      {
        heading: 'Skewer & Salt',
        detail:
          'Bring meat to room temperature 15 minutes before cooking, drain marinade, sprinkle with salt, and thread onto skewers.',
      },
      {
        heading: 'Char & Baste',
        detail:
          'Grill over smoking-hot cast iron or embers, turning 3–4 minutes per side while brushing with clarified butter. Serve juicy on warm flatbread.',
      },
    ],
    imagePrompt:
      'Close-up food photography of Ottoman Sut Kebabi, tender milk-marinated lamb skewers grilled to golden-brown perfection with slight char marks, brushed with clarified butter, served on warm flatbread over an antique copper plate on a dark walnut table, moody soft side light, 8k.',
    visualStyle: 'skewer-grill',
    palette: ['#92400e', '#f59e0b', '#221710', '#0d0906'],
  },
  {
    num: 17,
    id: 'imp-17-terkib-i-sis-kebabi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Terkib-i Şiş Kebabı (Spiced Imperial Skewers)',
    subtitle: 'Clove, Cinnamon & Allspice Marinated Skewers with Charred Pearl Onions',
    story:
      'Called "Terkib-i" (specially compounded) to set it apart from ordinary street kebabs, this 19th-century banquet first course marinated choice lamb in a fragrant trio of ground clove, cinnamon, and onion juice, presented at ambassadorial tables on silver or tinned-copper skewers.',
    prepTime: '20 mins (+3 hrs chill)',
    cookTime: '15 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '600 g lamb tenderloin or leg cubes',
      '1 large onion, grated and pressed for juice',
      '2 tbsp melted clarified butter',
      '1/2 tsp ground cinnamon, 2 crushed cloves (powdered), 1/2 tsp allspice',
      '1 tsp salt and 1/2 tsp black pepper',
      'Garnish Skewers: 8 whole pearl onions and 4 sweet green peppers',
    ],
    steps: [
      {
        heading: 'Prepare Spice Marinade',
        detail:
          'Whisk onion juice, 1 tbsp clarified butter, cinnamon, powdered clove, allspice, and pepper.',
      },
      {
        heading: 'Marinate',
        detail:
          'Coat lamb evenly, cover, and chill at least 3 hours to absorb warm spice aromatics.',
      },
      {
        heading: 'Thread with Aromatics',
        detail:
          'Season with salt just before skewering; alternate lamb cubes with whole pearl onions and sweet green pepper pieces.',
      },
      {
        heading: 'Grill & Glaze',
        detail:
          'Sear over high heat 12–15 minutes, rotating evenly. Drizzle remaining 1 tbsp melted clarified butter over hot skewers before serving.',
      },
    ],
    imagePrompt:
      'Professional food photography of Ottoman Terkib-i Sis Kebabi, spice-marinated lamb skewers alternating with charred pearl onions and green peppers, glossy with clarified butter, served on a traditional Iznik ceramic platter on a dark rustic table, soft window light, 8k.',
    visualStyle: 'skewer-grill',
    palette: ['#7c2d12', '#15803d', '#15201c', '#080e0c'],
  },
  {
    num: 18,
    id: 'imp-18-bademli-tavuk-kizartmasi',
    category: 'Part II: Imperial Kebabs & Roasts',
    title: 'Bademli Tavuk Kızartması (Saffron & Almond Fried Chicken)',
    subtitle: 'Crisp Golden Chicken Drenched in Velvety Saffron-Almond Sauce',
    story:
      'An indispensable centerpiece of Topkapi Palace Ramadan iftar dinners and sacred candle-lit nights. Dyed bright gold with precious saffron threads and studded with roasted blanched almonds, it symbolized both imperial prosperity and medicinal vitality.',
    prepTime: '20 mins',
    cookTime: '45 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    ingredients: [
      '4 bone-in chicken leg quarters (or 1 whole chicken quartered)',
      '3 tbsp clarified butter',
      '1/2 cup whole blanched almonds',
      '1 generous pinch saffron threads (steeped 15 mins in 1/4 cup hot chicken broth)',
      '1 tbsp all-purpose flour',
      '1.5 cups hot chicken broth',
      '1 tsp salt and 1/2 tsp white or black pepper',
    ],
    steps: [
      {
        heading: 'Simmer Chicken Halfway',
        detail:
          'Simmer chicken quarters in salted water covering them for 25 minutes until half-tender; drain and pat completely dry.',
      },
      {
        heading: 'Crisp-Fry in Clarified Butter',
        detail:
          'Fry in 2 tbsp hot clarified butter until skin turns crisp and deeply golden on both sides; arrange on a warm platter.',
      },
      {
        heading: 'Toast Almonds & Roux',
        detail:
          'In the same pan, melt remaining 1 tbsp clarified butter, toast whole almonds until pink-gold, stir in 1 tbsp flour and cook 1 minute.',
      },
      {
        heading: 'Whisk Velvety Saffron Sauce',
        detail:
          'Whisk in hot chicken broth and steeped saffron infusion (threads included); simmer 4–5 minutes until silky and bright gold, season with pepper, and spoon generously over crispy chicken.',
      },
    ],
    imagePrompt:
      '45-degree editorial food photography of Ottoman Bademli Tavuk Kizartmasi, golden-fried chicken pieces drenched in a velvety saffron-infused yellow broth sauce with whole roasted peeled almonds, served in an ornate copper dish on a dark walnut table, soft directional light, 8k.',
    visualStyle: 'iznik-poultry',
    palette: ['#d97706', '#facc15', '#281d0a', '#110b03'],
  },

  // PART 3: SOUPS & SPECIAL PALACE PILAFS (7 RECIPES)
  {
    num: 19,
    id: 'imp-19-badem-corbasi',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Badem Çorbası (Velvety Almond Soup)',
    subtitle: 'Porcelain-White Ground Almond & Nutmeg Silk Broth',
    story:
      'Recorded since the 15th century across both Edirne and Topkapi Palaces as the nobility’s purest opening course. Prepared for Eid mornings and convalescing royals, its ivory sheen stood as a visual emblem of purity and courtly grace.',
    prepTime: '20 mins',
    cookTime: '25 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '1 cup raw blanched almonds',
      '2 tbsp unsalted or clarified butter',
      '2 tbsp all-purpose flour',
      '3 cups clear strained hot chicken stock',
      '1 cup warm whole milk',
      '1 tsp salt, 1/2 tsp white pepper, 1 pinch freshly grated nutmeg',
      'Garnish: 1 tsp butter, 2 tbsp toasted slivered almonds',
    ],
    steps: [
      {
        heading: 'Grind Almond Paste',
        detail:
          'Grind blanched almonds in a mortar or food processor with 3–4 tbsp milk into an ultra-smooth ivory paste.',
      },
      {
        heading: 'Cook Pale Roux',
        detail:
          'Melt butter in a soup pot, stir in flour, and cook gently for 2 minutes over low heat keeping the roux strictly snow-white.',
      },
      {
        heading: 'Whisk Stock & Almond Paste',
        detail:
          'Stream in hot stock while whisking constantly. Once simmering, whisk in the smooth almond paste.',
      },
      {
        heading: 'Finish with Milk & Nutmeg',
        detail:
          'Simmer gently 10 minutes, add warm milk, salt, white pepper, and nutmeg, simmer 5 minutes more, blend briefly for silkiness, and crown with butter-toasted almond flakes.',
      },
    ],
    imagePrompt:
      'Close-up food photography of Ottoman Badem Corbasi, velvety creamy white almond soup garnished with toasted slivered almonds and a drizzle of golden melted butter, served in a traditional hand-painted Iznik ceramic bowl on a dark walnut table, soft natural window light, 8k.',
    visualStyle: 'velvet-soup',
    palette: ['#fefce8', '#f59e0b', '#132032', '#09101a'],
  },
  {
    num: 20,
    id: 'imp-20-terbiyeli-saray-iskembesi',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Terbiyeli Saray İşkembesi (Royal Egg-Lemon Tripe Soup)',
    subtitle: 'Bay-Infused Broth Finished with Silky Egg-Yogurt Liaison',
    story:
      'Distinctly elevated from street-stall tripe soup in Melceü’t-Tabbâhîn through a refined egg-yolk, yogurt, and bay-leaf terbiye technique. Served in Topkapi Palace after Ramadan prayers and winter Halva Conversations as a soothing digestive elixir.',
    prepTime: '30 mins',
    cookTime: '1 hr 15 mins',
    servings: '4–6 servings',
    difficulty: 'Medium',
    ingredients: [
      '500 g thoroughly cleaned beef or lamb tripe',
      '2 dried bay leaves and 1 whole peeled yellow onion',
      '6 cups hot water',
      'Royal Liaison (Terbiye): 2 egg yolks, juice of 1 lemon, 2 tbsp flour, 3 tbsp strained yogurt',
      'Topping: 2 tbsp butter, 3 crushed garlic cloves, 3 tbsp grape vinegar, 1 tsp mild red paprika',
    ],
    steps: [
      {
        heading: 'Vinegar Cleanse & Parboil',
        detail:
          'Soak tripe 15 minutes in salted vinegar water, rinse, boil 10 minutes in fresh water, and discard first water completely.',
      },
      {
        heading: 'Aromatic Boil',
        detail:
          'Return tripe with 6 cups hot water, bay leaves, whole onion, and 1 tsp salt; simmer 1 hour (or pressure-cook 35 minutes) until buttery-soft.',
      },
      {
        heading: 'Dice & Strain',
        detail:
          'Strain and reserve crystal-clear broth. Discard onion and bay leaves; dice tripe into small bite-sized cubes and return to broth.',
      },
      {
        heading: 'Temper the Silk Liaison',
        detail:
          'Whisk yolks, flour, yogurt, and lemon juice smooth. Slowly temper with a ladle of hot broth before whisking back into the pot; simmer 5 minutes. Serve with sizzling paprika butter and garlic vinegar.',
      },
    ],
    imagePrompt:
      'Food photography of Ottoman Terbiyeli Saray Iskembesi, rich velvety egg-lemon thickened tripe soup drizzled with sizzling paprika-infused melted butter, served with a small copper side dish of garlic vinegar on a dark wooden table, soft moody lighting, 8k.',
    visualStyle: 'velvet-soup',
    palette: ['#fef3c7', '#dc2626', '#26140f', '#0e0705'],
  },
  {
    num: 21,
    id: 'imp-21-safranli-saray-pilavi',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Safranlı Saray Pilavı (Golden Saffron Palace Pilaf)',
    subtitle: 'Zerrin Pilav — Saffron, Turmeric, Pine Nut & Almond Imperial Rice',
    story:
      'Known in palace protocol as "Zerrin Pilav" (Golden Pilaf), rice in Topkapi was never a mere side dish—it stood as a centerpiece of rank. Equal in value by weight to gold, genuine saffron graced royal coronation and Eid tables.',
    prepTime: '25 mins',
    cookTime: '25 mins',
    servings: '4–6 servings',
    difficulty: 'Easy',
    ingredients: [
      '2 cups Baldo rice (soaked 20 mins in warm salted water, rinsed clear)',
      '2 tbsp clarified butter',
      '1 generous pinch genuine saffron (steeped 15 mins in 1/4 cup hot broth)',
      '1/2 tsp ground turmeric',
      '1/4 cup blanched whole almonds and 2 tbsp pine nuts',
      '2.5 cups hot chicken or beef stock',
      '1.5 tsp salt and 1/2 tsp white pepper',
    ],
    steps: [
      {
        heading: 'Infuse Saffron',
        detail:
          'Steep saffron threads in 1/4 cup hot broth 15 minutes before cooking until luminous amber.',
      },
      {
        heading: 'Toast Nuts & Glassy Rice',
        detail:
          'In clarified butter, blush pine nuts and almonds, then saute drained rice 4–5 minutes until translucent and glassy.',
      },
      {
        heading: 'Pour Golden Broth',
        detail:
          'Fold in turmeric, salt, and white pepper for 1 minute. Pour in hot stock and steeped saffron threads.',
      },
      {
        heading: 'Steam & Fluff',
        detail:
          'Cover tightly, boil 2 minutes, reduce to lowest flame for 15 minutes until absorbed, then steam wrapped in a clean kitchen towel for 15 minutes before fluffing.',
      },
    ],
    imagePrompt:
      '45-degree editorial food photography of Ottoman Safranli Saray Pilavi, fluffy golden-yellow saffron and turmeric rice studded with whole roasted peeled almonds and pine nuts, served on a blue-and-white Iznik porcelain platter on a dark walnut table, soft natural window light, 8k.',
    visualStyle: 'royal-pilaf',
    palette: ['#eab308', '#fef08a', '#16243b', '#090f1a'],
  },
  {
    num: 22,
    id: 'imp-22-nar-danesi-pilavi',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Nar Danesi Pilavı (Jeweled Pomegranate Pilaf)',
    subtitle: 'Dâne-i Nâr — Snowy Buttered Rice Studded with Ruby Arils & Currants',
    story:
      'Cataloged in 17th-century palace records as "Dâne-i Nâr," this graceful pilaf marries snowy rice with jewel-bright ruby pomegranate seeds and dark currants—symbolizing abundance and imperial visual refinement.',
    prepTime: '20 mins',
    cookTime: '25 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    ingredients: [
      '2 cups Baldo rice (rinsed and drained)',
      '2 tbsp clarified butter',
      '2 tbsp pine nuts and 2 tbsp dried currants (soaked in warm water)',
      '1 cup fresh ruby pomegranate arils from 1 large sweet-tart pomegranate',
      '1/2 tsp ground cinnamon and 1/2 tsp allspice',
      '2.5 cups hot beef or chicken stock',
      '1.5 tsp salt and 1 pinch sugar',
    ],
    steps: [
      {
        heading: 'Toast Pine Nuts & Rice',
        detail:
          'Blush pine nuts in clarified butter, then saute drained rice 4 minutes until translucent.',
      },
      {
        heading: 'Add Spices & Simmer',
        detail:
          'Stir in soaked currants, salt, pinch of sugar, cinnamon, and allspice. Add hot stock, cover, and cook on lowest heat 15 minutes.',
      },
      {
        heading: 'Fold in Ruby Arils Off Heat',
        detail:
          'Turn off flame and scatter three-quarters of fresh pomegranate seeds over hot rice without cooking them directly so they stay crisp and juicy.',
      },
      {
        heading: 'Rest & Crown',
        detail:
          'Steam covered with a towel for 15 minutes, fold gently, and scatter remaining pomegranate jewels on top.',
      },
    ],
    imagePrompt:
      'Top-down 45-degree food photography of Ottoman Nar Danesi Pilavi, fluffy white buttered rice pilaf jeweled with fresh ruby pomegranate seeds, dark currants, and toasted pine nuts, served in an ornate hammered copper bowl on a dark oak table, soft side lighting, 8k.',
    visualStyle: 'royal-pilaf',
    palette: ['#f8fafc', '#be123c', '#291214', '#100708'],
  },
  {
    num: 23,
    id: 'imp-23-perdeli-pilav',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Perdeli Pilav (Almond-Crusted Dome Pilaf)',
    subtitle: 'Golden Pastry Veil Enclosing Spiced Chicken & Currant Rice',
    story:
      'Adopted into Topkapi Palace from southeastern Anatolia during the 16th century, this dramatic dome pilaf graced royal weddings: the pastry veil symbolizes family privacy, whole almonds signify future heirs, and aromatic spices represent life’s rich flavors.',
    prepTime: '40 mins',
    cookTime: '45 mins',
    servings: '6 servings',
    difficulty: 'Mastercraft',
    ingredients: [
      'Pastry Dough: 1 egg, 2 tbsp yogurt, 3 tbsp melted butter, 1/2 tsp salt, ~1.5 cups flour',
      'Mold Lining: 1 tbsp room-temp butter, 1/2 cup blanched whole almonds',
      'Pilaf Filling: 2 cups Baldo rice, 300 g shredded poached chicken, 2 tbsp clarified butter, 2 tbsp pine nuts, 2 tbsp currants, 1 tsp allspice, 1/2 tsp cinnamon, 1/2 tsp black pepper, 2.5 cups hot chicken stock, 1.5 tsp salt',
    ],
    steps: [
      {
        heading: 'Cook Al-Dente Chicken Pilaf',
        detail:
          'Toast pine nuts in clarified butter, saute rice 3 minutes, fold in shredded chicken, currants, and spices, and cook 10 minutes in hot stock until barely tender; let cool slightly.',
      },
      {
        heading: 'Knead & Roll Dough',
        detail:
          'Knead egg, yogurt, butter, salt, and flour into a smooth, supple dough and rest 15 minutes.',
      },
      {
        heading: 'Arrange Almond Mosaic',
        detail:
          'Coat a deep domed copper pot or bundt pan thickly with soft butter and press whole blanched almonds in symmetrical floral or herringbone patterns onto base and walls.',
      },
      {
        heading: 'Seal & Bake Golden Dome',
        detail:
          'Line pan gently with 2–3 mm rolled dough, fill with spiced pilaf, fold edges closed tightly like a parcel, and bake at 190°C (375°F) for 35–40 minutes until crisp amber-gold. Invert onto a platter and slice.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Perdeli Pilav, a dome-shaped golden-baked pastry crust studded symmetrically with whole blanched almonds, with one wedge sliced open to reveal steaming spiced chicken, pine nut, and currant rice pilaf inside, served on an antique brass platter on a dark walnut table, warm natural window light, 8k.',
    visualStyle: 'palace-pastry',
    palette: ['#d97706', '#fef3c7', '#29170a', '#100804'],
  },
  {
    num: 24,
    id: 'imp-24-acem-pilavi',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Acem Pilavı (Persian-Style Palace Pilaf)',
    subtitle: 'Caramelized Lamb & Sweet Julienne Carrots Layered Under Spiced Rice',
    story:
      'Introduced to Topkapi Palace in the 16th century by master chefs arriving from the courts of Tabriz and Isfahan. Combining sweet caramelized carrots, tender lamb, cinnamon, and pine nuts, it serves simultaneously as showstopping main course and pilaf.',
    prepTime: '25 mins',
    cookTime: '45 mins',
    servings: '4–6 servings',
    difficulty: 'Medium',
    ingredients: [
      '2 cups Baldo or Basmati rice (rinsed and drained)',
      '400 g finely diced lamb shoulder',
      '2 large sweet carrots, finely julienned into matchsticks',
      '1 medium yellow onion, thinly sliced',
      '3 tbsp clarified butter',
      '2 tbsp pine nuts and 2 tbsp dried currants',
      '1 tsp ground cinnamon, 1/2 tsp allspice, 1/2 tsp black pepper',
      '3 cups hot beef stock and 1.5 tsp salt',
    ],
    steps: [
      {
        heading: 'Braise Lamb Tender',
        detail:
          'Sear diced lamb in 2 tbsp clarified butter, add 1 cup hot stock, and simmer covered 25 minutes until buttery tender.',
      },
      {
        heading: 'Caramelize Carrots & Onions',
        detail:
          'In 1 tbsp clarified butter, blush pine nuts, then saute onions and julienned carrots for 6–7 minutes until sweet and golden.',
      },
      {
        heading: 'Layer Rice Without Stirring',
        detail:
          'Spread caramelized carrots evenly atop the meat; layer rinsed rice, currants, spices, and salt cleanly on top.',
      },
      {
        heading: 'Steam & Invert',
        detail:
          'Pour 2 cups hot stock over rice, cover, cook 15 minutes on lowest heat, rest 15 minutes, and invert onto a serving platter so lamb and sweet carrots crown the dome.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Acem Pilavi, aromatic spiced rice pilaf crowned with tender caramelized lamb cubes, julienned sweet carrots, toasted pine nuts, and currants, served on an ornate Iznik ceramic platter on a dark wooden table, soft directional light, 8k.',
    visualStyle: 'royal-pilaf',
    palette: ['#ea580c', '#fde047', '#26140a', '#0f0704'],
  },
  {
    num: 25,
    id: 'imp-25-duvakli-pilav',
    category: 'Part III: Palace Soups & Special Pilafs',
    title: 'Duvaklı Pilav (Bridal Veil Pilaf)',
    subtitle: 'Snowy White Rice Veiled in Allspice Minced Lamb & Toasted Almonds',
    story:
      'Named for the spiced lamb and almond blanket draped across snowy buttered rice like a bridal veil. Served across imperial mansions and palace wedding feasts to bless bride and groom with lifelong harmony and plenty.',
    prepTime: '25 mins',
    cookTime: '30 mins',
    servings: '4–6 servings',
    difficulty: 'Easy',
    ingredients: [
      'Pilaf: 2 cups Baldo rice, 2 tbsp clarified butter, 2.5 cups hot broth, 1.5 tsp salt',
      'Bridal Veil Topping: 250 g ground lamb, 1 finely minced onion, 1 tbsp clarified butter, 1/2 cup whole blanched almonds, 1 tsp allspice, 1/2 tsp cinnamon, 1/2 tsp black pepper, 1 tsp salt',
    ],
    steps: [
      {
        heading: 'Steam Pure White Pilaf',
        detail:
          'Saute rinsed rice in 2 tbsp clarified butter for 4 minutes, cook with salt and hot broth 15 minutes, and steam 15 minutes wrapped in a towel.',
      },
      {
        heading: 'Toast Whole Almonds',
        detail:
          'In 1 tbsp clarified butter, roast blanched almonds until shining gold; reserve separately.',
      },
      {
        heading: 'Brown Spiced Minced Lamb',
        detail:
          'Soften minced onion in the same skillet, brown ground lamb thoroughly until crumbly, then season with allspice, cinnamon, pepper, and salt.',
      },
      {
        heading: 'Drape the Veil',
        detail:
          'Mound snowy pilaf into a warm dome on a platter, cloak completely with spiced minced lamb, and arrange glistening roasted almonds across the crown.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Duvakli Pilav, a mound of snowy white buttered rice pilaf completely veiled with savory spiced minced lamb and garnished with golden roasted whole peeled almonds, served on a blue-and-white Iznik plate on a dark walnut table, soft window light, 8k.',
    visualStyle: 'royal-pilaf',
    palette: ['#f8fafc', '#92400e', '#1a202c', '#0b0e14'],
  },

  // PART 4: IMPERIAL PALACE PASTRIES (3 RECIPES)
  {
    num: 26,
    id: 'imp-26-saray-boregi',
    category: 'Part IV: Imperial Palace Pastries',
    title: 'Saray Böreği (Imperial Layered Pastry)',
    subtitle: 'Twelve Paper-Thin Hand-Rolled Sheets Brushed with Buffalo Clotted Cream',
    story:
      'The ultimate test of Topkapi Palace’s Pastry Guild (Hamurcular Ocağı). Served on Eid mornings after Imperial Council meetings and ambassadorial feasts, it sets itself apart through paper-thin yufka sheets brushed layer by layer with clarified butter and rich buffalo kaymak around almond-studded lamb.',
    prepTime: '45 mins',
    cookTime: '35 mins',
    servings: '6–8 servings',
    difficulty: 'Mastercraft',
    ingredients: [
      'Dough: 3.5 cups sifted pastry flour, 1 egg, 1 tbsp grape vinegar, 1 tsp salt, 1 cup warm water',
      'Layering: 150 g melted clarified butter, 100 g softened buffalo clotted cream (kaymak)',
      'Filling: 350 g ground lamb, 1 large finely minced onion, 1/4 cup slivered almonds, 2 tbsp pine nuts, 1 tsp allspice, 1/2 tsp pepper, 1 tsp salt',
    ],
    steps: [
      {
        heading: 'Knead & Rest Dough Balls',
        detail:
          'Knead flour, egg, vinegar, salt, and warm water into a silky elastic dough. Divide into 12 equal balls and rest covered 30 minutes.',
      },
      {
        heading: 'Saute Nut & Lamb Filling',
        detail:
          'Toast pine nuts and slivered almonds in 1 tbsp clarified butter, soften onions, brown lamb with salt and allspice, and cool slightly.',
      },
      {
        heading: 'Roll Paper-Thin Sheets',
        detail:
          'Roll each dough ball on a starch-dusted board with a slender rolling pin until translucent.',
      },
      {
        heading: 'Layer with Butter & Kaymak',
        detail:
          'Brush a copper baking tray, lay 6 sheets brushing each with clarified butter and kaymak, spread spiced lamb filling across the center, and top with 6 more buttered sheets.',
      },
      {
        heading: 'Score & Bake Flaky Gold',
        detail:
          'Brush top sheet, cut into diamonds or squares, and bake at 180°C (350°F) for 35 minutes until puffed and crisp amber.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Saray Boregi, flaky multi-layered golden-baked phyllo pastry cut into diamond squares, stuffed with spiced minced lamb, pine nuts, and slivered almonds, served in a hammered copper baking tray on a dark walnut table, soft natural window light, 8k.',
    visualStyle: 'palace-pastry',
    palette: ['#d97706', '#fde68a', '#26180a', '#100a04'],
  },
  {
    num: 27,
    id: 'imp-27-tavuklu-saray-boregi',
    category: 'Part IV: Imperial Palace Pastries',
    title: 'Tavuklu Saray Böreği (Broth-Infused Chicken Pastry)',
    subtitle: 'Crisp Nigella-Seeded Phyllo Pie Bathed in Spiced Chicken Stock',
    story:
      'A noble 18th-century Ramadan iftar centerpiece. Its defining palace secret arrives near the end of baking: ladling hot spiced chicken stock across the crisp pastry creates an irresistible contrast of crackling crust above and lush, broth-infused tenderness beneath.',
    prepTime: '35 mins',
    cookTime: '40 mins',
    servings: '6–8 servings',
    difficulty: 'Medium',
    ingredients: [
      '5 fresh hand-rolled yufka pastry sheets (or 10 thin phyllo sheets)',
      '2 poached bone-in chicken leg quarters, skin removed and finely shredded',
      '1 large onion, finely sliced',
      '100 g melted clarified butter',
      '1/2 cup blanched slivered almonds',
      '1.5 cups hot chicken poaching broth',
      '1 tsp salt, 1/2 tsp cracked black pepper, pinch of grated nutmeg',
      'Glaze: 1 egg yolk beaten, 1 tbsp nigella seeds',
    ],
    steps: [
      {
        heading: 'Caramelize Onions & Chicken',
        detail:
          'Saute sliced onions in 2 tbsp clarified butter until golden, toast slivered almonds 2 minutes, then fold in shredded chicken, salt, pepper, and nutmeg.',
      },
      {
        heading: 'Layer the Tray',
        detail:
          'Butter baking pan, drape first yufka over edges, brush with clarified butter, lay second ruffled sheet brushed with butter, and spread chicken filling.',
      },
      {
        heading: 'Seal & Score',
        detail:
          'Layer remaining buttered sheets on top, fold overhanging edges neatly inward, slice into squares, and brush with egg yolk and nigella seeds.',
      },
      {
        heading: 'Bake & Ladle Hot Broth',
        detail:
          'Bake at 185°C (365°F) for 25 minutes until golden. Pull tray briefly to ladle 1.5 cups hot chicken broth evenly across the pastry, then bake 15 minutes longer until absorbed.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Tavuklu Saray Boregi, golden-brown layered phyllo pie topped with black nigella seeds, sliced to reveal tender shredded chicken, caramelized onions, and toasted almonds soaked in rich broth, served on an Iznik ceramic platter on a dark oak table, soft side light, 8k.',
    visualStyle: 'palace-pastry',
    palette: ['#ca8a04', '#fef9c3', '#1e2430', '#0a0d12'],
  },
  {
    num: 28,
    id: 'imp-28-puf-boregi',
    category: 'Part IV: Imperial Palace Pastries',
    title: 'Puf Böreği (Puffed Palace Pastry)',
    subtitle: 'Has Mutfak Usulü — Blistered Balloon Crescents with Fresh Herb Cheese',
    story:
      'Listed among Melceü’t-Tabbâhîn’s most delicate pastries, served crisp and piping hot during afternoon court gatherings and princes’ study breaks. Dropped into shimmering clarified butter, each crescent puffs dramatically like a golden pillow.',
    prepTime: '30 mins',
    cookTime: '15 mins',
    servings: '4–6 servings (16 pastries)',
    difficulty: 'Easy',
    ingredients: [
      'Dough: 3 cups sifted flour, 1 egg, 2 tbsp yogurt, 1 tbsp melted clarified butter, 1 tsp grape vinegar, 1 tsp salt, 1/2 cup warm water',
      'Filling: 200 g fresh ricotta/lor cheese (or crumbled feta), 1/2 bunch finely chopped parsley, pinch of black pepper',
      'Frying: 2 cups clarified butter or neutral oil',
    ],
    steps: [
      {
        heading: 'Knead & Rest Dough',
        detail:
          'Knead flour, egg, yogurt, butter, vinegar, salt, and warm water into a medium-firm smooth dough; rest covered 20 minutes.',
      },
      {
        heading: 'Roll to 2 mm Thickness',
        detail:
          'Divide into two balls and roll evenly to 2 mm thinness on a lightly floured counter.',
      },
      {
        heading: 'Fill & Expel Air',
        detail:
          'Place teaspoon mounds of cheese-parsley filling along half the sheet, fold dough over, press firmly around filling to remove all trapped air, and cut crescents with a fluted pastry wheel.',
      },
      {
        heading: 'Baste-Fry Until Ballooned',
        detail:
          'Drop into hot oil while continuously spooning hot fat over the top face so every crescent blisters and puffs golden-crisp. Drain briefly and serve piping hot.',
      },
    ],
    imagePrompt:
      'Close-up food photography of Ottoman Puf Boregi, golden puffy half-moon fried pastries blistered and crisp on the outside, arranged in a stack on a handcrafted copper plate with fresh parsley sprigs on a dark walnut table, warm natural window lighting, 8k.',
    visualStyle: 'palace-pastry',
    palette: ['#eab308', '#fef08a', '#261a0c', '#0f0a05'],
  },

  // PART 5: PALACE DESSERTS & HALVAS (7 RECIPES)
  {
    num: 29,
    id: 'imp-29-saray-lokmasi',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Saray Lokması (Imperial Syrup Fritters)',
    subtitle: 'Glass-Crisp Rosewater-Syrup Pearls Dusted with Pistachio',
    story:
      'Prepared from the 15th century onward by the Palace Confectionery Guild (Helvahane Ocağı) for sacred nights, Friday processions, and victory celebrations. Frying in clarified butter before plunging hot into ice-cold syrup yields a shattering crisp shell over an airy center.',
    prepTime: '15 mins (+45 mins rise)',
    cookTime: '20 mins',
    servings: '6 servings',
    difficulty: 'Easy',
    ingredients: [
      'Syrup: 2.5 cups granulated sugar, 2 cups water, 4–5 drops lemon juice, 1 tbsp pure rosewater (optional)',
      'Batter: 2 cups sifted flour, 1 tsp instant yeast, 1.5 cups lukewarm water, pinch of salt, 1 tsp sugar',
      'Frying: 2 cups clarified butter or frying oil; crushed green pistachios to serve',
    ],
    steps: [
      {
        heading: 'Chill Syrup Completely',
        detail:
          'Boil sugar and water with lemon juice 12 minutes until slightly thickened; remove from heat, stir in rosewater, and chill thoroughly.',
      },
      {
        heading: 'Proof Elastic Batter',
        detail:
          'Beat flour, yeast, sugar, salt, and lukewarm water into a thick, stretchy batter; cover and rise 45–60 minutes until bubbly.',
      },
      {
        heading: 'Scoop & Fry Golden',
        detail:
          'Squeeze hazelnut-sized spheres of batter cleanly with an oiled spoon into hot oil, turning constantly until deeply crisp and golden.',
      },
      {
        heading: 'Plunge into Cold Syrup',
        detail:
          'Transfer sizzling fritters directly into ice-cold syrup for 1–2 minutes, drain onto a serving platter, and dust with vibrant green Antep pistachio.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Saray Lokmasi, glossy golden-fried bite-sized dough balls glistening with syrup and dusted with finely crushed green pistachios, served in an ornate Iznik ceramic bowl on a dark wooden table, soft window light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#d97706', '#15803d', '#1d140c', '#0b0804'],
  },
  {
    num: 30,
    id: 'imp-30-suzme-saray-asuresi',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Süzme Saray Aşuresi (Silky Strained Palace Ashure)',
    subtitle: 'Velvet Rosewater Grain Pudding Jeweled with Pomegranate & Pistachios',
    story:
      'Topkapi Palace’s most refined Muharram tradition. Whereas folk ashure showcases whole boiled grains and legumes, the royal harem version boiled them for hours and pressed everything through fine sieves to capture pure silky grain essence scented with rosewater.',
    prepTime: '30 mins',
    cookTime: '1 hr 15 mins',
    servings: '6 servings',
    difficulty: 'Medium',
    ingredients: [
      '1 cup whole pearl wheat / ashure wheat (soaked overnight)',
      '1/2 cup cooked chickpeas (outer skins removed)',
      '1/2 cup cooked cannellini beans (outer skins removed)',
      '1.5 cups granulated sugar',
      '2 tbsp wheat starch (dissolved in 1/4 cup cold water)',
      '2 tbsp pure rosewater and 7 cups water',
      'Garnish: pomegranate arils, slivered pistachios, toasted pine nuts, blanched almonds, currants, pinch of cinnamon',
    ],
    steps: [
      {
        heading: 'Simmer Grains to Porridge',
        detail:
          'Boil soaked wheat in 7 cups water 45 minutes until completely burst and creamy. Add skinned chickpeas and beans; simmer 15 minutes more.',
      },
      {
        heading: 'Press Through Fine Sieve',
        detail:
          'Remove from heat and press mixture firmly through a fine mesh sieve with a wooden spoon, leaving husks behind and saving only silky grain nectar.',
      },
      {
        heading: 'Thicken & Sweeten',
        detail:
          'Return strained nectar to gentle heat, stir in sugar, then stream dissolved wheat starch in while whisking for 5 minutes until glossy pudding consistency.',
      },
      {
        heading: 'Scent & Set',
        detail:
          'Stir in rosewater, pour into porcelain bowls, cool until lightly skinned, and crown symmetrically with pomegranate seeds, almonds, pistachios, and cinnamon.',
      },
    ],
    imagePrompt:
      'Top-down editorial food photography of Ottoman Suzme Saray Asuresi, silky smooth ivory-cream pudding garnished symmetrically with ruby pomegranate seeds, blanched almonds, green pistachios, currants, and a pinch of cinnamon, served in delicate Ottoman porcelain bowls on a dark walnut table, soft natural light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#fef9c3', '#be123c', '#201812', '#0b0806'],
  },
  {
    num: 31,
    id: 'imp-31-kavun-baklavasi',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Kavun Baklavası (Melon-Seed & Almond Baklava)',
    subtitle: 'Crisp Layered Baklava Filled with Fragrant Melon-Seed Cream',
    story:
      'One of Melceü’t-Tabbâhîn’s most astonishing zero-waste palace sweets. Nothing was wasted in the imperial pantry: sweet melon seeds were dried, pounded in mortars, and pressed into fragrant ivory "melon milk" (sübye) to enrich delicate almond-filled baklava.',
    prepTime: '45 mins',
    cookTime: '40 mins',
    servings: '8 servings',
    difficulty: 'Mastercraft',
    ingredients: [
      '24 ultra-thin phyllo / baklava pastry sheets',
      '200 g clarified butter (skimmed clear)',
      'Filling: 1 cup dried melon seeds (or 1.5 cups ground raw almonds), 1 cup drained sweet melon puree, 1.5 cups finely ground almonds, 2 tbsp sugar, 1/2 tsp cinnamon',
      'Syrup: 2.5 cups sugar, 2 cups water, 4–5 drops lemon juice',
    ],
    steps: [
      {
        heading: 'Simmer Warm Syrup',
        detail:
          'Boil sugar and water 15 minutes, add lemon juice, simmer 3 minutes, and let cool until warm.',
      },
      {
        heading: 'Extract Melon-Seed Sübye',
        detail:
          'Blend dried melon seeds with 1/4 cup water into paste, squeeze milky extract through cheesecloth, and fold into ground almonds, drained melon puree, sugar, and cinnamon.',
      },
      {
        heading: 'Layer 24 Buttered Sheets',
        detail:
          'Lay 12 phyllo sheets brushing each with clear clarified butter, spread fragrant melon-almond paste evenly, and cover with 12 more buttered sheets.',
      },
      {
        heading: 'Bake & Pour Syrup',
        detail:
          'Cut into neat diamonds, drizzle remaining butter, bake at 175°C (350°F) for 35–40 minutes until crisp gold, pour warm syrup over hot baklava, and rest 2 hours.',
      },
    ],
    imagePrompt:
      'Close-up food photography of Ottoman Kavun Baklavasi, crisp golden-baked layered baklava diamonds filled with creamy melon-seed and almond paste, glistening with light syrup, served on a vintage copper platter on a dark oak table, warm directional window light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#eab308', '#fef08a', '#26180a', '#100a04'],
  },
  {
    num: 32,
    id: 'imp-32-billuriye',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Billuriye (Crystalline Pistachio Kadayif)',
    subtitle: 'Pale-Ivory Crisp Shredded Pastry Packed with Emerald Pistachios',
    story:
      'Named after the Ottoman word "billur" (bright and translucent as crystal). Unlike deeply browned kadayif, Billuriye bakes slowly at low heat to stay pale ivory—allowing vibrant emerald Antep pistachios to glow right through delicate pastry strands.',
    prepTime: '25 mins',
    cookTime: '30 mins',
    servings: '6–8 servings',
    difficulty: 'Medium',
    ingredients: [
      '400 g fresh shredded kadayif pastry threads, fluffed loose',
      '150 g melted clarified butter',
      '1.5 cups coarsely crushed emerald Antep pistachios',
      'Syrup: 2.5 cups granulated sugar, 2 cups water, 4 drops lemon juice',
    ],
    steps: [
      {
        heading: 'Boil Light Syrup',
        detail:
          'Boil sugar and water with lemon juice 10 minutes over medium heat so syrup stays crystal-clear; cool to lukewarm.',
      },
      {
        heading: 'Coat Pastry Threads',
        detail:
          'Toss fluffed kadayif gently in melted clarified butter so every delicate strand glistens evenly.',
      },
      {
        heading: 'Compress Layers Tightly',
        detail:
          'Press half the kadayif firmly into a round copper tray using a flat heavy plate, spread a lush blanket of emerald pistachios, top with remaining kadayif, and press flat again.',
      },
      {
        heading: 'Low-Heat Ivory Bake',
        detail:
          'Bake at low 160°C (320°F) for 25–30 minutes so bottom blushes pale gold while top remains snowy ivory. Pour lukewarm syrup over hot pastry and garnish with crushed pistachio.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Billuriye, delicate pale-ivory shredded kadayif pastry generously layered with vibrant emerald-green pistachios, glistening with clear syrup, cut into squares on an ornate silver-plated copper tray over a dark walnut table, soft window light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#fef9c3', '#16a34a', '#152219', '#090f0b'],
  },
  {
    num: 33,
    id: 'imp-33-gaziler-helvasi',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Gaziler Helvası (Veterans’ Almond Halva)',
    subtitle: 'Slow-Caramelized Milk-Syrup Flour Halva Studded with Whole Almonds',
    story:
      'Heading Topkapi Palace’s Helvahane confectionery ledgers since the Ottoman Empire’s earliest centuries, cooked in honor of returning veterans. Slow-toasted flour, whole blanched almonds, and a half-milk syrup give it an unforgettable melt-in-the-mouth silkiness.',
    prepTime: '10 mins',
    cookTime: '30 mins',
    servings: '4–6 servings',
    difficulty: 'Easy',
    ingredients: [
      '2 cups sifted all-purpose flour',
      '150 g clarified or unsalted butter',
      '1/2 cup whole blanched almonds',
      'Milk Syrup: 1.5 cups sugar, 1 cup whole milk, 1 cup water',
    ],
    steps: [
      {
        heading: 'Warm Milk Syrup',
        detail:
          'Heat sugar, milk, and water in a saucepan just until sugar dissolves completely (do not boil).',
      },
      {
        heading: 'Toast Almonds & Flour Slowly',
        detail:
          'Melt butter in a heavy-bottomed copper pot, toss blanched almonds 2 minutes, stir in flour, and roast over the lowest flame for 20–25 minutes while pressing continuously with a wooden spoon until deep caramel-gold.',
      },
      {
        heading: 'Pour Milk Syrup',
        detail:
          'Carefully ladle warm milk syrup into hot toasted flour, stirring briskly until smooth and absorbed.',
      },
      {
        heading: 'Steam & Shape Quenelles',
        detail:
          'Turn off heat, steam covered with a clean cloth for 10 minutes, shape warm spoonfuls into smooth ovals, and dust lightly with cinnamon.',
      },
    ],
    imagePrompt:
      '45-degree food photography of Ottoman Gaziler Helvasi, warm golden-brown roasted flour halva studded with whole blanched almonds, molded into oval quenelles on an antique Iznik ceramic plate, lightly dusted with cinnamon on a dark wooden table, warm soft side light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#b45309', '#fde68a', '#26180a', '#100a04'],
  },
  {
    num: 34,
    id: 'imp-34-residiye-helvasi',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Reşidiye Helvası (Translucent Almond Starch Halva)',
    subtitle: 'Glossy Rosewater-Scented Starch Halva with Roasted Almonds',
    story:
      'Entering the imperial kitchen in the 19th century from the mansion of famous Grand Vizier Mustafa Resid Pasha, this luminous jelly-like starch halva charmed royal banquets with its bouncy amber sheen, rosewater perfume, and crisp whole almonds.',
    prepTime: '10 mins',
    cookTime: '25 mins',
    servings: '4–6 servings',
    difficulty: 'Medium',
    ingredients: [
      '1 cup wheat starch',
      '1.5 cups granulated sugar (or 1 cup sugar + 1/2 cup grape molasses)',
      '2.5 cups cold water',
      '3 tbsp clarified butter',
      '2 tbsp pure rosewater',
      '1/2 cup whole blanched almonds (or walnuts)',
    ],
    steps: [
      {
        heading: 'Whisk Cold Starch Slurry',
        detail:
          'Dissolve wheat starch and sugar in 2.5 cups cold water until completely lump-free.',
      },
      {
        heading: 'Toast Almonds in Clarified Butter',
        detail:
          'Melt 3 tbsp clarified butter in a heavy nonstick or copper pan, toss almonds 1 minute, and pour in the starch slurry.',
      },
      {
        heading: 'Stir Continuously Until Translucent',
        detail:
          'Cook over medium-low heat stirring constantly with a wooden spoon for 15–20 minutes as the pudding thickens, clears to gleaming amber, and pulls away cleanly from the pan walls.',
      },
      {
        heading: 'Perfume with Rosewater',
        detail:
          'Fold in rosewater and work 2 minutes longer until glossy and elastic. Spoon warm onto plates and serve immediately.',
      },
    ],
    imagePrompt:
      'Close-up food photography of Ottoman Residiye Helvasi, glossy translucent amber-gold starch halva studded with whole roasted almonds, glistening with clarified butter, served in a hammered copper dish on a dark walnut table, soft directional window light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#d97706', '#fef3c7', '#26180a', '#100a04'],
  },
  {
    num: 35,
    id: 'imp-35-levzine',
    category: 'Part V: Palace Desserts & Halvas',
    title: 'Levzine / Badem Helvası (White Almond Marzipan Halva)',
    subtitle: '500-Year-Old Ivory Almond & Rosewater Palace Confection',
    story:
      'Tracing its lineage from 13th-century Seljuk courts and prepared continuously at Topkapi Palace from Mehmed the Conqueror to the last Sultans. Named after "levz" (almond), it uses zero flour or starch—only finely ground blanched almonds, clear syrup, and rosewater for a snow-white imperial jewel.',
    prepTime: '20 mins',
    cookTime: '20 mins',
    servings: '6 servings',
    difficulty: 'Medium',
    ingredients: [
      '2 cups raw blanched almonds, finely milled into flour-like powder',
      '1.5 cups granulated sugar',
      '1 cup water and 4 drops fresh lemon juice',
      '1 tsp pure rosewater',
      '1 tsp clarified butter (plus extra for greasing)',
      'Garnish: whole blanched almonds & crushed green pistachio dust',
    ],
    steps: [
      {
        heading: 'Grind Snowy Almond Meal',
        detail:
          'Blanch, peel, and dry almonds completely before pulsing finely (stopping before oils release) into fluffy white meal.',
      },
      {
        heading: 'Boil Thread-Stage Syrup',
        detail:
          'Simmer sugar and water 10 minutes with lemon juice until lightly syrupy and clear.',
      },
      {
        heading: 'Fold Over Gentle Heat',
        detail:
          'Reduce heat to lowest flame, stir in almond meal steadily with a wooden spoon until thick smooth paste pulls cleanly away from pot sides without browning.',
      },
      {
        heading: 'Press & Cut Imperial Diamonds',
        detail:
          'Fold in 1 tsp clarified butter and rosewater. Press smooth onto a buttered marble slab or tray, cool, score into neat diamonds, and crown each piece with a whole blanched almond.',
      },
    ],
    imagePrompt:
      'Editorial food photography of Ottoman Badem Helvasi Levzine, snowy white almond marzipan halva cut into neat diamond squares, each topped with a single whole blanched almond and a touch of green pistachio dust, arranged on an ornate Iznik porcelain platter on a dark walnut table, soft natural window light, 8k.',
    visualStyle: 'imperial-dessert',
    palette: ['#f8fafc', '#15803d', '#1c1d24', '#0b0c10'],
  },
];

export const IMPERIAL_IMAGES: EbookImage[] = [
  ...RAW_IMPERIAL_RECIPES.map((rec) => ({
    id: `img-${rec.id}`,
    url: createCulinaryPlateSvg(
      rec.visualStyle,
      rec.palette[0],
      rec.palette[1],
      rec.palette[2],
      rec.palette[3]
    ),
    name: rec.title,
    caption: rec.subtitle,
    placement: 'full-page' as const,
    targetPages: 'current' as const,
    opacity: 1.0,
    scale: 100,
    posX: 50,
    posY: 50,
    chapterId: rec.id,
  })),
  {
    id: 'img-ottoman-watermark',
    url: IMPERIAL_RIGHT_PAGE_BG,
    name: "The Sultan's Dishes Parchment Frame",
    caption: 'Illuminated Ottoman parchment background for Table of Contents and recipe pages',
    placement: 'background',
    targetPages: 'all-right',
    opacity: 1.0,
    scale: 100,
    posX: 50,
    posY: 50,
  },
];

export const IMPERIAL_CHAPTERS: EbookChapter[] = RAW_IMPERIAL_RECIPES.map((rec) => {
  const stepsText = rec.steps
    .map((s, idx) => `${idx + 1}. **${s.heading}:** ${s.detail}`)
    .join('\n');
  const content = `## Detailed Preparation\n${stepsText}`;
  const wordCount =
    content.split(/\s+/).filter(Boolean).length +
    rec.ingredients.join(' ').split(/\s+/).filter(Boolean).length +
    rec.story.split(/\s+/).filter(Boolean).length;

  return {
    id: rec.id,
    title: rec.title,
    subtitle: rec.subtitle,
    wordCount,
    status: 'complete',
    assignedImageId: `img-${rec.id}`,
    recipeMeta: {
      category: rec.category,
      story: rec.story,
      prepTime: rec.prepTime,
      cookTime: rec.cookTime,
      servings: rec.servings,
      difficulty: rec.difficulty,
      ingredients: rec.ingredients,
      imagePrompt: rec.imagePrompt,
    },
    content,
  };
});

export const OTTOMAN_IMPERIAL_COOKBOOK: EbookProject = {
  id: 'ottoman-imperial-cookbook',
  title: "The Sultan's Dishes",
  subtitle: 'Centuries-Old Imperial Recipes Once Reserved Only for Ottoman Emperors',
  author: 'Ottoman Palace Culinary Archive',
  description:
    'Thirty-five authenticated Topkapi Palace recipes spanning five centuries of Ottoman imperial gastronomy—from honeyed Mutancana and royal banquet roasts to jeweled pilafs, hand-rolled pastries, and translucent palace halvas—formatted for Amazon Kindle KDP.',
  language: 'en',
  edition: 'Amazon KDP Illustrated Edition',
  presetType: 'recipe',
  cover: {
    theme: 'editorial',
    primaryColor: '#1a0f0a',
    secondaryColor: '#b45309',
    accentColor: '#eab308',
    textColor: '#ffffff',
    tagline: 'IMPERIAL PALACE COLLECTION',
    badgeText: '35 AUTHENTIC OTTOMAN RECIPES',
    pattern: 'geometric',
  },
  layout: {
    pageSize: 'KDP_7x10',
    margins: 'standard',
    bodyFont: 'Crimson Pro',
    headingFont: 'Cinzel',
    fontSize: 'md',
    lineHeight: 'relaxed',
    includeCover: true,
    includeTOC: true,
    includePageNumbers: true,
    headerText: "The Sultan's Dishes",
    chapterStartNewPage: true,
    pageLayoutMode: 'recipe-spread',
    recipeOverlayStyle: 'dark-gradient',
  },
  images: IMPERIAL_IMAGES,
  chapters: IMPERIAL_CHAPTERS,
  createdAt: Date.now() - 86400000,
  updatedAt: Date.now(),
};
