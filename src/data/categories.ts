import type { CategoryId, CategoryMeta } from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_daily_linguistics_1797786344134.jpg';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'linguistics',
    letter: 'A',
    name: 'English Language & Linguistics',
    shortName: 'Linguistics',
    description:
      'Origins, unusual phenomena, phonetics, morphology, semantics, pragmatics, syntax, and how human language shapes thought.',
    isPrimary: true,
    imageUrl: '/src/assets/images/category_linguistics_1797786344718.jpg',
    imageAlt: 'Macro photograph of antique metal letterpress movable type blocks on cool slate stone.',
    accentHex: '#174C3C',
    subcategories: [
      'Word Origins & Etymology',
      'Unusual Linguistic Phenomena',
      'Grammar & Syntax',
      'Semantics & Pragmatics',
      'Phonetics & Phonology',
      'Morphology & Word Formation',
      'Sociolinguistics & Dialects',
      'Psycholinguistics',
      'Discourse Analysis',
      'Figures of Speech',
      'Language Acquisition',
      'Historical English',
      'Commonly Confused Words',
    ],
  },
  {
    id: 'literature',
    letter: 'B',
    name: 'Literature & Literary Studies',
    shortName: 'Literature',
    description:
      'Literary theory, movements, narrative craft, poetry, prose, and seminal voices across African, Ghanaian, and world literature.',
    imageUrl: '/src/assets/images/category_literature_1797786344497.jpg',
    imageAlt: 'Stacked linen-bound hardcover books beside an open handmade manuscript in soft window light.',
    accentHex: '#2F6F58',
    subcategories: [
      'Literary Theories',
      'Literary Devices',
      'Literary Movements',
      'African Literature',
      'Ghanaian Literature',
      'Characterisation & Plot',
      'Poetry & Prose',
    ],
  },
  {
    id: 'science',
    letter: 'C',
    name: 'Science & Technology',
    shortName: 'Science',
    description:
      'Breakthroughs in physics, biology, chemistry, astronomy, neuroscience, computation, AI, and environmental systems.',
    imageUrl: '/src/assets/images/category_science_1797786344500.jpg',
    imageAlt: 'Crystal optical prism splitting light beside a brass armillary sphere on pale limestone.',
    accentHex: '#1E6B63',
    subcategories: [
      'Physics',
      'Chemistry',
      'Biology',
      'Astronomy',
      'Artificial Intelligence',
      'Computer Science',
      'Psychology & Neuroscience',
      'Environmental Science',
    ],
  },
  {
    id: 'history',
    letter: 'D',
    name: 'History & Civilisation',
    shortName: 'History',
    description:
      'Ancient societies, world turning points across Europe, Asia, the Middle East, the Americas, and Africa, and surprising historical misconceptions.',
    imageUrl: '/src/assets/images/category_history_1797786344841.jpg',
    imageAlt: 'Antique West African cast brass Akan geometric goldweights on a pale museum pedestal.',
    accentHex: '#B68523',
    subcategories: [
      'Ancient Civilisations',
      'World History',
      'Asian & Middle Eastern History',
      'European & Mediterranean History',
      'History of the Americas',
      'African & Ghanaian History',
      'Historical Discoveries',
      'Historical Misconceptions',
    ],
  },
  {
    id: 'philosophy',
    letter: 'E',
    name: 'Philosophy & Critical Thinking',
    shortName: 'Philosophy',
    description:
      'Conceptual frameworks, logical fallacies, cognitive biases, ethical dilemmas, psychological theories, and paradoxes.',
    imageUrl: '/src/assets/images/category_philosophy_1797786345210.jpg',
    imageAlt: 'Upward view of a sculptural minimalist stone spiral staircase forming a geometric curve.',
    accentHex: '#355148',
    subcategories: [
      'Philosophical Concepts',
      'Logical Fallacies',
      'Cognitive Biases',
      'Ethical Dilemmas',
      'Psychological Theories',
      'Intellectual Paradoxes',
    ],
  },
  {
    id: 'economics',
    letter: 'F',
    name: 'Economics, Business & Society',
    shortName: 'Economics',
    description:
      'Economic models, financial literacy, entrepreneurship, political institutions, sociology, and collective human behaviour.',
    imageUrl: '/src/assets/images/discipline_economics_1798704032130.jpg',
    imageAlt: 'Antique brass balance scale on warm limestone beside a linen ledger book, coins, and fountain pen.',
    accentHex: '#255B54',
    subcategories: [
      'Economic Theories',
      'Financial Literacy',
      'Entrepreneurship',
      'Political Science',
      'Sociology',
      'Social Institutions',
    ],
  },
  {
    id: 'arts',
    letter: 'G',
    name: 'Arts, Culture & General Knowledge',
    shortName: 'Arts & Culture',
    description:
      'Music, cinema, visual traditions, geography, architecture, cultural practices, and curious everyday phenomena.',
    imageUrl: '/src/assets/images/concept_arts_kintsugi_1798704032374.jpg',
    imageAlt: 'Handmade dark ceramic tea bowl gracefully mended with slender shimmering gold kintsugi seams.',
    accentHex: '#7A6326',
    subcategories: [
      'Music',
      'Film',
      'Visual Arts',
      'Cultural Practices',
      'Geography',
      'Architecture',
      'Everyday Phenomena',
    ],
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export const DIFFICULTY_LABELS: Record<'foundational' | 'intermediate' | 'advanced', string> = {
  foundational: 'Foundational',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
