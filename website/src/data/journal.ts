export type PostCategory = "drop" | "lookbook" | "community" | "notes";

export interface Post {
  slug: string;
  title: string;
  category: PostCategory;
  excerpt: string;
  date: string;
  readMinutes: number;
  /** Product slugs to surface at the foot of the article. */
  featured: string[];
  /** Body paragraphs. A string starting with "## " renders as a subheading. */
  body: string[];
}

export const POST_CATEGORIES: { slug: PostCategory | "all"; label: string }[] = [
  { slug: "all", label: "Everything" },
  { slug: "drop", label: "Drops" },
  { slug: "lookbook", label: "Lookbook" },
  { slug: "community", label: "Community" },
  { slug: "notes", label: "Notes" },
];

export const POSTS: Post[] = [
  {
    slug: "what-mafia-stands-for",
    title: "WHAT MAFIA ACTUALLY STANDS FOR",
    category: "notes",
    excerpt:
      "Five letters, five words, one instruction: Making Ambitions Flourish In Action.",
    date: "2026-08-18",
    readMinutes: 3,
    featured: ["creed-crop-tee", "family-business-trucker"],
    body: [
      "People see the name and assume it is about the movies. It is not. MAFIA is an acronym, and it has been since the first tee left the table: Making Ambitions Flourish In Action.",
      "## Ambition is common. Action is not.",
      "Everybody has a plan they talk about. The gap between the people who make it and the people who talk about it is never the size of the idea \u2014 it is the number of days they were willing to put in before anybody clapped. That gap is the whole brand.",
      "So the pieces are built for the days in the gap. Heavyweight fabric because you are going to wear it constantly. Boxy cuts because you should not have to think about it.",
      "## Wearing the creed",
      "The Creed Crop puts all five words on the chest in blackletter. It runs in four colourways \u2014 white, pink and grey in black ink, and black in gold. It is the most literal piece we make and the one that sells out first.",
      "## The mark",
      "Four blades, one M. Each blade is a stroke you have to make yourself \u2014 nobody draws them for you. Together they hold a shape. Apart they are just sharp edges.",
      "Wear it as a reminder, not a costume.",
    ],
  },
  {
    slug: "dont-discuss-the-family-business",
    title: "DON'T DISCUSS THE FAMILY BUSINESS",
    category: "drop",
    excerpt:
      "The house rule, stacked across three lines on a structured trucker. Brown and black.",
    date: "2026-08-12",
    readMinutes: 2,
    featured: ["family-business-trucker", "crown-trucker"],
    body: [
      "Some things you keep in the room. The Family Business Trucker puts the house rule on the front panel in three stacked lines with the M beneath it.",
      "## The build",
      "Structured five-panel crown so it holds shape out of the box, breathable mesh back, pre-curved brim, adjustable snapback. The slogan is embroidered rather than printed \u2014 it costs more per unit and it survives being crushed in a bag.",
      "## Two ways to wear it",
      "Brown on white reads warm and worn-in. Black on white reads sharper. Same cap, different volume.",
      "## If you want it quieter",
      "The Crown Trucker is the same body with the wordmark and crown only \u2014 no slogan, no sentence, nothing to read. Some rooms call for that one.",
    ],
  },
  {
    slug: "member-since-2023",
    title: "MEMBERS ONLY",
    category: "drop",
    excerpt:
      "Wordmark, rose and script, set large across the chest. Black and white.",
    date: "2026-08-05",
    readMinutes: 2,
    featured: ["member-since-2023-tee", "crown-tee"],
    body: [
      "Members Only is the biggest the wordmark has ever run on a tee \u2014 full chest, rose beneath it, script underneath that.",
      "## Why water-based ink",
      "Plastisol sits on top of the fabric and cracks. Water-based ink sinks into the cotton, so the print moves with the tee instead of fighting it. It costs more, it prints slower, and it still looks right in year three. That is the only test that matters.",
      "## The weight",
      "240 GSM cotton jersey, boxy body, dropped shoulder, ribbed collar. Heavy enough to hang properly, light enough for Accra in August.",
      "## The other end of the range",
      "If the full chest is too much, the Crown Tee runs the same body with a small crown at the left chest and nothing else. One detail, done properly.",
    ],
  },
  {
    slug: "the-graffiti-capsule",
    title: "THE GRAFFITI CAPSULE",
    category: "lookbook",
    excerpt:
      "Hoodie, sweats and jersey \u2014 hand-drawn artwork, flames on the sleeves, three colourways.",
    date: "2026-07-24",
    readMinutes: 4,
    featured: ["graffiti-hoodie", "graffiti-sweatpants", "flame-jersey"],
    body: [
      "The graffiti capsule is the loudest thing in the line and the part people style hardest. Hoodie, matching sweats, and the mesh jersey that runs alongside them.",
      "## The set",
      "Hoodie and sweats are cut from the same 450 GSM brushed fleece and run in blue, white and pink. The hood is double-layered so it stands instead of collapsing. The mark runs across the chest, flames down both sleeves, and the sweats carry it down the leg.",
      "## Wear it split",
      "Everybody buys the set and then almost nobody wears it as one. Pink hoodie over black sweats, blue sweats under a white tee, jersey over the sweats. The pieces were drawn to match and they hold up better broken apart.",
      "## The jersey",
      "Sublimated mesh, flames across the shoulders and sleeves, graffiti mark at the chest, V-neck rib collar. Red or blue. It is the coolest piece in the range in the literal sense \u2014 it is the only thing here you can wear at midday without thinking about it.",
      "Full set on Instagram \u2014 @mafiawrldwideonline.",
    ],
  },
  {
    slug: "spoil-me-with-loyalty",
    title: "SPOIL ME WITH LOYALTY",
    category: "drop",
    excerpt:
      "The pink capsule \u2014 script trucker, raglan crops and the creed in four colourways.",
    date: "2026-07-15",
    readMinutes: 3,
    featured: ["loyalty-trucker", "raglan-crop", "creed-crop-tee"],
    body: [
      "Spoil Me With Loyalty, I Can Finance Myself. It is the longest thing we have ever put on a cap and we did not want to cut a word of it.",
      "## The trucker",
      "Script embroidery across three lines on a pink and white two-tone body. Structured crown, mesh back, snapback closure. It says the whole thing so you do not have to.",
      "## The crops",
      "The Raglan Crop runs contrast sleeves in blue or pink with the portrait printed front and centre. The Creed Crop runs the acronym in blackletter across four colourways \u2014 white, pink and grey in black ink, black in gold.",
      "## Sizing",
      "Crops run XS to XL and sit cropped and boxy rather than tight. If you want it longer, size up \u2014 the body grows before the crop does.",
    ],
  },
  {
    slug: "how-we-pick-fabric",
    title: "HOW WE PICK FABRIC",
    category: "notes",
    excerpt:
      "Why we quote GSM on everything, and what the number does and does not tell you.",
    date: "2026-07-02",
    readMinutes: 3,
    featured: ["graffiti-hoodie", "mask-tee"],
    body: [
      "Every product page here lists a GSM number. Grams per square metre \u2014 the weight of the fabric. We list it because it is the fastest honest signal of what you are buying.",
      "## What the number tells you",
      "A 140 GSM tee is a promotional tee. 180 is standard retail. 240 is what we cut, and you feel it the moment you pick it up \u2014 it hangs instead of clinging, and it does not go transparent in sunlight.",
      "On fleece: 280 GSM is a light hoodie, 350 is a good one, 450 is the Graffiti Hoodie. At 450 the hood stands up on its own.",
      "## What the number does not tell you",
      "GSM says nothing about the yarn or the knit. A heavy fabric made from short, cheap fibres will pill in a month. That is why we specify long-staple cotton and loopback knits \u2014 the weight is the headline, the yarn is the actual quality.",
      "Use GSM to filter, then look at what the fabric is made of. Anybody who will not tell you the second number is hiding it.",
    ],
  },
  {
    slug: "built-in-accra-worn-worldwide",
    title: "BUILT IN ACCRA, WORN WORLDWIDE",
    category: "community",
    excerpt:
      "On making the thing where you are instead of where the industry says you should be.",
    date: "2026-06-20",
    readMinutes: 3,
    featured: ["crown-work-shirt", "family-business-trucker"],
    body: [
      "The WRLDWIDE in the name is not aspiration. It is a description of where the pieces have ended up, which is a long way from where they get made.",
      "## Staying put",
      "The standard advice is to move production somewhere with cheaper minimums the moment you can. We did not. The embroidery on the truckers is done twenty minutes from where the designs get drawn, which means a sample takes a day instead of a month.",
      "That speed is worth more than the margin. When the first run of slogan embroidery sat too flat on the panel, we walked over and fixed it that afternoon.",
      "## The work shirt",
      "The Crown Work Shirt is the piece that came out of that proximity \u2014 washed twill, camp collar, corozo buttons, crown embroidered at the chest. Black or olive. It took four samples, which is only affordable when the factory is down the road.",
      "## The community",
      "Nearly eighteen thousand of you follow this. A good share have never been to Ghana and found the brand through somebody else's fit. That is the whole model \u2014 the pieces travel, the making stays.",
      "Tag your fits @mafiawrldwideonline. We repost from the tag, not from a shot list.",
    ],
  },
];

export function findPost(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}

export function postsIn(category: PostCategory | "all"): Post[] {
  const list = category === "all" ? POSTS : POSTS.filter((p) => p.category === category);
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

export function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
