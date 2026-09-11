-- ============================================================
-- Seed the catalogue from the packaged data.
--
-- Generated from src/data/products.ts, which until now was the only place
-- this catalogue existed. Idempotent on slug, so re-running refreshes the
-- seed rather than duplicating it.
--
-- Prices are minor units: 350.00 is stored as 35000.
-- ============================================================

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'family-business-trucker', 'FAMILY BUSINESS TRUCKER', 'MAFIA WORLDWIDE', 'Structured trucker carrying the house rule across the front panel — Don''t Discuss The Family Business.',
  35000, null,
  null, 'headwear',
  '{"ONE SIZE"}', 'DON''T DISCUSS THE FAMILY BUSINESS', 'cap',
  '{"structured 5-panel","front slogan embroidery","breathable mesh back","snapback closure","pre-curved brim"}', 'Structured five-panel crown, breathable mesh back, pre-curved brim. The house rule runs across the front in three stacked lines with the M mark beneath. Adjustable snapback.', '{"cap","trucker","headwear","family business","slogan"}',
  60, true, 0
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'family-business-trucker');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Brown', '#6b4a2f', '#f4ece2', '{"/products/family-trucker-brown.webp"}'
from public.products where slug = 'family-business-trucker';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'Black', '#111111', '#f5f5f5', '{"/products/family-trucker-black.webp"}'
from public.products where slug = 'family-business-trucker';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'crown-trucker', 'CROWN TRUCKER', 'MAFIA WORLDWIDE', 'The wordmark and crown, embroidered clean on a two-tone trucker.',
  35000, null,
  null, 'headwear',
  '{"ONE SIZE"}', 'MAFIA', 'cap',
  '{"structured 5-panel","embroidered wordmark and crown","mesh back","snapback closure","two-tone body"}', 'The quiet one. Wordmark and crown embroidered on the front panel, no slogan, no noise. Two-tone body with a mesh back and adjustable snapback.', '{"cap","trucker","headwear","crown","logo"}',
  42, true, 1
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'crown-trucker');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Brown', '#6b4a2f', '#f4ece2', '{"/products/crown-trucker-brown.webp"}'
from public.products where slug = 'crown-trucker';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'loyalty-trucker', 'LOYALTY TRUCKER', 'MAFIA WORLDWIDE', 'Spoil Me With Loyalty, I Can Finance Myself — scripted across a pink two-tone trucker.',
  35000, null,
  null, 'headwear',
  '{"ONE SIZE"}', 'SPOIL ME WITH LOYALTY, I CAN FINANCE MYSELF', 'cap',
  '{"structured 5-panel","script front embroidery","mesh back","snapback closure","two-tone body"}', 'Script embroidery across three lines on a pink and white two-tone body. Structured crown, mesh back, adjustable snapback. Says the whole thing before you have to.', '{"cap","trucker","headwear","loyalty","slogan","pink"}',
  38, true, 2
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'loyalty-trucker');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Pink', '#f2a0bd', '#ffffff', '{"/products/loyalty-trucker-pink.webp"}'
from public.products where slug = 'loyalty-trucker';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'mask-tee', 'MASK TEE', 'MAFIA WORLDWIDE', 'Boxy heavyweight tee carrying the mask motif at centre chest.',
  48000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MASK', 'tee',
  '{"240 GSM cotton","boxy oversized fit","centre chest graphic","ribbed collar","dropped shoulder"}', '240 GSM cotton jersey cut boxy with a dropped shoulder. The mask sits small and central — read across a room, not across a street.', '{"tee","t-shirt","mask","graphic","oversized"}',
  96, true, 3
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'mask-tee');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{"/products/mask-tee-black.webp"}'
from public.products where slug = 'mask-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White', '#f7f7f5', '#111111', '{"/products/mask-tee-white.webp"}'
from public.products where slug = 'mask-tee';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'crown-tee', 'CROWN TEE', 'MAFIA WORLDWIDE', 'The restrained one. Small crown wordmark at the left chest, nothing else.',
  45000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MAFIA', 'tee',
  '{"240 GSM cotton","left chest crown mark","boxy fit","ribbed collar","pre-shrunk"}', '240 GSM cotton, boxy body, ribbed collar. A small crown wordmark at the left chest in gold on black or gold on white. The whole piece is one detail done properly.', '{"tee","t-shirt","crown","logo","minimal"}',
  110, false, 4
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'crown-tee');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{}'
from public.products where slug = 'crown-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White', '#f7f7f5', '#111111', '{}'
from public.products where slug = 'crown-tee';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'member-since-2023-tee', 'MEMBER SINCE 2023 TEE', 'MAFIA WORLDWIDE', 'Small mark at the front chest, championship ring and the full creed across the back.',
  52000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MEMBER SINCE 2023', 'tee',
  '{"240 GSM cotton","small front chest mark","championship ring back print","boxy oversized fit","water-based ink"}', 'Quiet at the front, loud at the back. A small wordmark at the chest; the reverse carries the championship ring with Making Ambitions Flourish In Action arced above and MEMBER SINCE 2023 set beneath. Gold on black, black on white.', '{"tee","t-shirt","member","ring","2023","creed","graphic"}',
  84, true, 5
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'member-since-2023-tee');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{}'
from public.products where slug = 'member-since-2023-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White', '#f7f7f5', '#111111', '{}'
from public.products where slug = 'member-since-2023-tee';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'graffiti-graphic-tee', 'GRAFFITI GRAPHIC TEE', 'MAFIA WORLDWIDE', 'Hand-drawn graffiti wordmark over the ape, framed in laurels.',
  55000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MAFIA', 'tee',
  '{"240 GSM cotton","hand-drawn graffiti artwork","laurel frame detail","boxy oversized fit","multi-colour print"}', 'The biggest print we run. Graffiti wordmark over the ape, wrapped in laurels, with the creed set beneath. Yellow on black or blue on white, both on 240 GSM cotton.', '{"tee","t-shirt","graffiti","ape","graphic","statement"}',
  72, true, 6
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'graffiti-graphic-tee');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black / Yellow', '#111111', '#e8c34a', '{"/products/graffiti-tee-black.webp"}'
from public.products where slug = 'graffiti-graphic-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White / Blue', '#f7f7f5', '#2f7fd4', '{"/products/graffiti-tee-white.webp"}'
from public.products where slug = 'graffiti-graphic-tee';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'creed-crop-tee', 'CREED CROP TEE', 'MAFIA WORLDWIDE', 'The creed set in blackletter across a cropped body — Making Ambitions Flourish In Action.',
  38000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL"}', 'MAKING AMBITIONS FLOURISH IN ACTION', 'crop',
  '{"220 GSM cotton","cropped boxy body","blackletter creed print","four colourways","ribbed collar"}', 'The full creed in blackletter across the chest of a cropped, boxy body. White, pink and grey run black ink; the black runs gold.', '{"crop","tee","creed","acronym","blackletter"}',
  88, true, 7
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'creed-crop-tee');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'White', '#f7f7f5', '#111111', '{}'
from public.products where slug = 'creed-crop-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'Pink', '#f2a0bd', '#ffffff', '{}'
from public.products where slug = 'creed-crop-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 2, 'Grey', '#b8b8b8', '#111111', '{}'
from public.products where slug = 'creed-crop-tee';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 3, 'Black / Gold', '#111111', '#c9a227', '{}'
from public.products where slug = 'creed-crop-tee';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'prayer-tank', 'PRAYER TANK', 'MAFIA WORLDWIDE', 'Praying hands cut through with lightning, printed full front on a dropped-arm tank.',
  40000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'PRAYER', 'tank',
  '{"220 GSM cotton","dropped armhole","full front print","lightning and hands artwork","raw-edge finish"}', 'Dropped armhole, boxy body, full front print — praying hands cut through with lightning. Faith and voltage in the same graphic.', '{"tank","vest","prayer","hands","lightning","summer"}',
  64, false, 8
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'prayer-tank');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{}'
from public.products where slug = 'prayer-tank';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White', '#f7f7f5', '#111111', '{}'
from public.products where slug = 'prayer-tank';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'flame-jersey', 'FLAME JERSEY', 'MAFIA WORLDWIDE', 'Mesh football jersey with the graffiti mark on the chest and flames running the sleeves.',
  89000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MAFIA', 'jersey',
  '{"breathable mesh body","all-over flame sublimation","graffiti chest mark","V-neck rib collar","boxy fit"}', 'Sublimated mesh with flames running the sleeves and shoulders, graffiti mark across the chest. V-neck rib collar, boxy body, built to breathe.', '{"jersey","football","mesh","flames","graffiti"}',
  44, true, 9
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'flame-jersey');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Red', '#2a0d0d', '#ff5a3c', '{}'
from public.products where slug = 'flame-jersey';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'Blue', '#12224a', '#4aa8ff', '{}'
from public.products where slug = 'flame-jersey';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'graffiti-hoodie', 'GRAFFITI HOODIE', 'MAFIA WORLDWIDE', '450 GSM hood with the graffiti mark across the chest and flames down both sleeves.',
  120000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MAFIA', 'hoodie',
  '{"450 GSM brushed fleece","double-layered hood","graffiti chest print","flame sleeve panels","kangaroo pocket"}', '450 GSM brushed-back fleece with a double-layered hood that stands on its own. Graffiti mark across the chest, flames running both sleeves. Deep kangaroo pocket.', '{"hoodie","fleece","graffiti","flames","heavyweight"}',
  52, true, 10
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'graffiti-hoodie');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Blue', '#12224a', '#4aa8ff', '{"/products/hoodie-blue-front.webp","/products/hoodie-blue-back.webp"}'
from public.products where slug = 'graffiti-hoodie';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White', '#f7f7f5', '#111111', '{"/products/hoodie-white-front.webp","/products/hoodie-white-back.webp"}'
from public.products where slug = 'graffiti-hoodie';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 2, 'Pink', '#f2a0bd', '#ffffff', '{"/products/hoodie-pink-front.webp","/products/hoodie-pink-back.webp"}'
from public.products where slug = 'graffiti-hoodie';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'graffiti-sweatpants', 'GRAFFITI SWEATPANTS', 'MAFIA WORLDWIDE', 'Matching 450 GSM sweats with the mark down the leg. Built to run with the hoodie.',
  95000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'MAFIA', 'pants',
  '{"450 GSM brushed fleece","graffiti leg print","elasticated cuffed hem","drawcord waist","side seam pockets"}', 'The other half of the set. Same 450 GSM fleece as the hoodie, graffiti mark running down the leg, drawcord waist and cuffed hem. Buy them together or explain yourself.', '{"sweatpants","joggers","fleece","graffiti","set"}',
  50, false, 11
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'graffiti-sweatpants');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Blue', '#12224a', '#4aa8ff', '{"/products/sweatpants-blue.webp"}'
from public.products where slug = 'graffiti-sweatpants';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'White', '#f7f7f5', '#111111', '{"/products/sweatpants-white.webp"}'
from public.products where slug = 'graffiti-sweatpants';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 2, 'Pink', '#f2a0bd', '#ffffff', '{"/products/sweatpants-pink.webp"}'
from public.products where slug = 'graffiti-sweatpants';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'raglan-crop', 'RAGLAN CROP', 'MAFIA WORLDWIDE', 'Contrast raglan sleeves on a cropped body, with the portrait printed front and centre.',
  42000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL"}', 'PORTRAIT', 'crop',
  '{"220 GSM cotton","contrast raglan sleeves","cropped body","portrait front print","ribbed collar"}', 'Cropped body with contrast raglan sleeves in blue or pink, portrait print front and centre. 220 GSM cotton with a ribbed collar.', '{"crop","raglan","portrait","baseball","tee"}',
  58, true, 12
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'raglan-crop');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Blue', '#12224a', '#4aa8ff', '{}'
from public.products where slug = 'raglan-crop';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'Pink', '#f2a0bd', '#ffffff', '{}'
from public.products where slug = 'raglan-crop';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'crown-work-shirt', 'CROWN WORK SHIRT', 'MAFIA WORLDWIDE', 'Boxy short-sleeve work shirt with the crown embroidered at the chest.',
  78000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'CROWN', 'shirt',
  '{"washed cotton twill","embroidered crown","boxy short-sleeve cut","camp collar","corozo buttons"}', 'Washed cotton twill, boxy short-sleeve body, camp collar and corozo buttons. The crown sits embroidered at the chest in gold. Black or olive.', '{"shirt","work shirt","workwear","crown","camp collar"}',
  36, false, 13
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'crown-work-shirt');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{}'
from public.products where slug = 'crown-work-shirt';
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 1, 'Olive', '#5f6234', '#d9b96a', '{"/products/members-work-shirt-olive.webp"}'
from public.products where slug = 'crown-work-shirt';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'sports-jersey-34', 'SPORTS JERSEY 34', 'MAFIA WORLDWIDE', 'Black football jersey with red trim, lightning shoulders and the 34 front and back.',
  89000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', '34', 'jersey',
  '{"breathable mesh body","ribbed contrast collar","lightning shoulder panels","globe mark at chest","number 34 front and back"}', 'Black body with red and white ribbed collar and red sleeve trim. Lightning panels across both shoulders. Front carries the globe mark above the 34 with the wordmark beneath; the back reverses it.', '{"jersey","football","mesh","34","sports","globe"}',
  40, true, 14
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'sports-jersey-34');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{}'
from public.products where slug = 'sports-jersey-34';

