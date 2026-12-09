-- Carga de datos (no migración): PVP, fotos y publicación de los perfumes con
-- existencias que estaban en borrador. A petición del titular (09/12/2026):
-- un precio con el margen que indicó, «precios redondos y basándote en su PVP en
-- España en pequeños comercios», y «publicar los perfumes que sí tenemos».
-- Decisión §203.
--
-- - Solo los que tienen marca y mililitros conocidos (decidido con el titular):
--   78 perfumes, 79 formatos. Quedan en borrador los de «Marca por identificar»,
--   los de «Formato por confirmar», los packs y Al Haramain Amber Oud (el
--   documento no dice qué edición es).
-- - PVP con IVA en euros enteros. Criterio: margen objetivo fijado por el
--   titular sobre el coste vigente (dato interno, no se publica aquí) y nunca por
--   encima del PVP de mercado en España; la referencia de cada uno queda en
--   product_sources. Solo se escribe donde el PVP sigue vacío.
-- - Fotos: oficiales de la marca o del distribuidor oficial en España (Attacks y
--   Conquer: la foto del fabricante que publica Arabic Parfums), guardadas
--   en public/media/brand-official/2026-12-09/ (comprobadas a ojo una a una),
--   origen brand_official y provisionales, con la página de origen en source.
-- - La publicación va en el paso 3: aplicarlo solo cuando las fotos ya estén
--   desplegadas en producción. Idempotente.

begin;

