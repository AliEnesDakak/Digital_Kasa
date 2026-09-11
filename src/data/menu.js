/**
 * Menu data — categories and products with prices in TRY.
 * Edit this file to update the POS menu.
 */

export const categories = [
  { id: 'sicak-icecek', name: 'SICAK İÇECEK', icon: '☕' },
  { id: 'makina-kahveleri', name: 'MAKİNA KAHVELERİ', icon: '⚙️' },
  { id: 'soguk-icecek', name: 'SOĞUK İÇECEK', icon: '🧊' },
  { id: 'makarna', name: 'MAKARNA', icon: '🍝' },
  { id: 'durumler-wrap', name: 'DÜRÜMLER VE WRAP', icon: '🌯' },
  { id: 'gozlemeler-bazlama', name: 'GÖZLEMELER BAZLAMA', icon: '🫓' },
  { id: 'kofteler', name: 'KÖFTELER', icon: '🍖' },
];

export const products = {
  'sicak-icecek': [
    { id: 'turk-kahvesi', name: 'TÜRK KAHVESİ', price: 70.00 },
    { id: 'turk-kahvesi-sutlu', name: 'SÜTLÜ TÜRK KAHVESİ', price: 80.00 },
    { id: 'filtre-kahve', name: 'FİLTRE KAHVE', price: 75.00 },
    { id: 'cay', name: 'ÇAY', price: 30.00 },
    { id: 'bitki-cayi', name: 'BİTKİ ÇAYI', price: 50.00 },
    { id: 'sicak-cikolata', name: 'SICAK ÇİKOLATA', price: 90.00 },
    { id: 'sahlep', name: 'SAHLEP', price: 85.00 },
    { id: 'salep-orta', name: 'SAHLEP (ORTA)', price: 100.00 },
  ],
  'makina-kahveleri': [
    { id: 'espresso', name: 'ESPRESSO KAHVE SHOT', price: 80.00 },
    { id: 'americano', name: 'AMERICANO', price: 100.00 },
    { id: 'cappuccino', name: 'CAPPUCCINO', price: 125.00 },
    { id: 'mocha', name: 'MOCHA', price: 125.00 },
    { id: 'latte-macchiato', name: 'LATTE MACCHIATO', price: 125.00 },
    { id: 'iced-latte', name: 'ICED LATTE', price: 125.00 },
    { id: 'iced-mocha', name: 'ICED MOCHA', price: 125.00 },
    { id: 'flat-white', name: 'FLAT WHITE', price: 120.00 },
    { id: 'cortado', name: 'CORTADO', price: 110.00 },
  ],
  'soguk-icecek': [
    { id: 'limonata', name: 'LİMONATA', price: 75.00 },
    { id: 'ayran', name: 'AYRAN', price: 40.00 },
    { id: 'soda', name: 'SODA', price: 35.00 },
    { id: 'meyveli-soda', name: 'MEYVELİ SODA', price: 50.00 },
    { id: 'ice-tea', name: 'ICE TEA', price: 60.00 },
    { id: 'smoothie-mango', name: 'MANGO SMOOTHİE', price: 110.00 },
    { id: 'smoothie-cilek', name: 'ÇİLEK SMOOTHİE', price: 110.00 },
    { id: 'su', name: 'SU (0.5L)', price: 15.00 },
  ],
  'makarna': [
    { id: 'bolonez', name: 'SPAGETTI BOLONEZ', price: 180.00 },
    { id: 'alfredo', name: 'FETTUCCINE ALFREDO', price: 190.00 },
    { id: 'arabiata', name: 'PENNE ARABİATA', price: 170.00 },
    { id: 'carbonara', name: 'CARBONARA', price: 195.00 },
    { id: 'tavuklu-makarna', name: 'TAVUKLU MAKARNA', price: 185.00 },
    { id: 'mantarli-makarna', name: 'MANTARLI MAKARNA', price: 175.00 },
  ],
  'durumler-wrap': [
    { id: 'tavuk-durum', name: 'TAVUK DÜRÜM', price: 160.00 },
    { id: 'et-durum', name: 'ET DÜRÜM', price: 200.00 },
    { id: 'adana-durum', name: 'ADANA DÜRÜM', price: 190.00 },
    { id: 'falafel-wrap', name: 'FALAFEL WRAP', price: 150.00 },
    { id: 'karisik-durum', name: 'KARIŞIK DÜRÜM', price: 210.00 },
    { id: 'beyti-durum', name: 'BEYTİ DÜRÜM', price: 220.00 },
  ],
  'gozlemeler-bazlama': [
    { id: 'peynirli-gozleme', name: 'PEYNİRLİ GÖZLEME', price: 120.00 },
    { id: 'patatesli-gozleme', name: 'PATATESLİ GÖZLEME', price: 120.00 },
    { id: 'kiymali-gozleme', name: 'KIYMALI GÖZLEME', price: 150.00 },
    { id: 'karisik-gozleme', name: 'KARIŞIK GÖZLEME', price: 160.00 },
    { id: 'bazlama-tost', name: 'BAZLAMA TOST', price: 130.00 },
    { id: 'bazlama-kasar', name: 'BAZLAMA KAŞAR', price: 110.00 },
  ],
  'kofteler': [
    { id: 'izgarakofte', name: 'IZGARA KÖFTE', price: 200.00 },
    { id: 'kasarli-kofte', name: 'KAŞARLI KÖFTE', price: 220.00 },
    { id: 'kofte-ekmek', name: 'KÖFTE EKMEK', price: 150.00 },
    { id: 'inegol-kofte', name: 'İNEGÖL KÖFTE', price: 210.00 },
    { id: 'karisik-izgara', name: 'KARIŞIK IZGARA', price: 280.00 },
    { id: 'cop-sis', name: 'ÇÖP ŞİŞ', price: 190.00 },
  ],
};