insert into public.products
  (slug, name, brand, description, price_minor, compare_at_minor, img, category,
   sizes, graphic_text, silhouette, highlights, details, tags, stock, is_new, position)
values (
  'cross-tee', 'CROSS TEE', 'MAFIA WORLDWIDE', 'Distressed wordmark over a bleeding red cross. The heaviest graphic in the line.',
  56000, null,
  null, 'apparel',
  '{"XS","S","M","L","XL","XXL"}', 'CROSS', 'tee',
  '{"240 GSM cotton","distressed wordmark","oversized red cross print","boxy heavy fit","worldwide text detail"}', 'A deep red cross printed large and rough, the wordmark distressed across the top of it, worldwide text stacked through the centre. Printed on 240 GSM black cotton with a boxy heavy fit.', '{"tee","t-shirt","cross","distressed","graphic","worldwide"}',
  48, true, 15
)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  price_minor = excluded.price_minor, compare_at_minor = excluded.compare_at_minor,
  category = excluded.category, sizes = excluded.sizes,
  graphic_text = excluded.graphic_text, silhouette = excluded.silhouette,
  highlights = excluded.highlights, details = excluded.details,
  tags = excluded.tags, stock = excluded.stock, is_new = excluded.is_new;

delete from public.product_colourways where product_id = (select id from public.products where slug = 'cross-tee');
insert into public.product_colourways (product_id, position, name, hex, ink, images)
select id, 0, 'Black', '#111111', '#f5f5f5', '{}'
from public.products where slug = 'cross-tee';

insert into public.site_settings (id) values (true) on conflict (id) do nothing;