create temp table _pvp (slug text, ml int, cents int, market_cents int, url text) on commit drop;
insert into _pvp values
  ('afnan-9am', 100, 4000, 3990, 'https://orientfragance.com/products/afnan-9am-100ml-eau-de-parfum-perfume'),
  ('afnan-9am-pour-femme-rosa', 100, 4300, 4290, 'https://orientfragance.com/products/9am-pour-femme-100ml-eau-de-parfum-afnan-perfumes'),
  ('afnan-9pm', 100, 3600, 3590, 'https://orientfragance.com/products/9-pm-100ml-eau-de-parfum-afnan-perfumes'),
  ('afnan-9pm-elixir', 100, 4000, 3995, 'https://www.druni.es/9-pm-elixir-afnan-eau-parfum-unisex'),
  ('afnan-kiaana-angel', 100, 3600, 3990, 'https://orientfragance.com/products/kiaana-angel-w-100ml-eau-de-parfum-afnan'),
  ('al-absar-oud-al-samaawat', 100, 3000, 2990, 'https://orientfragance.com/products/al-absar-oud-al-samaawat-100ml-eau-de-parfum-perfume-unisex'),
  ('al-absar-samaa-perfume', 100, 3200, 3250, 'https://orientfragance.com/products/al-absar-samaa-100ml-eau-de-parfum-perfume-femenino'),
  ('al-absar-shahoor-elixir', 100, 2900, 2950, 'https://orientfragance.com/products/al-absar-shahoor-elixir-100ml-eau-de-parfum-perfume'),
  ('al-haramain-loulou-love', 100, 5800, 9500, 'https://orientfragance.com/products/al-haramain-lou-lou-love-100ml-eau-de-parfum-perfume-unisex'),
  ('al-haramain-loulou-rose', 100, 5800, 9500, 'https://orientfragance.com/products/al-haramain-lou-lou-rose-100ml-eau-de-parfum-perfume-femenino'),
  ('arabiyat-prestige-asha-a-blanc', 110, 4200, 4590, 'https://www.orientfragance.com/products/arabiyat-prestige-ash-aa-blanc-110ml-eau-de-perfum-perfume-unisex'),
  ('arabiyat-prestige-asha-a-mauve', 110, 4200, 4590, 'https://www.orientfragance.com/products/arabiyat-prestige-ash-aa-mauve-110ml-eau-de-parfum-perfume-femenino'),
  ('arabiyat-prestige-fahad-regal', 100, 5400, 5390, 'https://orientfragance.com/products/arabiyat-prestige-fahad-regal-original-distribuidor-oficial'),
  ('arabiyat-prestige-forbidden', 100, 5300, 5290, 'https://orientfragance.com/products/arabiyat-prestige-forbidden-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-gelato-black-current-lolly', 100, 5000, 4990, 'https://orientfragance.com/products/arabiyat-prestige-gelato-black-currant-lolly-100ml-eau-de-parfum-perfume-femenino'),
  ('arabiyat-prestige-la-di-da-for-her', 100, 5600, 5990, 'https://orientfragance.com/products/arabiyat-prestige-la-di-da-for-her-100ml-eau-de-parfum-perfume-femenino'),
  ('arabiyat-prestige-mouda-high-end', 100, 5000, 4990, 'https://orientfragance.com/products/arabiyat-prestige-mouda-high-end-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-ramad-earthy-extrait', 100, 5000, 4990, 'https://orientfragance.com/products/arabiyat-prestige-ramad-earthy-100ml-extrait-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-ramad-oriental', 100, 4000, 3990, 'https://orientfragance.com/products/arabiyat-prestige-ramad-oriental-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-swar-d-amour', 100, 5000, 4990, 'https://orientfragance.com/products/arabiyat-prestige-swar-damour-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-swar-seduire', 100, 5400, 5400, 'https://orientfragance.com/products/arabiyat-prestige-swar-seduire-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-swar-serpentine', 100, 5000, 4990, 'https://orientfragance.com/products/arabiyat-prestige-swar-serpentine-100ml-eau-de-parfum-perfumes-unisex'),
  ('arabiyat-prestige-uhud', 100, 5000, 4990, 'https://orientfragance.com/products/arabiyat-prestige-uhud-original-distribuidor-oficial'),
  ('kayaan-brun', 100, 3600, 3990, 'https://orientfragance.com/products/armaf-kayaan-brun-100ml-eau-de-parfum-perfume-unisex'),
  ('kayaan-intense', 100, 3600, 3990, 'https://orientfragance.com/products/armaf-kayaan-intense-100ml-eau-de-parfum-perfume-masculino'),
  ('attacks', 150, 7300, 7299, 'https://arabicparfums.com/products/attacks-assaf'),
  ('bujairami-hectic', 100, 6000, 5990, 'https://orientfragance.com/products/bujairami-hectic-100ml-extrait-de-parfum-perfume-unisex'),
  ('bujairami-mad-love', 100, 6000, 5990, 'https://orientfragance.com/products/bujairami-mad-love-100ml-extrait-de-parfum-perfume-unisex'),
  ('arsh-extrait', 100, 5200, 5250, 'https://orientfragance.com/products/french-avenue-arsh-extrait-100ml-extrait-de-parfum-perfume-unisex'),
  ('liquid-brun', 100, 4000, 3999, 'https://orientfragance.com/products/liquid-brun-100ml-eau-de-parfum-fragance-world'),
  ('liquid-brun', 150, 5000, 4990, 'https://orientfragance.com/products/french-avenue-liquid-brun-limited-edition-150ml-extrait-de-parfum-perfume-unisex'),
  ('tubbees-candy-pop', 50, 900, 899, 'https://orientfragance.com/products/al-wataniah-tubbees-candy-pop-50ml-eau-de-parfum-perfume-unisex'),
  ('tubbees-cotton-candy', 50, 900, 899, 'https://orientfragance.com/products/al-wataniah-tubbees-cotton-candy-50ml-eau-de-parfum-perfume-unisex'),
  ('tubbees-dream-treats', 50, 900, 899, 'https://orientfragance.com/products/al-wataniah-tubbees-dreams-treats-50ml-eau-de-parfum-perfume-unisex'),
  ('tubbees-pink-sugar', 50, 900, 899, 'https://orientfragance.com/products/al-wataniah-tubbees-pink-sugar-50ml-eau-de-parfum-perfume-unisex-1'),
  ('gulf-orchid-baklava-bite', 100, 3200, 3250, 'https://orientfragance.com/products/gulf-orchid-baklava-bite-100ml-eau-de-parfum-perfume-femenino'),
  ('gulf-orchid-vanilla-latte', 100, 3700, 3750, 'https://orientfragance.com/products/gulf-orchid-vanilla-latte-100ml-eau-de-parfum-perfume-femenino'),
  ('ladour-bakhour', 200, 7700, 9900, 'https://www.orientfragance.com/products/laverne-lador-bakhur-classic-200ml-eau-de-parfum-perfume-masculino'),
  ('secret-garden', 100, 5600, 6500, 'https://orientfragance.com/products/laverne-secret-garden-100ml-eau-de-parfum-perfume-femenino'),
  ('white-garden', 100, 5600, 6500, 'https://orientfragance.com/products/laverne-white-garden-100ml-eau-de-parfum-perfume-femenino'),
  ('mykonos-conquer', 100, 7000, 6999, 'https://arabicparfums.com/products/conquer-mykonos'),
  ('mykonos-inception', 50, 5600, 6999, 'https://orientfragance.com/products/mykonos-inception-extrait-de-parfum-perfume-unisex'),
  ('december-rose', 85, 2700, 2690, 'https://orientfragance.com/products/december-rose-85ml-eau-de-parfum-paris-corner'),
  ('mehwish', 100, 3400, 3450, 'https://orientfragance.com/products/paris-corner-mehwish-80ml-eau-de-parfum-perfume-unisex'),
  ('ministry-of-gourmand-creamy-biscuit', 100, 3500, 3500, 'https://orientfragance.com/products/paris-corner-creamy-biscuit-100ml-eau-de-parfum-perfume-unisex'),
  ('ophidian-sweet-surrender', 100, 3600, 3590, 'https://orientfragance.com/products/ophidian-sweet-surrender-100ml-paris-corner'),
  ('voux-elegante', 100, 3400, 3390, 'https://orientfragance.com/products/voux-elegante-100ml-eau-de-parfum-emir-by-paris-corner'),
  ('rayhaan-aloha', 100, 3600, 3599, 'https://orientfragance.com/products/rayhaan-aloha-eau-de-parfum-100ml-perfume-unisex'),
  ('rayhaan-aquatica', 100, 4000, 3990, 'https://orientfragance.com/products/rayhaan-aquatica-100ml-eau-de-parfum-perfume-unisex'),
  ('rayhaan-cedrus-blanc', 100, 4000, 3990, 'https://orientfragance.com/products/rayhaan-cedrus-blanc-100ml-eau-de-parfum-perfume-unisex'),
  ('rayhaan-crimson', 100, 4000, 3990, 'https://orientfragance.com/products/rayhaan-crimson-100ml-eau-de-parfum-perfume-unisex'),
  ('rayhaan-elixir', 100, 4000, 3990, 'https://orientfragance.com/products/rayhaan-elixir-100ml-eau-de-parfum'),
  ('rayhaan-italia', 100, 4000, 3999, 'https://arabicparfums.com/products/italia-rayhaan'),
  ('rayhaan-nava-sol', 100, 4000, 3990, 'https://orientfragance.com/products/rayhaan-nava-sol-100ml-eau-de-parfum-perfume-unisex'),
  ('rayhaan-obsidian', 100, 3900, 3999, 'https://arabicparfums.com/products/obsidian-rayhaan'),
  ('rayhaan-pharaoh', 100, 3600, 3590, 'https://orientfragance.com/products/rayhaan-pharaoh-eau-de-parfum-100ml-perfume-unisex'),
  ('rayhaan-terra', 100, 4000, 3999, 'https://arabicparfums.com/products/terra-rayhaan'),
  ('rayhaan-tonquin-giza', 100, 3300, 3990, 'https://orientfragance.com/products/rayhaan-tonquin-giza-100ml-eau-de-parfum-perfume-unisex'),
  ('rayhaan-tropical-vibe', 100, 4000, 3990, 'https://orientfragance.com/products/rayhaan-tropical-vibe-100ml-eau-de-parfum-perfume-unisex'),
  ('sapil-elixir-fusion', 100, 2400, 3250, 'https://orientfragance.com/products/sapil-elixir-fusion-100ml-eau-de-parfum-perfume-unisex'),
  ('sapil-ombre-smoky-quartz', 100, 2400, 3500, 'https://orientfragance.com/products/sapil-ombre-smoky-quartz-100ml-eau-de-parfum-perfume-unisex'),
  ('casablanca', 100, 5000, 4990, 'https://orientfragance.com/products/casablanca-100ml-eau-de-parfum-swiss-arabian-larga-duracion'),
  ('swiss-arabian-hawa', 50, 6000, 5990, 'https://orientfragance.com/products/hawa-50ml-eau-de-parfum-swiss-arabian'),
  ('intense-pride', 100, 4800, 4990, 'https://orientfragance.com/products/intense-pride-100ml-eau-de-parfum-swiss-arabian'),
  ('jasmine-and-honey', 100, 3500, 3999, 'https://arabicparfums.com/products/jasmine-and-honey-swiss-arabian-100ml'),
  ('oud-07', 50, 6800, 6800, 'https://orientfragance.com/products/oud-07-50ml-eau-de-parfum-swiss-arabian'),
  ('primal-code', 100, 5000, 4990, 'https://orientfragance.com/products/primal-code-100ml-eau-de-parfum-swiss-arabian'),
  ('pure-instinct', 100, 5000, 4990, 'https://orientfragance.com/products/pure-instinct-100ml-eau-de-parfum-swiss-arabian'),
  ('rose-and-patchouli', 100, 3500, 3990, 'https://orientfragance.com/products/swiss-arabian-rose-and-patchouli-100ml-eau-de-parfum-perfume-femenino'),
  ('shaghaf-amber-infusion', 75, 5600, 5590, 'https://orientfragance.com/products/shaghaf-amber-infusion-extrait-de-parfum-75ml'),
  ('shaghaf-nectar-blush', 75, 5600, 5590, 'https://orientfragance.com/products/swiss-arabian-shaghaf-nectar-blush-75ml-eau-de-parfum-perfume-unisex'),
  ('shaghaf-oud', 75, 4400, 4400, 'https://orientfragance.com/products/swiss-arabian-shaghaf-oud-100ml-eau-de-parfum-perfume-unisex'),
  ('shaghaf-oud-ahmar', 75, 5800, 5990, 'https://orientfragance.com/products/shaghaf-oud-ahmar'),
  ('shaghaf-oud-azraq', 75, 5600, 5590, 'https://orientfragance.com/products/shaghaf-oud-azraq-75ml-eau-de-parfum-swiss-arabian'),
  ('shaghaf-oud-tonka', 75, 5600, 5590, 'https://orientfragance.com/products/shaghaf-oud-tonka-75ml-eau-de-parfum-swiss-arabian'),
  ('shaghaf-vanilla-toffee', 75, 5400, 5590, 'https://orientfragance.com/products/shaghaf-oud-vanilla-toffee-75ml-eau-de-parfum-swiss-arabian'),
  ('shumoukh-al-ghutra', 100, 7000, 7990, 'https://orientfragance.com/products/swiss-arabian-shumoukh-al-ghutra-100ml-eau-de-parfum-perfume-masculino'),
  ('vanilla-01', 50, 6800, 6800, 'https://orientfragance.com/products/vanilla-01-swiss-arabian-distribuidores-oficiales-espana'),
  ('swiss-arabian-walaa', 50, 6000, 5990, 'https://orientfragance.com/products/swiss-arabian-walaa-50ml-eau-de-parfum-perfume-unisex');

