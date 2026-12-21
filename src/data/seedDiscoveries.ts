import type { Discovery } from '../types';

export const SEED_DISCOVERIES: Discovery[] = [
  {
    id: 'semantic-satiation',
    title: 'Semantic Satiation',
    categoryId: 'linguistics',
    subcategory: 'Psycholinguistics',
    isLinguistCorner: true,
    difficulty: 'intermediate',
    pronunciation: '/sɪˈmæntɪk ˌseɪʃiˈeɪʃən/',
    etymology: 'Latin semanticus (“significant”) + satiare (“to fill full”)',
    readTimeMinutes: 5,
    publishedDate: '2026-12-20',
    isFeaturedDaily: true,
    popularityScore: 98,
    sourceType: 'curated',
    concept:
      'Semantic satiation is the temporary psychological phenomenon in which repeating a word or phrase continuously causes it to lose its perceived meaning, reducing it briefly to an unfamiliar sequence of raw sounds or letters.',
    deepExplanation:
      'When you read or pronounce a familiar word such as “door” or “bowl” once, neural pathways linking the word’s acoustic or visual form (its signifier) to its stored conceptual meaning (its signified) fire rapidly and effortlessly. Psycholinguists observe that rapid, uninterrupted repetition drives these lexical-semantic circuits into brief reactive inhibition—a form of neural fatigue akin to staring at a single bright colour until your eyes adapt.\n\nAlthough the motor programme for speaking remains intact, the semantic relay slows. Research by Leon Jakobovits James (who coined the term in his 1962 McGill doctoral dissertation) demonstrated that speakers temporarily rate repeatedly spoken words as less emotionally intense and less semantically connected to closely related concepts.\n\nCrucially, semantic satiation does not erase vocabulary; within seconds of pausing or shifting context, the link snaps back into full clarity. The effect provides a rare conscious glimpse into the invisible boundary between phonology (sound) and semantics (meaning)—showing that meaning is not embedded inside ink or sound waves, but dynamically reconstructed by the mind.',
    interestingExample:
      'Say the word “road” aloud steadily thirty times in fifteen seconds. By the twentieth repetition, “road” stops evoking asphalt, journeys, or traffic; it abruptly feels like a strange clipped syllable—/roʊd/—as though you were hearing a word from an unfamiliar language. Editors and proofreaders experience the visual twin of this phenomenon when staring too long at correctly spelled words like “awkward” or “their” and suddenly doubting their spelling.',
    realWorldApplication:
      'Understanding semantic satiation helps writers, teachers, and brand strategists notice why relentless repetition weakens clarity. In journalism and corporate communication, overused buzzwords (“innovative”, “synergy”, “resilient”) undergo a slow cultural cousin of satiation, losing emotional precision. Speech researchers also study satiation as a gentle tool for reducing conditioned anxiety around certain stuttering triggers or intrusive words, though its clinical efficacy remains an active research area.',
    didYouKnow:
      'In 1907, psychologist Margaret Floy Washburn and M. F. Severance first documented this visual illusion under the poetic phrase “loss of associative power” after asking participants to stare continuously at printed words for up to three minutes—often until the word appeared bizarrely foreign.',
    whyItMatters:
      'Semantic satiation quietly exposes a foundational truth of linguistics: meaning is a living mental performance, not a static property locked inside letters. Experiencing it once sharpens your awareness of how language works beneath conscious thought and why freshness of diction keeps writing alive.',
    epistemicNote:
      'The behavioural phenomenon is widely replicated in experimental psychology. The exact neurophysiological locus—specifically whether fatigue occurs primarily in lexical access, semantic priming, or attentional disengagement—remains actively investigated.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What happens during semantic satiation?',
        options: [
          'A speaker permanently forgets the dictionary definition of a rare word.',
          'Rapid repetition temporarily disconnects a familiar word from its perceived meaning.',
          'A word acquires an opposite meaning over several centuries.',
          'Two words merge into a single newly coined blended term.',
        ],
        answer: 'Rapid repetition temporarily disconnects a familiar word from its perceived meaning.',
        explanation:
          'Semantic satiation is brief and reversible; repeated activation temporarily dampens the link between sound/form and conceptual meaning.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: The term “semantic satiation” was coined in 1962 by Leon Jakobovits James.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'Leon Jakobovits James introduced the exact phrase “semantic satiation” in his 1962 doctoral dissertation at McGill University, building on earlier 1907 observations.',
      },
      {
        type: 'fill_blank',
        prompt: 'Semantic satiation reveals the separation between phonology (sound) and ________ (meaning).',
        options: [],
        answer: 'semantics',
        explanation:
          'Semantics is the branch of linguistics concerned with meaning, which temporarily recedes during rapid repetition while phonology stays intact.',
      },
    ],
    furtherExploration: [
      'Jamais Vu (the inverse of déjà vu)',
      'Semantic Bleaching (long-term historical loss of meaning)',
      'Saussure’s Signifier and Signified',
      'Lexical Priming & Spreading Activation',
    ],
    references: [
      'Jakobovits, L. A. (1962). Effects of Repeated Stimulation on Cognitive Aspects of Behavior. McGill University.',
      'Severance, E., & Washburn, M. F. (1907). The Loss of Associative Power in Words after Long Fixation. American Journal of Psychology.',
      'Black, S. R. (2001). Semantic Satiation and Lexical Ambiguity Resolution. Journal of Psycholinguistic Research.',
    ],
  },
  {
    id: 'auto-antonyms-contronyms',
    title: 'Auto-Antonyms (Contronyms)',
    categoryId: 'linguistics',
    subcategory: 'Semantics & Pragmatics',
    isLinguistCorner: true,
    difficulty: 'foundational',
    pronunciation: '/ˌɔːtoʊ ˈæntənɪmz/',
    etymology: 'Greek autos (“self”) + anti (“against”) + onoma (“name”)',
    readTimeMinutes: 4,
    publishedDate: '2026-12-19',
    popularityScore: 95,
    sourceType: 'curated',
    concept:
      'An auto-antonym—also called a contronym or Janus word—is a single word with two established meanings that directly contradict each other depending on context.',
    deepExplanation:
      'Human languages generally avoid ambiguity, yet English happily retains dozens of words that pull in opposite semantic directions. Lexicographers trace these “Janus words” (named after the two-faced Roman god of doorways) to three primary linguistic engines: diverging etymological roots that happened to collide in spelling, metaphorical drift pulling one root into opposing frames, and historical irony or euphemism.\n\nBecause the two senses are incompatible in isolation, listeners rely entirely on pragmatics, syntactic position, and collocation to disambiguate them instantaneously. In “the committee sanctioned the programme”, context usually signals approval; in “the federation sanctioned the team”, context signals punishment. Remarkably, speakers rarely pause to notice this contradiction because discourse context acts as an effortless semantic compass.',
    interestingExample:
      'Consider “dust”: to dust a bookshelf means to remove fine powder from it, yet to dust a cake with icing sugar means to add fine powder to it. Similarly, “cleave” can mean either to split violently apart or to cling closely together—a clash born when two distinct Old English verbs (clēofan and clifian) merged in spelling over centuries.',
    realWorldApplication:
      'Legal drafting, diplomacy, and journalism demand vigilance around contronyms. Using “oversight” (either careful supervision or an accidental omission) or “tabling a motion” (in British and Ghanaian parliamentary English, bringing a matter forward for debate; in American English, shelving it indefinitely) has caused genuine misunderstandings in international meetings.',
    didYouKnow:
      'The word “table” is a cross-dialectal contronym: in Accra or London, to “table a proposal” puts it on the agenda for discussion right now; in Washington, it typically sets the proposal aside.',
    whyItMatters:
      'Auto-antonyms prove that dictionary definitions do not operate like rigid mathematical codes. Meaning emerges from usage, grammar, and shared cultural context—making pragmatic awareness indispensable for clear global English.',
    epistemicNote:
      'Established lexicographical phenomenon documented across major historical dictionaries including the Oxford English Dictionary.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'Why is an auto-antonym sometimes called a “Janus word”?',
        options: [
          'It was invented in January by Roman grammarians.',
          'It faces two opposite directions in meaning, like the two-faced Roman god Janus.',
          'It can only be pronounced correctly in formal speech.',
          'It originated solely in legal Latin contracts.',
        ],
        answer: 'It faces two opposite directions in meaning, like the two-faced Roman god Janus.',
        explanation:
          'Janus was depicted with two faces looking in opposite directions, mirroring a word’s contradictory senses.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: In Ghanaian and British English, “to table a motion” means to postpone it indefinitely.',
        options: ['True', 'False'],
        answer: 'False',
        explanation:
          'In British and Commonwealth English (including Ghana), “to table” means to place a matter on the table for immediate discussion. The postponement sense is primarily American.',
      },
      {
        type: 'fill_blank',
        prompt: 'The single word meaning both “to split apart” and “to cling closely” is ________.',
        options: [],
        answer: 'cleave',
        explanation:
          '“Cleave” combines two historically separate Old English verbs that converged into identical spelling.',
      },
    ],
    furtherExploration: [
      'Capitonyms',
      'Polysemy vs. Homonymy',
      'Semantic Drift & Amelioration',
      'Commonwealth vs. American Legal Idioms',
    ],
    references: [
      'Crystal, D. (2003). The Cambridge Encyclopedia of the English Language. Cambridge University Press.',
      'Oxford English Dictionary (Historical entries for “sanction”, “cleave”, and “table”).',
    ],
  },
  {
    id: 'eggcorns',
    title: 'Eggcorns',
    categoryId: 'linguistics',
    subcategory: 'Morphology & Word Formation',
    isLinguistCorner: true,
    difficulty: 'foundational',
    pronunciation: '/ˈɛɡkɔːrnz/',
    etymology: 'Coined in 2003 by linguist Geoffrey Pullum from a folk reshaping of “acorn”',
    readTimeMinutes: 4,
    publishedDate: '2026-12-18',
    popularityScore: 91,
    sourceType: 'curated',
    concept:
      'An eggcorn is an idiosyncratic substitution of a word or phrase for one that sounds similar and creates a plausible, coherent alternative meaning in the speaker’s mind.',
    deepExplanation:
      'People often confuse eggcorns with malapropisms or mondegreens, yet linguists draw an illuminating distinction. A malapropism replaces a word with a funny sound-alike that makes literal nonsense (calling a pinnacle a “pineapple”). A mondegreen is a misheard lyric or spoken phrase. An eggcorn, by contrast, is a piece of intuitive folk reasoning: when speakers encounter an opaque or archaic word, the brain quietly reconstructs it into something semantically transparent.\n\nIf you have never seen “acorn” written down, “eggcorn” makes astonishing sense: the nut resembles a tiny egg inside a wooden cup. That creative logic—turning obscure morphology into familiar logic—is how languages evolve organically over centuries.',
    interestingExample:
      'Saying “for all intensive purposes” instead of “for all intents and purposes”, “old-timers’ disease” for “Alzheimer’s disease”, or “damp squid” instead of “damp squib” (a damp firework). In each case, the speaker’s replacement constructs an imaginative, logically defensible image.',
    realWorldApplication:
      'Studying eggcorns trains teachers and editors to distinguish between careless errors and intelligent pattern-making. In fact, many standard English words today started as historical eggcorns or folk etymologies: “sparrowgrass” briefly rivalled “asparagus”, and “chaise lounge” reshaped the French chaise longue (“long chair”) to fit English comfort.',
    didYouKnow:
      'The common English word “crayfish” has nothing to do with fish—it evolved by folk reshaping from the Old French crevisse (related to “crab”), making it a centuries-old eggcorn that became completely standard.',
    whyItMatters:
      'Eggcorns reveal the mind as an active storyteller that refuses to store meaningless syllables. They remind us that language change is rarely laziness—it is often logic trying to rebuild clarity out of unfamiliar history.',
    epistemicNote:
      'Established term in modern descriptive linguistics, catalogued extensively in the Eggcorn Database created by Chris Waigl and analysed by Geoffrey Pullum and Mark Liberman.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What distinguishes an eggcorn from a typical malapropism?',
        options: [
          'An eggcorn only occurs in written poetry.',
          'An eggcorn creates a plausible, logically coherent alternative meaning.',
          'An eggcorn reverses the first consonants of two adjacent words.',
          'An eggcorn requires changing the capitalisation of a proper noun.',
        ],
        answer: 'An eggcorn creates a plausible, logically coherent alternative meaning.',
        explanation:
          'Unlike nonsensical malapropisms, eggcorns reflect intuitive sense-making that keeps the phrase semantically believable.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Standard English words such as “crayfish” originated through historical folk etymology similar to eggcorns.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          '“Crayfish” reshaped Old French crevisse into a familiar English compound ending in “fish”.',
      },
      {
        type: 'fill_blank',
        prompt: 'The linguist who coined the term “eggcorn” in 2003 is Geoffrey ________.',
        options: [],
        answer: 'Pullum',
        explanation:
          'Geoffrey Pullum proposed the term on the linguistics blog Language Log in September 2003.',
      },
    ],
    furtherExploration: [
      'Folk Etymology',
      'Mondegreens (misheard lyrics)',
      'Malapropisms',
      'Spoonerisms',
    ],
    references: [
      'Pullum, G. K. (2003). Eggcorns. Language Log.',
      'The Eggcorn Database (Waigl, C., ed.).',
      'Hock, H. H., & Joseph, B. D. (2009). Language History, Language Change, and Language Relationship. De Gruyter.',
    ],
  },
  {
    id: 'capitonyms',
    title: 'Capitonyms',
    categoryId: 'linguistics',
    subcategory: 'Unusual Linguistic Phenomena',
    isLinguistCorner: true,
    difficulty: 'foundational',
    pronunciation: '/ˈkæpɪtənɪmz/',
    etymology: 'Latin caput (“head”, as in capital letter) + Greek onoma (“name”)',
    readTimeMinutes: 3,
    publishedDate: '2026-12-17',
    popularityScore: 88,
    sourceType: 'curated',
    concept:
      'A capitonym is a word whose meaning—and often pronunciation—changes completely when its initial letter is capitalised.',
    deepExplanation:
      'Most readers assume capitalisation merely marks proper nouns or the start of a sentence. Capitonyms expose how orthography can carry decisive lexical weight. Because many eponyms (words named after people or places) enter English as everyday verbs or nouns while retaining their original proper noun form, capitalising a single letter switches between entirely separate mental entries.\n\nNotice how pronunciation shifts frequently accompany the visual change. English encodes subtle historical origins inside letter case: the capitalised form remembers the proper name, while the lowercase form reflects phonetic domestication into common speech.',
    interestingExample:
      'Compare “polish” (/ˈpɒlɪʃ/, to make smooth and shiny) with “Polish” (/ˈpoʊlɪʃ/, relating to Poland). Or consider “march” (steady walking) versus “March” (the month named for the Roman god Mars), “august” (respected and impressive) versus “August” (the month), and “job” (a task) versus “Job” (/dʒoʊb/, the biblical figure).',
    realWorldApplication:
      'Capitonyms pose a classic challenge at the very start of sentences—where typography forces a capital letter regardless of meaning—and for natural-language processing systems, automated spellcheckers, and legal contracts where precision matters.',
    didYouKnow:
      'The word “lima” (/ˈlaɪmə/) refers to a bean only in lowercase, whereas “Lima” (/ˈliːmə/) is the capital city of Peru—showing how a single shift in letter case transforms both meaning and vowel pronunciation.',
    whyItMatters:
      'Capitonyms sharpen editorial attention and highlight a surprising feature of English orthography: silent visual cues like letter case do far more semantic work than spoken language alone reveals.',
    epistemicNote:
      'Standard orthographic and lexical category recognized in English reference dictionaries.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'Which pair is a classic example of a capitonym where pronunciation also changes?',
        options: [
          'march / March',
          'polish / Polish',
          'may / May',
          'bill / Bill',
        ],
        answer: 'polish / Polish',
        explanation:
          'Lowercase “polish” starts with a short vowel (/ˈpɒlɪʃ/), while capitalised “Polish” shifts to a diphthong (/ˈpoʊlɪʃ/).',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Placing a capitonym at the start of a sentence removes the orthographic signal distinguishing its two meanings.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'Because standard sentences capitalise their first word, the reader must rely solely on context to tell lowercase and proper-noun senses apart.',
      },
      {
        type: 'fill_blank',
        prompt: 'A word whose meaning changes when its first letter is capitalised is called a ________.',
        options: [],
        answer: 'capitonym',
        explanation:
          'From Latin caput (“head/capital”) and Greek onoma (“name”).',
      },
    ],
    furtherExploration: [
      'Heteronyms (same spelling, different sound)',
      'Eponyms in Everyday English',
      'Orthographic Depth in Writing Systems',
    ],
    references: [
      'Quinion, M. World Wide Words — Capitonyms.',
      'Merriam-Webster Dictionary Usage Notes on Capitalisation.',
    ],
  },
  {
    id: 'garden-path-sentences',
    title: 'Garden-Path Sentences',
    categoryId: 'linguistics',
    subcategory: 'Grammar & Syntax',
    isLinguistCorner: true,
    difficulty: 'advanced',
    pronunciation: '/ˈɡɑːrdən pɑːθ ˈsɛntənsɪz/',
    etymology: 'From the English idiom “to lead someone down the garden path” (to mislead)',
    readTimeMinutes: 5,
    publishedDate: '2026-12-16',
    popularityScore: 90,
    sourceType: 'curated',
    concept:
      'A garden-path sentence is a grammatically correct sentence that initially lures a reader into an incorrect syntactic parse, forcing an abrupt mental backtrack once the final words arrive.',
    deepExplanation:
      'Unlike software parsers that wait until the full stop before analysing structure, the human brain reads incrementally—assigning grammatical roles word by word in milliseconds. Psycholinguists such as Thomas Bever (1970) discovered that our parser favours the simplest, most frequent local interpretation (a heuristic known as “Minimal Attachment”).\n\nGarden-path sentences exploit that speed. Early words fit smoothly into an expected subject-verb-object blueprint, until a final verb crashes against our prediction. In that instant of friction, working memory halts, re-reads, and reclassifies an earlier noun as a verb or vice versa—revealing the brain’s silent syntactic machinery in real time.',
    interestingExample:
      'Read slowly: “The horse raced past the barn fell.” Almost everyone stumbles on “fell”. Our brain assumes “raced” is the main past-tense verb—when in fact it is a reduced relative clause: “The horse [that was] raced past the barn fell.” Another classic: “The complex houses married and single soldiers and their families.” Here “complex” is a noun, “houses” is the verb, and “married” is an adjective.',
    realWorldApplication:
      'Technical writers, legal scholars, and UX copywriters routinely eliminate unintentional garden paths by adding optional markers like “that”, commas, or clearer word order. What feels like “wordiness” (writing “The report that the auditor reviewed arrived”) actually spares the reader costly cognitive backtracking.',
    didYouKnow:
      'Eye-tracking studies confirm that when readers hit the disambiguating word of a garden-path sentence, pupil size measurably dilates and gaze jumps sharply backwards to the exact word where the syntax forked.',
    whyItMatters:
      'Garden-path sentences prove that reading is not passive absorption—it is active, real-time prediction. Knowing how the human parser stumbles instantly makes you a sharper, kinder writer.',
    epistemicNote:
      'Core empirical finding in psycholinguistics; competing theories debate whether the parser pursues one structure serially (Garden-Path Theory) or ranks multiple structures in parallel (Constraint-Based Models).',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'In the sentence “The horse raced past the barn fell”, what is the grammatical function of “raced”?',
        options: [
          'The main finite verb of the entire sentence.',
          'A past participle inside a reduced relative clause modifying “horse”.',
          'An adverb modifying “past”.',
          'A direct object of “fell”.',
        ],
        answer: 'A past participle inside a reduced relative clause modifying “horse”.',
        explanation:
          'Expanded, the sentence reads: “The horse [that was] raced past the barn fell.”',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Adding words like “that” in reduced relative clauses can eliminate garden-path confusion.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'Explicit complementisers signal clause boundaries early so the reader’s parser does not commit to the wrong structure.',
      },
      {
        type: 'fill_blank',
        prompt: 'Human sentence processing works ________, assigning grammatical structure word by word rather than waiting for the period.',
        options: [],
        answer: 'incrementally',
        explanation:
          'Incremental parsing enables rapid comprehension in real time, which is why temporary ambiguity creates the garden-path stumble.',
      },
    ],
    furtherExploration: [
      'Minimal Attachment Principle',
      'Late Closure in Syntax',
      'Reduced Relative Clauses',
      'Plain Language Editing',
    ],
    references: [
      'Bever, T. G. (1970). The Cognitive Basis for Linguistic Structures. Cognition and the Development of Language.',
      'Frazier, L., & Rayner, K. (1982). Making and Correcting Errors during Sentence Comprehension. Cognitive Psychology.',
    ],
  },
  {
    id: 'heteronyms',
    title: 'Heteronyms',
    categoryId: 'linguistics',
    subcategory: 'Phonetics & Phonology',
    isLinguistCorner: true,
    difficulty: 'foundational',
    pronunciation: '/ˈhɛtərənɪmz/',
    etymology: 'Greek heteros (“different”) + onoma (“name”)',
    readTimeMinutes: 4,
    publishedDate: '2026-12-15',
    popularityScore: 84,
    sourceType: 'curated',
    concept:
      'Heteronyms are pairs of words that share identical spelling yet differ in both pronunciation and meaning.',
    deepExplanation:
      'Because English borrows from Old English, Old Norse, Norman French, Latin, and Greek without regularly reforming its spelling, a single orthographic string can hide two distinct phonetic lives. A major subset of heteronyms displays what linguists call “initial-stress-derived nouns”: two-syllable words where stressing the first syllable yields a noun or adjective (REcord, PREsent, OBject, CONduct), while stressing the second syllable turns the exact same spelling into a verb (reCORD, preSENT, obJECT, conDUCT).',
    interestingExample:
      'Consider: “The bandage was wound (/waʊnd/) tightly around the wound (/wuːnd/).” Or “After a number (/ˈnʌmbər/) of injections, the jaw felt number (/ˈnʌmər/).” Without phonetic context, spelling leaves these words indistinguishable.',
    realWorldApplication:
      'Text-to-speech engines, screen readers, and automated news broadcasters rely on contextual machine-learning models to resolve heteronyms accurately—otherwise a financial report might misread “bass” (/beɪs/) as a fish (/bæs/). Speakers of English across Ghana, Britain, and North America also navigate heteronyms carefully when mastering formal elocution and broadcast journalism.',
    didYouKnow:
      'English contains over 150 noun-verb pairs distinguished purely by syllable stress shift (such as PROtest / proTEST and CONtract / conTRACT), a pattern that continues spreading gradually to newer loanwords.',
    whyItMatters:
      'Heteronyms illuminate English’s hidden musical architecture: syllable stress is not merely decoration or accent—it is grammar made audible.',
    epistemicNote:
      'Well-established phonological feature of modern English; exact pronunciation of specific pairs varies subtly across regional World Englishes.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'In standard English noun-verb stress pairs like “REcord / reCORD”, which syllable is typically stressed for the noun?',
        options: ['The first syllable', 'The second syllable', 'Both syllables equally', 'Neither syllable'],
        answer: 'The first syllable',
        explanation:
          'English systematically shifts stress toward the first syllable for nouns (CONduct, OBject, PREsent) and the second syllable for verbs (conDUCT, obJECT, preSENT).',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Homophones and heteronyms mean the exact same thing.',
        options: ['True', 'False'],
        answer: 'False',
        explanation:
          'Homophones share the same pronunciation (e.g., “pair” and “pear”), whereas heteronyms share spelling but have different pronunciations and meanings.',
      },
      {
        type: 'fill_blank',
        prompt: 'In English phonology, shifting ________ between syllables can turn a noun like “PERmit” into a verb “perMIT”.',
        options: [],
        answer: 'stress',
        explanation:
          'Lexical stress acts as a morphological signal differentiating word classes in English.',
      },
    ],
    furtherExploration: [
      'Homographs vs. Homophones',
      'Lexical Stress in World Englishes',
      'Suprasegmental Phonology',
    ],
    references: [
      'Roach, P. (2009). English Phonetics and Phonology. Cambridge University Press.',
      'Ladefoged, P., & Johnson, K. (2014). A Course in Phonetics. Cengage Learning.',
    ],
  },
  {
    id: 'gricean-implicature',
    title: 'Conversational Implicature',
    categoryId: 'linguistics',
    subcategory: 'Discourse Analysis',
    isLinguistCorner: true,
    difficulty: 'intermediate',
    pronunciation: '/ˌkɒnvərˈseɪʃənəl ˈɪmplɪkətʃʊər/',
    etymology: 'Developed by philosopher H. P. Grice in his 1967 William James Lectures',
    readTimeMinutes: 5,
    publishedDate: '2026-12-14',
    popularityScore: 87,
    sourceType: 'curated',
    concept:
      'Conversational implicature explains how speakers routinely communicate meanings far beyond the literal words they utter by relying on shared cooperative expectations.',
    deepExplanation:
      'If someone asks, “Did you finish all three chapters?” and you reply, “I finished the first one,” you never literally said you skipped chapters two and three—yet every listener instantly infers you did. Philosopher of language H. P. Grice argued that human dialogue rests on the Cooperative Principle, guided by four conversational maxims: Quantity (be as informative as needed), Quality (be truthful), Relation (be relevant), and Manner (be clear).\n\nWhen a speaker deliberately appears to violate—or “flout”—a maxim, listeners do not conclude the speaker is irrational. Instead, they search for the hidden intended meaning that restores cooperation. Sarcasm, polite refusals, and diplomatic understatement all run on this invisible machinery.',
    interestingExample:
      'A classic academic example from Grice: a professor writes a one-sentence recommendation letter for a philosophy job candidate: “Mr. X’s command of English is excellent, and his attendance at tutorials has been regular.” Literally, every word is praise. Yet by dramatically flouting the Maxim of Quantity, the letter unambiguously implies the candidate lacks philosophical talent.',
    realWorldApplication:
      'Cross-cultural pragmatics draws heavily on implicature. In Ghanaian English discourse, indirectness and proverb-layered replies frequently preserve social harmony and respect (“saving face”), allowing speakers to communicate refusal or disagreement gracefully without blunt confrontation. Understanding implicature elevates diplomacy, literary criticism, and everyday listening.',
    didYouKnow:
      'In Akan communicative etiquette, spokespeople (akyeame, often called linguists) historically mediate royal dialogue specifically to refine tone, proverb, and pragmatic implication—preventing raw speech from causing unnecessary offence.',
    whyItMatters:
      'Fluent communication is never merely about vocabulary size; it is about hearing the unsaid architecture between sentences.',
    epistemicNote:
      'Foundational theory in modern pragmatics; refined by later scholars such as Dan Sperber and Deirdre Wilson (Relevance Theory) and Penelope Brown & Stephen Levinson (Politeness Theory).',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'Which of Grice’s four maxims is deliberately flouted by an extremely brief recommendation letter that omits the candidate’s core skills?',
        options: ['Maxim of Quantity', 'Maxim of Quality', 'Maxim of Speed', 'Maxim of Rhyme'],
        answer: 'Maxim of Quantity',
        explanation:
          'Giving far less information than the situation expects flouts Quantity and invites the reader to infer an unstated reservation.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Conversational implicatures depend strictly on literal dictionary meaning alone.',
        options: ['True', 'False'],
        answer: 'False',
        explanation:
          'Implicatures arise from the interplay between literal wording, conversational context, and shared expectations of cooperation.',
      },
      {
        type: 'fill_blank',
        prompt: 'When a speaker blatantly breaks a Gricean maxim to hint at an extra meaning, linguists say they ________ the maxim.',
        options: [],
        answer: 'flout',
        explanation:
          'Flouting is intentional and overt, inviting the listener to infer a conversational implicature.',
      },
    ],
    furtherExploration: [
      'Relevance Theory (Sperber & Wilson)',
      'Politeness Theory & Face-Saving Acts',
      'The Role of the Okyeame in Akan Oratory',
    ],
    references: [
      'Grice, H. P. (1975). Logic and Conversation. Syntax and Semantics, Vol. 3.',
      'Levinson, S. C. (1983). Pragmatics. Cambridge University Press.',
      'Yankah, K. (1995). Speaking for the Chief: Okyeame and the Politics of Akan Royal Oratory. Indiana University Press.',
    ],
  },
  {
    id: 'mondegreens',
    title: 'Mondegreens',
    categoryId: 'linguistics',
    subcategory: 'Phonetics & Phonology',
    isLinguistCorner: true,
    difficulty: 'foundational',
    pronunciation: '/ˈmɒndɪɡriːnz/',
    etymology: 'Coined in 1954 by American writer Sylvia Wright',
    readTimeMinutes: 4,
    publishedDate: '2026-12-13',
    popularityScore: 86,
    sourceType: 'curated',
    concept:
      'A mondegreen is a misheard phrase—most famously from song lyrics, hymns, or rapid speech—where the ear re-segments continuous sound into completely different words.',
    deepExplanation:
      'Unlike written pages, natural speech has almost no blank spaces between words. Acoustic spectrograms reveal a continuous ribbon of vowels and consonants. To understand it, the brain constantly guesses where word boundaries fall—a process called lexical segmentation.\n\nWhen rhythmic music, unfamiliar accents, or poetic inversion obscure clear acoustic cues, our mind reaches for the highest-probability phrase in memory. The result is a mondegreen: a vivid illusion created when top-down expectation overrides bottom-up sound.',
    interestingExample:
      'In 1954, writer Sylvia Wright confessed that as a child hearing a Scottish ballad, she believed the lines “They hae slain the Earl o’ Moray / And laid him on the green” were actually about a tragic heroine named “Lady Mondegreen”. Modern listeners famously hear Jimi Hendrix’s “Excuse me while I kiss the sky” as “kiss this guy”.',
    realWorldApplication:
      'Speech-recognition engineering (automatic captioning and voice assistants) faces the exact same word-boundary ambiguity as the human ear. Psycholinguists study mondegreens to map how stress patterns and vowel reduction guide real-time listening across dialects.',
    didYouKnow:
      'A deliberate poetic play on continuous sound boundaries is called an oronym—for instance, “ice cream” and “I scream”, or “four candles” and “fork handles”.',
    whyItMatters:
      'Mondegreens remind us how remarkably agile human hearing truly is—and why listening is always an act of interpretation rather than pure tape-recording.',
    epistemicNote:
      'Widely documented phenomenon in acoustic phonetics and psycholinguistic speech perception.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'Why do mondegreens happen so easily in spoken language and singing?',
        options: [
          'Human speech is an acoustic stream without crisp blank pauses between most words.',
          'Songwriters secretly hide double meanings in every chorus.',
          'Consonants are impossible to hear inside music.',
          'Listeners ignore the melody completely.',
        ],
        answer: 'Human speech is an acoustic stream without crisp blank pauses between most words.',
        explanation:
          'Listeners must mentally segment continuous sound into words, so subtle cues can produce alternate word splits.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Sylvia Wright coined “mondegreen” from a misheard Scottish ballad line.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'She misheard “laid him on the green” as “Lady Mondegreen” and coined the term in Harper’s Magazine in 1954.',
      },
      {
        type: 'fill_blank',
        prompt: 'The cognitive process of slicing a continuous stream of speech into distinct words is called lexical ________.',
        options: [],
        answer: 'segmentation',
        explanation:
          'Lexical segmentation determines where one word ends and the next begins.',
      },
    ],
    furtherExploration: [
      'Oronyms & Homophonic Ambiguity',
      'The McGurk Effect (sight altering sound)',
      'Eggcorns vs. Mondegreens',
    ],
    references: [
      'Wright, S. (1954). The Death of Lady Mondegreen. Harper’s Magazine.',
      'Pinker, S. (1994). The Language Instinct. William Morrow.',
    ],
  },
  {
    id: 'ama-ata-aidoo-dilemma-of-a-ghost',
    title: 'Orality & Hybrid Voice in Ghanaian Drama',
    categoryId: 'literature',
    subcategory: 'Ghanaian Literature',
    isLinguistCorner: false,
    difficulty: 'intermediate',
    pronunciation: '',
    etymology: 'Rooted in Akan anansesɛm storytelling & modern African dramaturgy',
    readTimeMinutes: 5,
    publishedDate: '2026-12-12',
    popularityScore: 92,
    sourceType: 'curated',
    concept:
      'In modern Ghanaian theatre and prose—pioneered by Efua Sutherland and Ama Ata Aidoo—writers consciously bend English syntax, rhythm, and communal chorus structures to carry Akan oral storytelling traditions without losing global reach.',
    deepExplanation:
      'When African writers of the mid-twentieth century composed in English, they faced a delicate artistic question: could an inherited colonial language accurately capture indigenous cadence, humour, proverb, and communal memory? Rather than abandoning English or imitating British drawing-room prose, Ghanaian pioneers reshaped English from within.\n\nIn Ama Ata Aidoo’s landmark play The Dilemma of a Ghost (1965), she fuses the structural presence of two gossiping village women—functioning like a sharp, witty Greek chorus merged with Akan oral commentary—with layered proverbs and code-shifting registers. Similarly, Efua Sutherland’s concept of “Anansegoro” adapts the participatory dynamics of traditional Ananse storytelling (anansesɛm) for the contemporary stage.',
    interestingExample:
      'In The Dilemma of a Ghost, the opening prologue speaks with heightened poetic immediacy directly to the audience—inviting listeners into moral judgement rather than keeping them behind an invisible fourth wall. When characters switch between formal English, idiomatic Ghanaian speech, and proverb, the language itself mirrors the tension between tradition and diasporic modernity.',
    realWorldApplication:
      'This hybrid craft directly informs contemporary African literature, spoken-word poetry, screenwriting, and postcolonial literary theory. It demonstrates that writing well in English never requires erasing your home rhythm or cultural metaphor.',
    didYouKnow:
      'Efua Sutherland founded the Ghana Drama Studio in Accra in 1961, purposefully building an outdoor courtyard theatre modelled on traditional communal storytelling spaces rather than an enclosed European proscenium box.',
    whyItMatters:
      'Studying Ghanaian literary craft expands the map of world literature and illustrates how language becomes richer, sharper, and more musical when cultures converse through it.',
    epistemicNote:
      'Widely established scholarship in African and postcolonial literary criticism.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What traditional Ghanaian storytelling form inspired Efua Sutherland’s dramatic framework “Anansegoro”?',
        options: ['Anansesɛm (Ananse folk storytelling)', 'Highlife brass orchestration', 'Court heraldry', 'Kente weaving notation'],
        answer: 'Anansesɛm (Ananse folk storytelling)',
        explanation:
          'Sutherland adapted the communal, participatory structures of Ananse tales (anansesɛm) directly into modern staged theatre.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Ama Ata Aidoo’s The Dilemma of a Ghost was first staged in 1964 and published in 1965.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'Performed in Legon in 1964 and published in 1965, it remains one of the foundational plays of modern African theatre.',
      },
      {
        type: 'fill_blank',
        prompt: 'The literary technique of blending oral rhythms and local idioms into English is often called linguistic ________.',
        options: [],
        answer: 'hybridity',
        explanation:
          'Hybridity in postcolonial criticism describes creative fusion across languages and narrative traditions.',
      },
    ],
    furtherExploration: [
      'Ayi Kwei Armah’s Narrative Metaphor',
      'Kofi Awoonor and Ewe Dirge Poetry',
      'Ngũgĩ wa Thiong’o on Language and Literature',
    ],
    references: [
      'Aidoo, A. A. (1965). The Dilemma of a Ghost. Longman.',
      'Sutherland, E. T. (1975). The Marriage of Anansewa. Longman.',
      'Anyidoho, K., & Gibbs, J. (Eds.). (2000). FonTomFrom: Contemporary Ghanaian Literature, Theatre and Film. Rodopi.',
    ],
  },
  {
    id: 'default-mode-network',
    title: 'The Default Mode Network',
    categoryId: 'science',
    subcategory: 'Psychology & Neuroscience',
    isLinguistCorner: false,
    difficulty: 'intermediate',
    pronunciation: '',
    etymology: 'Named by neurologist Marcus Raichle in 2001',
    readTimeMinutes: 5,
    publishedDate: '2026-12-11',
    popularityScore: 93,
    sourceType: 'curated',
    concept:
      'The Default Mode Network (DMN) is an interconnected set of brain regions that grows remarkably active when your mind rests from focused external tasks—drifting into memory, empathy, imagination, and self-reflection.',
    deepExplanation:
      'For decades, neuroscientists assumed the brain idled quietly whenever people stopped solving math problems or answering prompts. When researcher Marcus Raichle and colleagues inspected brain imaging baselines in the late 1990s and 2001, they spotted the opposite: a coordinated web linking the medial prefrontal cortex, posterior cingulate cortex, and angular gyrus actually consumed substantial metabolic energy during quiet wakefulness.\n\nThis network acts like the mind’s internal editor and storyteller. It stitches past memories into a coherent sense of self, rehearses future conversations, imagines how another person might feel (theory of mind), and connects distant ideas during creative daydreaming.',
    interestingExample:
      'Think of how the sharpest solution to a stubborn writing problem often arrives not while staring intently at the screen, but during a calm morning walk or shower. Stepping back from focused executive control hands the baton back to the Default Mode Network, allowing looser associative links to surface.',
    realWorldApplication:
      'Creative educators, writers, and researchers deliberately alternate focused study blocks with genuine screen-free rest. Constant scrolling suppresses reflective DMN integration because rapid external cues hold attention permanently locked in task mode.',
    didYouKnow:
      'During rest, the brain still accounts for roughly 20% of the body’s total energy consumption—focused mental arithmetic adds only a surprisingly small extra spike of around 5% above baseline.',
    whyItMatters:
      'Understanding the DMN reframes quiet reflection from “wasted time” into an indispensable biological pillar of memory consolidation, empathy, and original thought.',
    epistemicNote:
      'Established neuroimaging finding; ongoing research investigates how DMN sub-networks interact with creative insight and mental health conditions.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'When does the Default Mode Network typically show elevated coordinated activity?',
        options: [
          'Only during deep dreamless sleep.',
          'During quiet, internally focused reflection, memory recall, and daydreaming.',
          'Exclusively while performing rapid arithmetic.',
          'Only when listening to loud background noise.',
        ],
        answer: 'During quiet, internally focused reflection, memory recall, and daydreaming.',
        explanation:
          'When external task demands pause, the DMN coordinates self-referential thought, imagination, and social reasoning.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Focused problem-solving consumes several times more total brain energy than quiet wakeful rest.',
        options: ['True', 'False'],
        answer: 'False',
        explanation:
          'Baseline metabolic demand is already very high; demanding external tasks add only a modest incremental rise.',
      },
      {
        type: 'fill_blank',
        prompt: 'The neurologist who introduced the term “default mode” in 2001 was Marcus ________.',
        options: [],
        answer: 'Raichle',
        explanation:
          'Marcus Raichle and colleagues published the landmark 2001 paper naming the default mode of brain function.',
      },
    ],
    furtherExploration: [
      'Theory of Mind & Social Cognition',
      'Spaced Retrieval & Memory Consolidation',
      'Attentional Blink & Cognitive Load',
    ],
    references: [
      'Raichle, M. E., et al. (2001). A Default Mode of Brain Function. Proceedings of the National Academy of Sciences (PNAS).',
      'Andrews-Hanna, J. R., Smallwood, J., & Spreng, R. N. (2014). The Default Network and Self-Generated Thought. Annals of the New York Academy of Sciences.',
    ],
  },
  {
    id: 'akan-goldweights-abrammuo',
    title: 'Akan Goldweights (Abrammuo)',
    categoryId: 'history',
    subcategory: 'Ghanaian History',
    isLinguistCorner: false,
    difficulty: 'intermediate',
    pronunciation: '/əˈbræmmuːɔː/',
    etymology: 'Twi abrammuo — cast brass weights used across West African gold dust trade',
    readTimeMinutes: 5,
    publishedDate: '2026-12-10',
    popularityScore: 94,
    sourceType: 'curated',
    concept:
      'Akan goldweights (abrammuo) were miniature lost-wax cast brass counterweights used across historic Ghana and Côte d’Ivoire that functioned simultaneously as a precise commercial measurement system and a visual library of proverbs.',
    deepExplanation:
      'Between roughly the fifteenth and nineteenth centuries, before minted European coins circulated widely in the interior, gold dust (sika futuro) served as the primary currency of Akan kingdoms such as Asante and Denkyira. To weigh gold dust fairly in marketplace disputes, artisans developed an extraordinarily sophisticated metrological system calibrated across dozens of graduated weight tiers.\n\nRemarkably, early geometric weights encode abstract mathematical proportions drawn partly from trans-Saharan Islamic ounce standards and indigenous ratios, while later figurative weights depict birds, drums, knots, mudfish, and stools—each visually invoking an Akan proverb (ɛbɛ) about justice, prudence, humility, or reciprocity.',
    interestingExample:
      'A weight shaped like two crocodiles joined at a single stomach (funtumfunafu denkyemfunafu) silently invokes the proverb: “Two crocodiles share one stomach, yet they fight over food.” Placed on the merchant’s scale, it reminded buyer and seller alike that fairness protects their shared prosperity.',
    realWorldApplication:
      'Historians of mathematics, economics, and semiotics study abrammuo as proof that complex metrology, monetary standardisation, and visual literacy flourished independently in West African statecraft and commerce long before colonial currency reforms.',
    didYouKnow:
      'Each Akan goldweight was cast through the lost-wax (cire perdue) method—meaning the clay mould was broken to retrieve the finished brass piece, making every surviving figurine completely one of a kind.',
    whyItMatters:
      'Abrammuo dissolve the false boundary between economics, art, and philosophy: an everyday weighing tool doubled as a portable archive of ethical wisdom.',
    epistemicNote:
      'Well-documented historical, ethnographic, and museum collections (notably at Manhyia Palace Museum, the National Museum of Ghana, and the British Museum).',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What primary dual function did Akan goldweights (abrammuo) serve?',
        options: [
          'They weighed gold dust for trade and encoded visual proverbs about ethics and society.',
          'They were used exclusively as royal crowns.',
          'They served solely as navigational compasses at sea.',
          'They replaced spoken languages in daily markets.',
        ],
        answer: 'They weighed gold dust for trade and encoded visual proverbs about ethics and society.',
        explanation:
          'Abrammuo united exact marketplace measurement with rich symbolic proverb communication.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: The lost-wax casting technique broke the clay mould after each casting, making every figurine unique.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'Because the original wax model melted away and the fired clay shell was cracked open to extract the brass, no two figurative weights were identical.',
      },
      {
        type: 'fill_blank',
        prompt: 'Traditional Akan goldweights were cast primarily from ________ using the lost-wax method.',
        options: [],
        answer: 'brass',
        explanation:
          'Brass (an alloy of copper and zinc) provided durability, corrosion resistance, and fine casting detail.',
      },
    ],
    furtherExploration: [
      'Adinkra Symbol Systems as Visual Epistemology',
      'Trans-Saharan Trade & West African Metrology',
      'Asante Oral Jurisprudence',
    ],
    references: [
      'Garrard, T. F. (1980). Akan Weights and the Gold Trade. Longman.',
      'McLeod, M. D. (1981). The Asante. British Museum Publications.',
      'Niangoran-Bouah, G. (1984). The Akan World of Gold Weights. Nouvelles Éditions Africaines.',
    ],
  },
  {
    id: 'chestertons-fence',
    title: 'Chesterton’s Fence',
    categoryId: 'philosophy',
    subcategory: 'Critical Thinking',
    isLinguistCorner: false,
    difficulty: 'foundational',
    pronunciation: '',
    etymology: 'Formulated by essayist G. K. Chesterton in The Thing (1929)',
    readTimeMinutes: 4,
    publishedDate: '2026-12-09',
    popularityScore: 91,
    sourceType: 'curated',
    concept:
      'Chesterton’s Fence is the principle of intellectual humility stating that you should never abolish a rule, institution, or convention until you thoroughly understand why it was originally built.',
    deepExplanation:
      'In his 1929 essay collection The Thing, G. K. Chesterton imagined a reformer walking down a rural road who abruptly encounters a fence blocking the path. Impatient, the reformer declares: “I don’t see the use of this; let us clear it away.” A wiser observer replies: “If you don’t see the use of it, I certainly won’t let you clear it away. Go away and think. Then, when you can come back and tell me that you do see the use of it, I may allow you to destroy it.”\n\nThe principle does not forbid reform or progress—it forbids blind reform. Traditions, grammar rules, civic customs, and technical safeguards often address invisible problems that occurred decades ago; removing them without grasping their history risks reviving the very failure they silently prevented.',
    interestingExample:
      'In software engineering, a developer often spots three awkward lines of legacy code that appear redundant and deletes them—only to break a rare payment edge case discovered four years earlier. In language and law, archaic phrasing sometimes persists precisely because simpler wording previously created costly disputes.',
    realWorldApplication:
      'Apply Chesterton’s Fence whenever restructuring a team, revising an educational curriculum, deleting legacy policies, or dismissing a cultural practice. Understand its original problem first; only then judge whether that problem still exists.',
    didYouKnow:
      'Chesterton’s original essay was titled “The Drift from Domesticity” inside his 1929 book The Thing: Why I Am a Catholic—demonstrating how a vivid metaphor can migrate far beyond its original debate into engineering, economics, and design.',
    whyItMatters:
      'It balances curiosity and boldness with disciplined respect for unseen history—turning impulsive critics into thoughtful problem-solvers.',
    epistemicNote:
      'Normative heuristic for critical thinking and systems design rather than an empirical scientific law.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What does Chesterton’s Fence advise before removing an established rule or practice?',
        options: [
          'Keep every rule permanently without ever questioning it.',
          'First understand the original reason the rule was put in place.',
          'Remove it immediately to see if anything breaks.',
          'Replace it with whatever is newest globally.',
        ],
        answer: 'First understand the original reason the rule was put in place.',
        explanation:
          'Chesterton encourages understanding the purpose of an existing structure before deciding whether it deserves reform or removal.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Chesterton’s Fence argues that outdated rules can never be changed.',
        options: ['True', 'False'],
        answer: 'False',
        explanation:
          'It explicitly allows dismantling the fence—but only after understanding why it was originally built.',
      },
      {
        type: 'fill_blank',
        prompt: 'Chesterton’s principle urges intellectual ________ before dismantling unfamiliar traditions or safeguards.',
        options: [],
        answer: 'humility',
        explanation:
          'Intellectual humility reminds reformers that unseen historical reasons may matter.',
      },
    ],
    furtherExploration: [
      'Second-Order Thinking',
      'Lindy Effect',
      'Path Dependence in Institutions',
    ],
    references: [
      'Chesterton, G. K. (1929). The Thing. Sheed & Ward.',
    ],
  },
  {
    id: 'goodharts-law',
    title: 'Goodhart’s Law',
    categoryId: 'economics',
    subcategory: 'Economic Theories',
    isLinguistCorner: false,
    difficulty: 'intermediate',
    pronunciation: '/ˈɡʊdhɑːrts lɔː/',
    etymology: 'Charles Goodhart (1975); concise aphorism by Marilyn Strathern (1997)',
    readTimeMinutes: 4,
    publishedDate: '2026-12-08',
    popularityScore: 90,
    sourceType: 'curated',
    concept:
      'Goodhart’s Law states: “When a measure becomes a target, it ceases to be a good measure.” Once people are rewarded strictly on a single metric, behaviour shifts to optimise the metric rather than the underlying goal.',
    deepExplanation:
      'In 1975, British economist Charles Goodhart observed that whenever central banks tried to control inflation by targeting one narrow statistical indicator of the money supply, the historical relationship between that indicator and actual economic health collapsed. Anthropologist Marilyn Strathern later distilled his insight into the famous crisp sentence used across universities, hospitals, and technology firms today.\n\nMetrics are snapshots of complex reality—helpful proxies while nobody games them. Turn a proxy into a high-stakes target, however, and human ingenuity predictsably steers effort toward boosting the number itself, often hollowing out the genuine mission.',
    interestingExample:
      'If a school rewards teachers solely on standardised pass rates, instruction may narrow to rehearsing exam patterns rather than cultivating curiosity and writing mastery. If a software team pays bonuses per line of code written, bloated code replaces crisp elegance.',
    realWorldApplication:
      'Wise leaders pair quantitative metrics with qualitative judgement and balanced indicators—measuring not just speed, clicks, or test averages, but lasting comprehension, customer trust, and real-world durability.',
    didYouKnow:
      'A closely related principle known as Campbell’s Law (1979) reached the same conclusion independently in social psychology and educational assessment three years after Goodhart’s paper.',
    whyItMatters:
      'Learning to spot Goodhart’s Law protects you from chasing empty numbers—whether exam cramming, social media follower counts, or misleading workplace dashboards.',
    epistemicNote:
      'Widely validated observational principle across economics, organisational sociology, education policy, and AI alignment research.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What happens according to Goodhart’s Law when a measurement becomes a high-stakes target?',
        options: [
          'The measurement becomes permanently more accurate.',
          'People optimise for the metric itself, distorting the underlying goal.',
          'All other metrics automatically improve alongside it.',
          'The original data disappears completely.',
        ],
        answer: 'People optimise for the metric itself, distorting the underlying goal.',
        explanation:
          'When incentives attach directly to a proxy metric, behaviour adapts to game the proxy rather than fulfill the true mission.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: Economist Charles Goodhart originally observed this effect in monetary policy.',
        options: ['True', 'False'],
        answer: 'True',
        explanation:
          'Goodhart introduced the observation in 1975 regarding UK central bank monetary targeting.',
      },
      {
        type: 'fill_blank',
        prompt: '“When a measure becomes a ________, it ceases to be a good measure.”',
        options: [],
        answer: 'target',
        explanation:
          'Marilyn Strathern’s 1997 formulation captured Goodhart’s insight in this classic aphorism.',
      },
    ],
    furtherExploration: [
      'Campbell’s Law in Education',
      'Cobra Effect (Perverse Incentives)',
      'Reward Hacking in Machine Learning',
    ],
    references: [
      'Goodhart, C. A. E. (1975). Problems of Monetary Management: The U.K. Experience. Reserve Bank of Australia.',
      'Strathern, M. (1997). “Improving Ratings”: Audit in the British University System. European Review.',
    ],
  },
  {
    id: 'kuleshov-effect',
    title: 'The Kuleshov Effect',
    categoryId: 'arts',
    subcategory: 'Film',
    isLinguistCorner: false,
    difficulty: 'foundational',
    pronunciation: '/kuːˈlɛʃɒf ɪˈfɛkt/',
    etymology: 'Named after Soviet filmmaker and theorist Lev Kuleshov (c. 1918–1920s)',
    readTimeMinutes: 4,
    publishedDate: '2026-12-07',
    popularityScore: 89,
    sourceType: 'curated',
    concept:
      'The Kuleshov Effect is the cinematic phenomenon in which viewers derive markedly more emotional meaning from two sequential shots edited together than from either shot viewed in isolation.',
    deepExplanation:
      'Around the early 1920s, Russian filmmaker Lev Kuleshov ran a strikingly simple montage experiment. He intercut the exact same neutral, expressionless close-up of actor Ivan Mozzhukhin with three different shots: a bowl of soup, a child in a coffin, and a woman resting on a divan. Audiences praised the actor’s subtle “performance”—marvelling at his hunger, grief, and desire—even though the footage of his face had never changed by a single frame.\n\nJust like words in syntax or sentences in discourse, cinematic images absorb meaning from juxtaposition. The viewer’s mind effortlessly supplies the invisible emotional bridge between Shot A and Shot B.',
    interestingExample:
      'If a film shows a woman looking gently off-screen, then cuts to a peaceful sleeping infant, we see tenderness. Cut from the exact same gaze to a dark open doorway, and we see dread. Nothing altered in the actor’s eyes—only the context adjacent to them.',
    realWorldApplication:
      'Photojournalists, documentary editors, social-media storytellers, and advertisers harness this effect constantly. Sequencing two photographs side by side can imply cause, guilt, or warmth without stating a single word.',
    didYouKnow:
      'Alfred Hitchcock famously explained the Kuleshov Effect in interviews using a smiling man, a mother with a child, and a beach scene—calling the technique “pure cinema”.',
    whyItMatters:
      'In both film and language, meaning lives in the seam between parts. Recognising the Kuleshov Effect makes you a much sharper reader of visual media.',
    epistemicNote:
      'Foundational concept in film theory; modern empirical replications show subtle nuanced effects depending on facial expression baseline and audience framing.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What did Lev Kuleshov’s classic montage experiment demonstrate?',
        options: [
          'Sound effects completely determine what viewers remember.',
          'Viewers project different emotions onto an identical face depending on the adjacent shot.',
          'Black-and-white film always conveys sadness.',
          'Close-up shots prevent audiences from noticing editing.',
        ],
        answer: 'Viewers project different emotions onto an identical face depending on the adjacent shot.',
        explanation:
          'Editing juxtaposition prompts viewers to infer internal emotion from context.',
      },
      {
        type: 'true_false',
        prompt: 'True or False: In the original Kuleshov demonstration, the actor filmed three entirely separate facial expressions.',
        options: ['True', 'False'],
        answer: 'False',
        explanation:
          'The identical expressionless take of Ivan Mozzhukhin was spliced beside three distinct context shots.',
      },
      {
        type: 'fill_blank',
        prompt: 'The Kuleshov Effect demonstrates how cinematic meaning emerges through ________ (the sequencing of shots).',
        options: [],
        answer: 'montage',
        explanation:
          'Montage—purposeful editing juxtaposition—creates meaning beyond individual frames.',
      },
    ],
    furtherExploration: [
      'Juxtaposition in Poetry & Prose',
      'Discourse Coherence in Visual Storytelling',
      'Framing Effect in Psychology',
    ],
    references: [
      'Kuleshov, L. (1974). Kuleshov on Film (R. Levaco, Ed. & Trans.). University of California Press.',
      'Barratt, D., et al. (2016). Does the Kuleshov Effect Really Exist? Empirical Studies of the Arts.',
    ],
  },
];

