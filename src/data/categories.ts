import type { Category } from '../api/categories';

export const CATEGORIES: Category[] = [
  {
    id: '1',
    categoryName: 'પ્રેરણા',
    image: require('../assets/categories/cat-prerna.png'),
    subcategory: [
      {
        id: '101',
        subcategoryName: 'મહેનત',
        image: require('../assets/categories/sub-mehnat.png'),
      },
      {
        id: '102',
        subcategoryName: 'આત્મબળ',
        image: require('../assets/categories/sub-atma.png'),
      },
      {
        id: '103',
        subcategoryName: 'સપના',
        image: require('../assets/categories/sub-sapna.png'),
      },
      {
        id: '104',
        subcategoryName: 'હિંમત',
        image: require('../assets/categories/cat-himmat.png'),
      },
    ],
  },
  {
    id: '2',
    categoryName: 'પ્રેમ',
    image: require('../assets/categories/cat-prem.png'),
    subcategory: [
      {
        id: '201',
        subcategoryName: 'રોમાંટિક',
        image: require('../assets/categories/sub-romantic.png'),
      },
      {
        id: '202',
        subcategoryName: 'દિલ',
        image: require('../assets/categories/sub-dil.png'),
      },
      {
        id: '203',
        subcategoryName: 'વિરહ',
        image: require('../assets/categories/sub-virah.png'),
      },
      {
        id: '204',
        subcategoryName: 'યાદો',
        image: require('../assets/categories/cat-lagani.png'),
      },
    ],
  },
  {
    id: '3',
    categoryName: 'મિત્રતા',
    image: require('../assets/categories/cat-yari.png'),
    subcategory: [
      {
        id: '301',
        subcategoryName: 'સાચા મિત્ર',
        image: require('../assets/categories/sub-sacha-mitra.png'),
      },
      {
        id: '302',
        subcategoryName: 'દોસ્તી',
        image: require('../assets/categories/sub-dosti-divas.png'),
      },
      {
        id: '303',
        subcategoryName: 'યારી',
        image: require('../assets/categories/cat-yari.png'),
      },
    ],
  },
  {
    id: '4',
    categoryName: 'પરિવાર',
    image: require('../assets/categories/cat-parivar.png'),
    subcategory: [
      {
        id: '401',
        subcategoryName: 'મા',
        image: require('../assets/categories/sub-maa.png'),
      },
      {
        id: '402',
        subcategoryName: 'પિતા',
        image: require('../assets/categories/sub-pita.png'),
      },
      {
        id: '403',
        subcategoryName: 'બાળકો',
        image: require('../assets/categories/sub-kids.png'),
      },
      {
        id: '404',
        subcategoryName: 'ભાઈ-બહેન',
        image: require('../assets/categories/sub-siblings.png'),
      },
    ],
  },
  {
    id: '5',
    categoryName: 'તહેવાર',
    image: require('../assets/categories/cat-festival.png'),
    subcategory: [
      {
        id: '501',
        subcategoryName: 'દિવાળી',
        image: require('../assets/categories/sub-diwali.png'),
      },
      {
        id: '502',
        subcategoryName: 'નવરાત્રી',
        image: require('../assets/categories/sub-navratri.png'),
      },
      {
        id: '503',
        subcategoryName: 'હોળી',
        image: require('../assets/categories/sub-holi.png'),
      },
      {
        id: '504',
        subcategoryName: 'ઉત્તરાયણ',
        image: require('../assets/categories/sub-uttarayan.png'),
      },
      {
        id: '505',
        subcategoryName: 'જન્માષ્ટમી',
        image: require('../assets/categories/sub-janmashtami.png'),
      },
      {
        id: '506',
        subcategoryName: 'રક્ષાબંધન',
        image: require('../assets/categories/sub-rakhi.png'),
      },
      {
        id: '507',
        subcategoryName: 'દશેરા',
        image: require('../assets/categories/sub-dashera.png'),
      },
      {
        id: '508',
        subcategoryName: 'ગણેશ ચતુર્થી',
        image: require('../assets/categories/sub-ganesh.png'),
      },
    ],
  },
  {
    id: '6',
    categoryName: 'શુભેચ્છા',
    image: require('../assets/categories/cat-abhinandan.png'),
    subcategory: [
      {
        id: '601',
        subcategoryName: 'સુપ્રભાત',
        image: require('../assets/categories/sub-suprabhat.png'),
      },
      {
        id: '602',
        subcategoryName: 'શુભરાત્રિ',
        image: require('../assets/categories/sub-shubhratri.png'),
      },
      {
        id: '603',
        subcategoryName: 'જન્મદિવસ',
        image: require('../assets/categories/sub-janmdivas.png'),
      },
      {
        id: '604',
        subcategoryName: 'લગ્ન',
        image: require('../assets/categories/sub-lagna.png'),
      },
      {
        id: '605',
        subcategoryName: 'નવું વર્ષ',
        image: require('../assets/categories/sub-newyear.png'),
      },
    ],
  },
  {
    id: '7',
    categoryName: 'ભક્તિ',
    image: require('../assets/categories/cat-astha.png'),
    subcategory: [
      {
        id: '701',
        subcategoryName: 'પ્રાર્થના',
        image: require('../assets/categories/sub-prarthana.png'),
      },
      {
        id: '702',
        subcategoryName: 'આશીર્વાદ',
        image: require('../assets/categories/sub-ashirvad.png'),
      },
      {
        id: '703',
        subcategoryName: 'શાંતિ',
        image: require('../assets/categories/sub-shanti.png'),
      },
    ],
  },
  {
    id: '8',
    categoryName: 'જીવન',
    image: require('../assets/categories/cat-rojinda.png'),
    subcategory: [
      {
        id: '801',
        subcategoryName: 'વિચારો',
        image: require('../assets/categories/sub-vichar.png'),
      },
      {
        id: '802',
        subcategoryName: 'સમય',
        image: require('../assets/categories/sub-samay.png'),
      },
      {
        id: '803',
        subcategoryName: 'સકારાત્મક',
        image: require('../assets/categories/sub-shanti.png'),
      },
    ],
  },
  {
    id: '9',
    categoryName: 'સફળતા',
    image: require('../assets/categories/cat-safalta.png'),
    subcategory: [
      {
        id: '901',
        subcategoryName: 'લક્ષ્ય',
        image: require('../assets/categories/sub-sapna.png'),
      },
      {
        id: '902',
        subcategoryName: 'મહેનત',
        image: require('../assets/categories/sub-mehnat.png'),
      },
      {
        id: '903',
        subcategoryName: 'વિજય',
        image: require('../assets/categories/sub-safalta.png'),
      },
    ],
  },
  {
    id: '10',
    categoryName: 'હાસ્ય',
    image: require('../assets/categories/cat-hasya.png'),
    subcategory: [
      {
        id: '1001',
        subcategoryName: 'ચુટકુલા',
        image: require('../assets/categories/sub-chutkula.png'),
      },
      {
        id: '1002',
        subcategoryName: 'મજા',
        image: require('../assets/categories/sub-maja.png'),
      },
    ],
  },
  {
    id: '11',
    categoryName: 'શાયરી',
    image: require('../assets/categories/cat-shayari.png'),
    subcategory: [
      {
        id: '1101',
        subcategoryName: 'પ્રેમ શાયરી',
        image: require('../assets/categories/sub-romantic.png'),
      },
      {
        id: '1102',
        subcategoryName: 'દુઃખી',
        image: require('../assets/categories/sub-dukhi.png'),
      },
      {
        id: '1103',
        subcategoryName: 'વેલેન્ટાઇન',
        image: require('../assets/categories/sub-valentine.png'),
      },
    ],
  },
  {
    id: '12',
    categoryName: 'પ્રકૃતિ',
    image: require('../assets/categories/cat-nature.png'),
    subcategory: [
      {
        id: '1201',
        subcategoryName: 'વરસાદ',
        image: require('../assets/categories/sub-rain.png'),
      },
      {
        id: '1202',
        subcategoryName: 'સૂર્યોદય',
        image: require('../assets/categories/sub-sunrise.png'),
      },
      {
        id: '1203',
        subcategoryName: 'પર્વતો',
        image: require('../assets/categories/sub-mountains.png'),
      },
      {
        id: '1204',
        subcategoryName: 'સમુદ્ર',
        image: require('../assets/categories/sub-ocean.png'),
      },
    ],
  },
];
