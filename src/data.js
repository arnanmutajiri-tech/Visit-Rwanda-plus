// Regions and well-known places. Facts kept to name, area and type; menus in the order drawer are samples.
export const REGIONS = [
  { id: 'kigali', photos: [{ src: 'kigali-convention', ar: 1.9, alt: "Kigali Convention Centre lit up at night" }, { src: 'kigali-night', ar: 1.778, alt: "Kigali at night from a hillside, the Convention Centre dome lit in colour" }, { src: 'kigali-skyline', ar: 1.778, alt: "Kigali's hills lit up at night" }, { src: 'kigali-street', ar: 1.778, alt: "A tree-lined Kigali boulevard by day, with motorbike taxis" }], name: 'Kigali', kicker: 'The capital', lat: -1.9441, lon: 30.0619, drive: 0, color: '#e2683c',
    line: 'Clean streets, steep hills and the best rooftop views in East Africa.',
    places: [
      { name: 'Kigali Serena Hotel', kind: 'Stay', area: 'Kiyovu', note: 'Classic five-star in the middle of town, with a big pool and gardens.', url: 'https://www.serenahotels.com/kigali' },
      { name: 'Kigali Marriott Hotel', kind: 'Stay', area: 'Kiyovu', note: 'Business hotel with a spa, and the Soko restaurant downstairs.', url: 'https://www.marriott.com' },
      { name: 'Heaven Restaurant', kind: 'Eat', area: 'Kiyovu', note: 'A long-running terrace restaurant on the hill, with a boutique hotel next door.', url: 'https://www.heavenrwanda.com' },
      { name: 'Repub Lounge', kind: 'Eat', area: 'Kimihurura', note: 'Afro-fusion on a rooftop, with views over the city lights.' },
      { name: 'Kōzo Kigali', kind: 'Eat', area: 'Kigali', note: 'Asian fusion, sushi and teriyaki when you need a change.' },
      { name: 'Question Coffee', kind: 'Coffee', area: 'Gishushu', note: 'Rwandan coffee, roasted in town, with tasting sessions.' },
      { name: 'Hôtel des Mille Collines', kind: 'Stay', area: 'Kiyovu', note: 'Independent hotel with a pool and live music, known for sheltering refugees in 1994.' },
      { name: 'Radisson Blu Hotel & Convention Centre', kind: 'Stay', area: 'Kimihurura', note: 'Next to the lit-up dome, a short drive from the airport.' },
      { name: 'Meza Malonga', kind: 'Eat', area: 'Kigali', note: 'Modern African tasting menus, on the World\'s 50 Best Discovery list.' },
      { name: '14th Avenue', kind: 'Eat', area: 'Kigali', note: 'French and European dining, known for steaks and seafood.' },
      { name: 'The Hut', kind: 'Eat', area: 'Kigali', note: 'Comfort food and steaks in a boutique hotel garden.' },
      { name: 'Kurry Kingdom', kind: 'Eat', area: 'Kigali', note: 'Curries, tandoori and biryani.' }
    ] },
  { id: 'volcanoes', photos: [{ src: 'volcanoes-gorillas', ar: 1.778, alt: "A family of mountain gorillas in the forest" }, { src: 'volcanoes-lakes', ar: 1.791, alt: "The twin lakes Burera and Ruhondo below the Virunga volcanoes" }], name: 'Volcanoes', kicker: 'Musanze, the north-west', lat: -1.43, lon: 29.59, drive: 150, color: '#3f7d4e',
    line: 'Five volcanoes, bamboo forest and mountain gorillas.',
    places: [
      { name: 'Bisate Lodge', kind: 'Stay', area: 'Kinigi', note: 'Forest villas on the side of an old volcano cone, facing Bisoke and Karisimbi.' },
      { name: "One&Only Gorilla's Nest", kind: 'Stay', area: 'Kinigi', note: 'Treehouse-style suites in a eucalyptus forest near the park gate.' },
      { name: 'Singita Kwitonda Lodge', kind: 'Stay', area: 'Kinigi', note: 'Suites on the park edge, with views of the volcano chain.' },
      { name: 'Virunga Lodge', kind: 'Stay', area: 'Mwiko', note: 'On a ridge between two lakes, with views all the way round.' },
      { name: 'Five Volcanoes Boutique Hotel', kind: 'Stay', area: 'Kinigi', note: 'Rwandan-owned hotel on the road to the gorilla treks.' },
      { name: 'Villa Gorilla', kind: 'Stay', area: 'Kinigi', note: 'Rwandan-owned boutique hotel with local design, near the park office.' }
    ] },
  { id: 'kivu', photos: [{ src: 'kivu-shore', ar: 1.778, alt: "Wooden fishing boats on the Lake Kivu shore at sunset" }, { src: 'kivu-canoe', ar: 1.553, alt: "A fisherman paddling a wooden canoe" }, { src: 'kivu-point', ar: 1.791, alt: "A green peninsula running out into Lake Kivu" }], name: 'Lake Kivu', kicker: 'Rubavu, the west', lat: -1.70, lon: 29.26, drive: 210, color: '#2f6fa3',
    line: 'Sandy beaches, sunsets over the water and fishermen singing at night.',
    places: [
      { name: 'Lake Kivu Serena Hotel', kind: 'Stay', area: 'Rubavu', note: 'Right on the beach in Rubavu, with the lake at the end of the garden.', url: 'https://www.serenahotels.com/lakekivu' }
    ] },
  { id: 'nyungwe', photos: [{ src: 'nyungwe-canopy', ar: 1.778, alt: "The canopy walkway hanging above the Nyungwe forest" }, { src: 'nyungwe-chimp', ar: 1.5, alt: "A young chimpanzee climbing a tree in the forest" }, { src: 'nyungwe-falls', ar: 0.7, alt: "A waterfall in the rainforest" }, { src: 'nyungwe-hills', ar: 1.477, alt: "Terraced hills on the way to the forest" }], name: 'Nyungwe', kicker: 'The south-west forest', lat: -2.47, lon: 29.20, drive: 300, color: '#2c5e3a',
    line: 'One of Africa\'s oldest rainforests, with a canopy walk above the trees.',
    places: [
      { name: 'One&Only Nyungwe House', kind: 'Stay', area: 'Gisakura', note: 'Rooms set in a tea plantation on the edge of the forest.' },
      { name: 'Nyungwe Top View Hill Hotel', kind: 'Stay', area: 'Gisakura', note: 'Hilltop rooms looking over the forest, close to the park.' }
    ] },
  { id: 'akagera', photos: [{ src: 'akagera-elephant', ar: 1.778, alt: "An elephant at the water's edge" }, { src: 'akagera-giraffe', ar: 1.778, alt: "A giraffe on the savannah" }, { src: 'akagera-herd', ar: 1.778, alt: "Zebra and impala grazing on the Akagera savannah" }, { src: 'akagera-hippo', ar: 1.778, alt: "Hippos in an Akagera lake at golden hour" }], name: 'Akagera', kicker: 'The eastern savannah', lat: -1.87, lon: 30.71, drive: 150, color: '#c98a2b',
    line: 'Lions, elephants and rhinos, all in one day from Kigali.',
    places: [
      { name: 'Magashi Camp', kind: 'Stay', area: 'Northern Akagera', note: 'Tented camp on the shore of Lake Rwanyakazinga.' },
      { name: 'Ruzizi Tented Lodge', kind: 'Stay', area: 'Lake Ihema', note: 'Small lodge on the lake, run with the park.' },
      { name: 'Akagera Game Lodge', kind: 'Stay', area: 'Southern Akagera', note: 'Hotel on a ridge, with a pool looking over the lakes.' }
    ] }
];
export const PEAKS = [
  { name: 'Karisimbi', lat: -1.508, lon: 29.449, h: 1 }, { name: 'Bisoke', lat: -1.46, lon: 29.49, h: .72 },
  { name: 'Sabyinyo', lat: -1.385, lon: 29.59, h: .7 }, { name: 'Gahinga', lat: -1.388, lon: 29.64, h: .6 }, { name: 'Muhabura', lat: -1.383, lon: 29.677, h: .84 }
];
// Sample menu for the order-ahead demo. Prices are examples, not real prices of any place.
export const SAMPLE_MENU = {
  Eat: [
    { name: 'Brochettes with fries', price: 8000 }, { name: 'Isombe with rice', price: 6000 }, { name: 'Grilled Kivu tilapia', price: 12000 },
    { name: 'Chicken igisafuria', price: 11000 }, { name: 'Passion juice', price: 2500 }, { name: 'African tea', price: 2000 }
  ],
  Coffee: [
    { name: 'Rwandan pour-over', price: 3500 }, { name: 'Cappuccino', price: 3000 }, { name: 'Banana bread', price: 2500 }, { name: 'Beans to take home, 250 g', price: 9000 }
  ],
  Stay: [
    { name: 'Dinner for arrival night', price: 25000 }, { name: 'Packed breakfast for an early trek', price: 12000 }, { name: 'Airport pick-up', price: 30000 }, { name: 'Welcome drink and fruit', price: 6000 }
  ]
};