function getDayNumberFromIso(dateIso: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return Math.floor(Date.UTC(year, month, day) / 86_400_000);
  }
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodaysDiscovery(
  allDiscoveries: Discovery[],
  preferredCategories: string[] = [],
  dateIso: string = getLocalIsoDate()
): Discovery {
  if (allDiscoveries.length === 0) return SEED_DISCOVERIES[0];

  // Keep pool order deterministic regardless of save/sort state
  const sorted = [...allDiscoveries].sort((a, b) => a.id.localeCompare(b.id));
  const dayNumber = Math.abs(getDayNumberFromIso(dateIso));

  const linguistPool = sorted.filter((d) => d.isLinguistCorner);
  const nonLinguistPool = sorted.filter((d) => !d.isLinguistCorner);

  const hasPrefs = preferredCategories.length > 0;
  const wantsLinguistics = !hasPrefs || preferredCategories.includes('linguistics');
  const preferredOtherPool = hasPrefs
    ? nonLinguistPool.filter((d) => preferredCategories.includes(d.categoryId))
    : nonLinguistPool;
  const otherPool = preferredOtherPool.length > 0 ? preferredOtherPool : nonLinguistPool;

  // If the user explicitly excluded linguistics, rotate through their preferred discoveries
  if (!wantsLinguistics) {
    const preferredPool = sorted.filter((d) => preferredCategories.includes(d.categoryId));
    const pool = preferredPool.length > 0 ? preferredPool : sorted;
    return pool[dayNumber % pool.length];
  }

  // Prioritize The Linguist's Corner (2 out of every 3 days) while rotating cleanly across all disciplines
  if (linguistPool.length > 0 && otherPool.length > 0) {
    const slot = dayNumber % 3;
    if (slot === 2) {
      const otherIndex = Math.floor(dayNumber / 3) % otherPool.length;
      return otherPool[otherIndex];
    }
    const linguistIndex = (Math.floor(dayNumber / 3) * 2 + slot) % linguistPool.length;
    return linguistPool[linguistIndex];
  }

  return sorted[dayNumber % sorted.length];
}