create temp table _fotos (slug text, n int, source text) on commit drop;
insert into _fotos values
  ('afnan-9am', 2, 'https://afnan.com/products/9-am'),
  ('afnan-9am-pour-femme-rosa', 2, 'https://afnan.com/products/9-am-pour-femme'),
  ('afnan-9pm', 2, 'https://afnan.com/products/9-pm'),
  ('afnan-9pm-elixir', 2, 'https://afnan.com/products/9-pm-elixir'),
  ('afnan-kiaana-angel', 2, 'https://afnan.com/products/kiaana-angel'),
  ('al-absar-oud-al-samaawat', 1, 'https://orientfragance.com/products/al-absar-oud-al-samaawat-100ml-eau-de-parfum-perfume-unisex'),
  ('al-absar-samaa-perfume', 2, 'https://orientfragance.com/products/al-absar-samaa-100ml-eau-de-parfum-perfume-femenino'),
  ('al-absar-shahoor-elixir', 1, 'https://orientfragance.com/products/al-absar-shahoor-elixir-100ml-eau-de-parfum-perfume'),
  ('al-haramain-loulou-love', 2, 'https://orientfragance.com/products/al-haramain-lou-lou-love-100ml-eau-de-parfum-perfume-unisex'),
  ('al-haramain-loulou-rose', 2, 'https://orientfragance.com/products/al-haramain-lou-lou-rose-100ml-eau-de-parfum-perfume-femenino'),
  ('arabiyat-prestige-asha-a-blanc', 2, 'https://arabiyatprestige.com/products/ashaa-blanc-edp-110ml'),
  ('arabiyat-prestige-asha-a-mauve', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-ashaa-mauve-edp-110ml-unisex'),
  ('arabiyat-prestige-fahad-regal', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-fahad-regal-edp-100ml-unisex'),
  ('arabiyat-prestige-forbidden', 2, 'https://orientfragance.com/products/arabiyat-prestige-forbidden-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-gelato-black-current-lolly', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-gelato-black-current-lolly-edp-100ml-unisex'),
  ('arabiyat-prestige-la-di-da-for-her', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-la-di-da-for-her-edp-100ml-women'),
  ('arabiyat-prestige-mouda-high-end', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-mouda-high-end-edp-100ml-unisex-oriental-woody-amber-perfume'),
  ('arabiyat-prestige-ramad-earthy-extrait', 2, 'https://arabiyatprestige.com/products/ramad-earthy-extrait-de-parfum-100ml'),
  ('arabiyat-prestige-ramad-oriental', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-ramad-oriental-edp-100ml-unisex'),
  ('arabiyat-prestige-swar-d-amour', 2, 'https://orientfragance.com/products/arabiyat-prestige-swar-damour-100ml-eau-de-parfum-perfume-unisex'),
  ('arabiyat-prestige-swar-seduire', 1, 'https://arabiyatprestige.com/products/arabiyat-prestige-swar-seduire-edp-100ml-unisex'),
  ('arabiyat-prestige-swar-serpentine', 2, 'https://arabiyatprestige.com/products/swar-serpentine-eau-de-parfum-100-ml'),
  ('arabiyat-prestige-uhud', 2, 'https://arabiyatprestige.com/products/arabiyat-prestige-uhud-edp-100ml-unisex'),
  ('kayaan-brun', 1, 'https://orientfragance.com/products/armaf-kayaan-brun-100ml-eau-de-parfum-perfume-unisex'),
  ('kayaan-intense', 1, 'https://orientfragance.com/products/armaf-kayaan-intense-100ml-eau-de-parfum-perfume-masculino'),
  ('attacks', 2, 'https://arabicparfums.com/products/attacks-assaf'),
  ('bujairami-hectic', 2, 'https://orientfragance.com/products/bujairami-hectic-100ml-extrait-de-parfum-perfume-unisex'),
  ('bujairami-mad-love', 2, 'https://orientfragance.com/products/bujairami-mad-love-100ml-extrait-de-parfum-perfume-unisex'),
  ('arsh-extrait', 2, 'https://frenchavenue.com/products/arsh-extrait'),
  ('tubbees-candy-pop', 2, 'https://orientfragance.com/products/al-wataniah-tubbees-candy-pop-50ml-eau-de-parfum-perfume-unisex'),
  ('tubbees-cotton-candy', 2, 'https://orientfragance.com/products/al-wataniah-tubbees-cotton-candy-50ml-eau-de-parfum-perfume-unisex'),
  ('tubbees-dream-treats', 2, 'https://orientfragance.com/products/al-wataniah-tubbees-dreams-treats-50ml-eau-de-parfum-perfume-unisex'),
  ('tubbees-pink-sugar', 2, 'https://orientfragance.com/products/al-wataniah-tubbees-pink-sugar-50ml-eau-de-parfum-perfume-unisex-1'),
  ('gulf-orchid-baklava-bite', 1, 'https://orientfragance.com/products/gulf-orchid-baklava-bite-100ml-eau-de-parfum-perfume-femenino'),
  ('gulf-orchid-vanilla-latte', 1, 'https://orientfragance.com/products/gulf-orchid-vanilla-latte-100ml-eau-de-parfum-perfume-femenino'),
  ('ladour-bakhour', 2, 'https://www.orientfragance.com/products/laverne-lador-bakhur-classic-200ml-eau-de-parfum-perfume-masculino'),
  ('secret-garden', 1, 'https://laverne.co/products/secret-garden'),
  ('white-garden', 1, 'https://laverne.co/products/white-garden'),
  ('mykonos-conquer', 2, 'https://arabicparfums.com/products/conquer-mykonos'),
  ('mykonos-inception', 2, 'https://orientfragance.com/products/mykonos-inception-extrait-de-parfum-perfume-unisex'),
  ('december-rose', 1, 'https://orientfragance.com/products/december-rose-85ml-eau-de-parfum-paris-corner'),
  ('mehwish', 2, 'https://orientfragance.com/products/paris-corner-mehwish-80ml-eau-de-parfum-perfume-unisex'),
  ('ministry-of-gourmand-creamy-biscuit', 2, 'https://orientfragance.com/products/paris-corner-creamy-biscuit-100ml-eau-de-parfum-perfume-unisex'),
  ('ophidian-sweet-surrender', 1, 'https://orientfragance.com/products/ophidian-sweet-surrender-100ml-paris-corner'),
  ('voux-elegante', 1, 'https://orientfragance.com/products/voux-elegante-100ml-eau-de-parfum-emir-by-paris-corner'),
  ('rayhaan-aloha', 2, 'https://orientfragance.com/products/rayhaan-aloha-eau-de-parfum-100ml-perfume-unisex'),
  ('rayhaan-aquatica', 2, 'https://rayhaanperfumes.com/products/rayhaan-aquatica'),
  ('rayhaan-cedrus-blanc', 2, 'https://rayhaanperfumes.com/products/cedrus-blanc'),
  ('rayhaan-crimson', 2, 'https://rayhaanperfumes.com/products/crimson'),
  ('rayhaan-elixir', 2, 'https://rayhaanperfumes.com/products/elixir'),
  ('rayhaan-italia', 2, 'https://rayhaanperfumes.com/products/rayhaan-italia'),
  ('rayhaan-nava-sol', 2, 'https://rayhaanperfumes.com/products/nava-sol'),
  ('rayhaan-obsidian', 2, 'https://rayhaanperfumes.com/products/rayhaan-obsidian'),
  ('rayhaan-pharaoh', 2, 'https://rayhaanperfumes.com/products/wolf-copy'),
  ('rayhaan-terra', 2, 'https://rayhaanperfumes.com/products/rayhaan-terra'),
  ('rayhaan-tonquin-giza', 2, 'https://rayhaanperfumes.com/products/tonquin-giza'),
  ('rayhaan-tropical-vibe', 2, 'https://rayhaanperfumes.com/products/tropical-vibe'),
  ('sapil-elixir-fusion', 2, 'https://orientfragance.com/products/sapil-elixir-fusion-100ml-eau-de-parfum-perfume-unisex'),
  ('sapil-ombre-smoky-quartz', 2, 'https://orientfragance.com/products/sapil-ombre-smoky-quartz-100ml-eau-de-parfum-perfume-unisex'),
  ('swiss-arabian-hawa', 2, 'https://orientfragance.com/products/hawa-50ml-eau-de-parfum-swiss-arabian'),
  ('intense-pride', 2, 'https://swissarabian.com/products/intense-pride'),
  ('jasmine-and-honey', 2, 'https://swissarabian.com/products/jasmine-and-honey'),
  ('oud-07', 2, 'https://swissarabian.com/products/oud-07'),
  ('primal-code', 2, 'https://swissarabian.com/products/primal-code'),
  ('pure-instinct', 2, 'https://swissarabian.com/products/pure-instinct'),
  ('rose-and-patchouli', 2, 'https://swissarabian.com/products/rose-and-patchouli'),
  ('shaghaf-amber-infusion', 2, 'https://swissarabian.com/products/shaghaf-amber-infusion'),
  ('shaghaf-nectar-blush', 2, 'https://swissarabian.com/products/shaghaf-nectar-blush'),
  ('shumoukh-al-ghutra', 2, 'https://swissarabian.com/products/shumoukh-al-ghutra'),
  ('vanilla-01', 2, 'https://swissarabian.com/products/vanilla-01'),
  ('swiss-arabian-walaa', 2, 'https://orientfragance.com/products/swiss-arabian-walaa-50ml-eau-de-parfum-perfume-unisex');

-- 1. PVP (con IVA, céntimos), solo donde sigue vacío
update public.product_variants v set retail_price_cents = t.cents
from _pvp t join public.products p on p.slug = t.slug
where v.product_id = p.id and v.size_ml = t.ml and v.active
  and v.retail_price_cents is null and p.status = 'draft';

-- Procedencia del PVP
update public.product_sources ps set source_ref = ps.source_ref || ' · ' || n.note
from (
  select t.slug, string_agg(format('PVP %s € (%s ml), 09/12/2026 a petición del titular; referencia de mercado %s € en %s',
    t.cents / 100, t.ml, replace(to_char(t.market_cents / 100.0, 'FM990.00'), '.', ','), t.url), ' · ' order by t.ml) as note
  from _pvp t
  group by t.slug
) n
join public.products p on p.slug = n.slug
where ps.product_id = p.id and position(n.note in ps.source_ref) = 0;

-- 2. Fotos: <slug>-1.webp (principal) y <slug>-2.webp (galería)
insert into public.product_media (product_id, url, alt, role, origin, source, provisional, position)
select p.id,
  format('/media/brand-official/2026-12-09/%s-%s.webp', f.slug, g.i),
  b.name || ' ' || p.name || ', ' || case
    when f.source like '%orientfragance.com%' then 'foto del distribuidor oficial en España'
    when f.source like '%arabicparfums.com%' then 'foto del fabricante publicada por Arabic Parfums'
    else 'foto oficial de la marca' end,
  case g.i when 1 then 'hero' else 'gallery' end, 'brand_official', f.source, true, g.i - 1
from _fotos f
cross join lateral generate_series(1, f.n) as g(i)
join public.products p on p.slug = f.slug
join public.brands b on b.id = p.brand_id
where not exists (
  select 1 from public.product_media x
  where x.product_id = p.id and x.url = format('/media/brand-official/2026-12-09/%s-%s.webp', f.slug, g.i)
);

commit;

-- 3. Publicación (aplicar cuando las fotos estén desplegadas en producción)
update public.products set status = 'published'
where status = 'draft' and slug in (
  'afnan-9am',
  'afnan-9am-pour-femme-rosa',
  'afnan-9pm',
  'afnan-9pm-elixir',
  'afnan-kiaana-angel',
  'al-absar-oud-al-samaawat',
  'al-absar-samaa-perfume',
  'al-absar-shahoor-elixir',
  'al-haramain-loulou-love',
  'al-haramain-loulou-rose',
  'arabiyat-prestige-asha-a-blanc',
  'arabiyat-prestige-asha-a-mauve',
  'arabiyat-prestige-fahad-regal',
  'arabiyat-prestige-forbidden',
  'arabiyat-prestige-gelato-black-current-lolly',
  'arabiyat-prestige-la-di-da-for-her',
  'arabiyat-prestige-mouda-high-end',
  'arabiyat-prestige-ramad-earthy-extrait',
  'arabiyat-prestige-ramad-oriental',
  'arabiyat-prestige-swar-d-amour',
  'arabiyat-prestige-swar-seduire',
  'arabiyat-prestige-swar-serpentine',
  'arabiyat-prestige-uhud',
  'arsh-extrait',
  'attacks',
  'bujairami-hectic',
  'bujairami-mad-love',
  'casablanca',
  'december-rose',
  'gulf-orchid-baklava-bite',
  'gulf-orchid-vanilla-latte',
  'intense-pride',
  'jasmine-and-honey',
  'kayaan-brun',
  'kayaan-intense',
  'ladour-bakhour',
  'liquid-brun',
  'mehwish',
  'ministry-of-gourmand-creamy-biscuit',
  'mykonos-conquer',
  'mykonos-inception',
  'ophidian-sweet-surrender',
  'oud-07',
  'primal-code',
  'pure-instinct',
  'rayhaan-aloha',
  'rayhaan-aquatica',
  'rayhaan-cedrus-blanc',
  'rayhaan-crimson',
  'rayhaan-elixir',
  'rayhaan-italia',
  'rayhaan-nava-sol',
  'rayhaan-obsidian',
  'rayhaan-pharaoh',
  'rayhaan-terra',
  'rayhaan-tonquin-giza',
  'rayhaan-tropical-vibe',
  'rose-and-patchouli',
  'sapil-elixir-fusion',
  'sapil-ombre-smoky-quartz',
  'secret-garden',
  'shaghaf-amber-infusion',
  'shaghaf-nectar-blush',
  'shaghaf-oud',
  'shaghaf-oud-ahmar',
  'shaghaf-oud-azraq',
  'shaghaf-oud-tonka',
  'shaghaf-vanilla-toffee',
  'shumoukh-al-ghutra',
  'swiss-arabian-hawa',
  'swiss-arabian-walaa',
  'tubbees-candy-pop',
  'tubbees-cotton-candy',
  'tubbees-dream-treats',
  'tubbees-pink-sugar',
  'vanilla-01',
  'voux-elegante',
  'white-garden'
);
