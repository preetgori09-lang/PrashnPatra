import type { CurriculumEntry } from './types';

export const NCERT_CURRICULUM: CurriculumEntry[] = [
  // ==================== CLASSES 1–2 (NCERT NCF 2026–27) ====================
  {
    board: 'CBSE',
    classRange: [1, 2],
    subject: 'english',
    textbooks: ['Mridang (NCERT)'],
    chapters: [
      { id: 'nc12-eng-1', number: 'Unit 1', title: 'My Family and Me (Two Little Hands / Picture Time)', keywords: ['family', 'greeting', 'body', 'rhymes'], pyqFrequency: 'high' },
      { id: 'nc12-eng-2', number: 'Unit 2', title: 'Life Around Us (Greetings, Hop a Little, Animals)', keywords: ['animals', 'action', 'words', 'counting'], pyqFrequency: 'high' },
      { id: 'nc12-eng-3', number: 'Unit 3', title: 'Food & Seasons (A Farm, Fun with Pictures, The Food We Eat)', keywords: ['food', 'fruits', 'vegetables', 'farm'], pyqFrequency: 'medium' },
      { id: 'nc12-eng-4', number: 'Unit 4', title: 'Seasons & Sharing (The Cap-seller and the Monkeys)', keywords: ['story', 'opposites', 'vowels', 'nouns'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [1, 2],
    subject: 'hindi',
    textbooks: ['Sarangi / सारंगी (NCERT)'],
    chapters: [
      { id: 'nc12-hin-1', number: 'पाठ 1', title: 'मीना का परिवार और दादा-दादी (स्वर व व्यंजन पहचान)', keywords: ['परिवार', 'स्वर', 'व्यंजन', 'मात्रा'], pyqFrequency: 'high' },
      { id: 'nc12-hin-2', number: 'पाठ 2', title: 'रीना का दिन व रानी भी (मात्रा ज्ञान व सरल शब्द)', keywords: ['मात्रा', 'शब्द', 'संज्ञा'], pyqFrequency: 'high' },
      { id: 'nc12-hin-3', number: 'पाठ 3', title: 'मिठाई और चार दिशाएँ (विलोम व लिंग पहचान)', keywords: ['विलोम', 'लिंग', 'रंग', 'गिनती'], pyqFrequency: 'medium' },
      { id: 'nc12-hin-4', number: 'पाठ 4', title: 'बूँद व हाथी साइकिल चला रहा था (चित्र वर्णन)', keywords: ['कहानी', 'चित्र', 'वाक्य'], pyqFrequency: 'medium' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [1, 2],
    subject: 'mathematics',
    textbooks: ['Joyful Mathematics (NCERT)'],
    chapters: [
      { id: 'nc12-mat-1', number: 'Ch 1–2', title: 'Finding the Furry Cat! & Shapes Around Us', keywords: ['pre-number', 'shapes', 'circle', 'triangle', 'tall', 'short'], pyqFrequency: 'high' },
      { id: 'nc12-mat-2', number: 'Ch 3–4', title: 'Mango Treat & Making 10 (Numbers 1 to 100)', keywords: ['counting', 'place value', 'tens', 'ones', 'before', 'after'], pyqFrequency: 'high' },
      { id: 'nc12-mat-3', number: 'Ch 5–7', title: 'Addition, Subtraction & Lina’s Family (Measurement)', keywords: ['addition', 'subtraction', 'length', 'weight', 'time'], pyqFrequency: 'high' },
      { id: 'nc12-mat-4', number: 'Ch 8–11', title: 'Counting in Groups, Multiplication Readiness & Money', keywords: ['money', 'rupees', 'coins', 'patterns', 'skip counting'], pyqFrequency: 'medium' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [1, 5],
    subject: 'evs',
    textbooks: ['Our Wondrous World (NCERT)', 'Looking Around (NCERT)'],
    chapters: [
      { id: 'nc-evs-1', number: 'Unit 1', title: 'Our Families, Neighbourhood & Living Things', keywords: ['family', 'plants', 'animals', 'shelter', 'living'], pyqFrequency: 'high' },
      { id: 'nc-evs-2', number: 'Unit 2', title: 'Water, Food, Nutrition & Good Habits', keywords: ['water', 'food', 'balanced diet', 'hygiene', 'digestion'], pyqFrequency: 'high' },
      { id: 'nc-evs-3', number: 'Unit 3', title: 'Green Friends: Plants, Leaves, Seeds & Soil', keywords: ['leaves', 'germination', 'roots', 'chlorophyll', 'soil'], pyqFrequency: 'high' },
      { id: 'nc-evs-4', number: 'Unit 4', title: 'Air, Weather, Travel & Community Helpers', keywords: ['air', 'wind', 'transport', 'seasons', 'safety'], pyqFrequency: 'medium' },
    ],
  },

  // ==================== CLASSES 3–5 (NCERT NEW EDITION) ====================
  {
    board: 'CBSE',
    classRange: [3, 5],
    subject: 'english',
    textbooks: ['Santoor (NCERT)'],
    chapters: [
      { id: 'nc35-eng-1', number: 'Unit 1', title: 'Fun with Friends (Colours, Badal and Moti)', keywords: ['nouns', 'pronouns', 'friendship', 'adjectives'], pyqFrequency: 'high' },
      { id: 'nc35-eng-2', number: 'Unit 2', title: 'Toys and Games (Talking Toys, Paper Boats)', keywords: ['verbs', 'tenses', 'prepositions', 'toys'], pyqFrequency: 'high' },
      { id: 'nc35-eng-3', number: 'Unit 3', title: 'Good Food & Health (The Big Laddoo, Thank God)', keywords: ['unseen passage', 'food', 'punctuation', 'antonyms'], pyqFrequency: 'high' },
      { id: 'nc35-eng-4', number: 'Unit 4', title: 'The Sky & Nature (Night, Chanda Mama Counts the Stars)', keywords: ['paragraph writing', 'notice', 'singular', 'plural'], pyqFrequency: 'medium' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [3, 5],
    subject: 'hindi',
    textbooks: ['Veena / वीणा (NCERT)', 'Rimjhim / रिमझिम'],
    chapters: [
      { id: 'nc35-hin-1', number: 'पाठ 1–3', title: 'सीखो, चींटी और कितने पैर (संज्ञा व सर्वनाम)', keywords: ['संज्ञा', 'सर्वनाम', 'पर्यायवाची', 'कविता'], pyqFrequency: 'high' },
      { id: 'nc35-hin-2', number: 'पाठ 4–6', title: 'बया हमारी चिड़िया रानी, आम का पेड़ व बीरबल की खिचड़ी', keywords: ['विशेषण', 'क्रिया', 'मुहावरे'], pyqFrequency: 'high' },
      { id: 'nc35-hin-3', number: 'पाठ 7–9', title: 'मित्र को पत्र, चतुर गीदड़ व प्रकृति के रंग', keywords: ['पत्र लेखन', 'विलोम', 'वचन', 'काल'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [3, 5],
    subject: 'mathematics',
    textbooks: ['Maths Mela (NCERT)'],
    chapters: [
      { id: 'nc35-mat-1', number: 'Ch 1–3', title: 'What’s in a Name?, Toy Joy & Double Century', keywords: ['place value', 'hundreds', '3-digit', 'shapes'], pyqFrequency: 'high' },
      { id: 'nc35-mat-2', number: 'Ch 4–6', title: 'Vacation with My Nani Maa & Fun with Shapes', keywords: ['addition', 'subtraction', 'angles', 'perimeter', 'symmetry'], pyqFrequency: 'high' },
      { id: 'nc35-mat-3', number: 'Ch 7–10', title: 'Raksha Bandhan (Multiplication), Fair Share (Fractions) & Time', keywords: ['multiplication', 'division', 'fractions', 'clock', 'time', 'area'], pyqFrequency: 'high' },
      { id: 'nc35-mat-4', number: 'Ch 11–14', title: 'Filling and Lifting (Capacity), Give and Take & Data Handling', keywords: ['litre', 'kilogram', 'pictograph', 'money', 'decimals'], pyqFrequency: 'medium' },
    ],
  },

  // ==================== CLASSES 6–8 (NCERT NCF 2026–27) ====================
  {
    board: 'CBSE',
    classRange: [6, 8],
    subject: 'english',
    textbooks: ['Poorvi (NCERT)'],
    chapters: [
      { id: 'nc68-eng-1', number: 'Unit 1', title: 'Fables & Folk Tales (A Bottle of Dew, The Raven and the Fox)', keywords: ['tenses', 'active', 'passive', 'determiners', 'comprehension'], pyqFrequency: 'high' },
      { id: 'nc68-eng-2', number: 'Unit 2', title: 'Friendship (The Unlikely Best Friends, A Friend’s Prayer)', keywords: ['letter', 'notice', 'clauses', 'modals'], pyqFrequency: 'high' },
      { id: 'nc68-eng-3', number: 'Unit 3', title: 'Nurturing Nature (Neem Baba, What a Bird Thought)', keywords: ['nature', 'adjectives', 'reported speech', 'dialogue'], pyqFrequency: 'high' },
      { id: 'nc68-eng-4', number: 'Unit 4', title: 'Sports & Culture (Change of Heart, The Winner, Yoga)', keywords: ['paragraph', 'voice', 'idioms', 'poetry'], pyqFrequency: 'medium' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [6, 8],
    subject: 'hindi',
    textbooks: ['Malhar / मल्हार (NCERT)', 'Vasant / वसंत'],
    chapters: [
      { id: 'nc68-hin-1', number: 'पाठ 1–3', title: 'मातृभूमि, गोल (मेजर ध्यानचंद) व पहली बूँद', keywords: ['संज्ञा', 'सर्वनाम', 'विशेषण', 'पर्यायवाची'], pyqFrequency: 'high' },
      { id: 'nc68-hin-2', number: 'पाठ 4–6', title: 'हार की जीत, रहीम के दोहे व मेरी माँ', keywords: ['दोहे', 'मुहावरे', 'संधि', 'समास'], pyqFrequency: 'high' },
      { id: 'nc68-hin-3', number: 'पाठ 7–10', title: 'जलाते चलो, सत्रिया नृत्य, परीक्षा व चेतक की वीरता', keywords: ['पत्र लेखन', 'अनुच्छेद', 'क्रिया', 'कारक'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [6, 8],
    subject: 'sanskrit',
    textbooks: ['Deepakam / दीपकम् (NCERT)', 'Ruchira / रुचिरा'],
    chapters: [
      { id: 'nc68-skt-1', number: 'पाठ 1–3', title: 'वयं वर्णमाला पठामः, एषः कः? व अहं च त्वं च (शब्दरूप)', keywords: ['संस्कृत', 'धातु', 'लट् लकार', 'विभक्ति', 'प्रत्यय'], pyqFrequency: 'high' },
      { id: 'nc68-skt-2', number: 'पाठ 4–6', title: 'अहं प्रातः उत्तिष्ठामि, शूराः वयं धीराः व सः एव महान् कलाकारः', keywords: ['संधि', 'संख्या', 'सुभाषितानि', 'अव्यय'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [6, 8],
    subject: 'mathematics',
    textbooks: ['Ganita Prakash (NCERT)'],
    chapters: [
      { id: 'nc68-mat-1', number: 'Ch 1–3', title: 'Patterns in Mathematics, Lines and Angles & Number Play', keywords: ['angles', 'triangles', 'integers', 'ratio', 'percentage'], pyqFrequency: 'high' },
      { id: 'nc68-mat-2', number: 'Ch 4–6', title: 'Data Handling, Prime Time (HCF/LCM) & Perimeter and Area', keywords: ['area', 'perimeter', 'rectangle', 'factors', 'bar graph'], pyqFrequency: 'high' },
      { id: 'nc68-mat-3', number: 'Ch 7–10', title: 'Fractions, Simple Equations, Algebraic Expressions & Exponents', keywords: ['equation', 'algebra', 'fraction', 'exponent', 'profit', 'loss'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [6, 8],
    subject: 'science',
    textbooks: ['Curiosity (NCERT)'],
    chapters: [
      { id: 'nc68-sci-1', number: 'Ch 1–3', title: 'Nutrition in Plants, Mindful Eating & Matter / Separation', keywords: ['photosynthesis', 'chlorophyll', 'oxygen', 'carbohydrates', 'stomata'], pyqFrequency: 'high' },
      { id: 'nc68-sci-2', number: 'Ch 4–6', title: 'Heat, Acids, Bases & Salts, Physical and Chemical Changes', keywords: ['heat', 'acid', 'litmus', 'neutralisation', 'rusting', 'temperature'], pyqFrequency: 'high' },
      { id: 'nc68-sci-3', number: 'Ch 7–10', title: 'Respiration, Transportation in Organisms, Motion & Electric Current', keywords: ['respiration', 'heart', 'xylem', 'circuit', 'light', 'magnet'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [6, 8],
    subject: 'social_science',
    textbooks: ['Exploring Society: India and Beyond (NCERT)'],
    chapters: [
      { id: 'nc68-sst-1', number: 'Theme A', title: 'Locating Places on the Earth & Landforms and Life', keywords: ['latitudes', 'longitudes', 'earth', 'crust', 'rocks', 'atmosphere'], pyqFrequency: 'high' },
      { id: 'nc68-sst-2', number: 'Theme B–C', title: 'Beginnings of Indian Civilisation & India’s Cultural Roots', keywords: ['harappa', 'indus', 'vedas', 'maurya', 'mughal', 'history'], pyqFrequency: 'high' },
      { id: 'nc68-sst-3', number: 'Theme D–E', title: 'Grassroots Democracy, Panchayati Raj & Economic Activities', keywords: ['democracy', 'constitution', 'panchayat', 'fundamental rights', 'government'], pyqFrequency: 'high' },
    ],
  },

  // ==================== CLASSES 9–10 (CBSE / NCERT BOARD) ====================
  {
    board: 'CBSE',
    classRange: [9, 10],
    subject: 'english',
    textbooks: ['Beehive & Moments (Class IX NCERT)', 'First Flight & Footprints Without Feet (Class X NCERT)'],
    chapters: [
      { id: 'nc910-eng-1', number: 'Prose 1–3', title: 'A Letter to God / The Fun They Had, Nelson Mandela & Two Stories About Flying', keywords: ['mandela', 'lencho', 'comprehension', 'character'], pyqFrequency: 'high' },
      { id: 'nc910-eng-2', number: 'Poetry 1–4', title: 'Dust of Snow, Fire and Ice, A Tiger in the Zoo & The Ball Poem', keywords: ['poetic device', 'metaphor', 'alliteration', 'frost'], pyqFrequency: 'high' },
      { id: 'nc910-eng-3', number: 'Grammar & Writing', title: 'Tenses, Modals, Reported Speech, Analytical Paragraph & Formal Letter', keywords: ['tenses', 'passive', 'letter', 'reported speech', 'determiners'], pyqFrequency: 'high' },
      { id: 'nc910-eng-4', number: 'Supplementary', title: 'A Triumph of Surgery, The Thief’s Story & Bholi', keywords: ['tricki', 'hari singh', 'bholi', 'theme'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [9, 10],
    subject: 'hindi',
    textbooks: ['Kshitij & Kritika (NCERT)', 'Sparsh & Sanchayan (NCERT)'],
    chapters: [
      { id: 'nc910-hin-1', number: 'गद्य खंड', title: 'नेताजी का चश्मा, बालगोबिन भगत व लखनवी अंदाज़', keywords: ['गद्य', 'चरित्र', 'संदेश'], pyqFrequency: 'high' },
      { id: 'nc910-hin-2', number: 'काव्य खंड', title: 'सूरदास के पद, राम-लक्ष्मण-परशुराम संवाद व उत्साह / अट नहीं रही', keywords: ['पद्यांश', 'अलंकार', 'काव्य', 'सूरदास', 'तुलसीदास'], pyqFrequency: 'high' },
      { id: 'nc910-hin-3', number: 'व्याकरण', title: 'रचना के आधार पर वाक्य भेद, वाच्य, पद परिचय व अलंकार', keywords: ['वाक्य', 'वाच्य', 'अलंकार', 'समास', 'पत्र', 'अनुच्छेद'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [9, 10],
    subject: 'mathematics',
    textbooks: ['Mathematics (NCERT Class IX / X)'],
    chapters: [
      { id: 'nc910-mat-1', number: 'Ch 1–3', title: 'Real Numbers, Polynomials & Pair of Linear Equations in Two Variables', keywords: ['real numbers', 'polynomial', 'quadratic', 'linear equation', 'hcf', 'lcm'], pyqFrequency: 'high' },
      { id: 'nc910-mat-2', number: 'Ch 4–6', title: 'Quadratic Equations, Arithmetic Progressions & Triangles', keywords: ['quadratic', 'ap', 'progression', 'triangle', 'similarity', 'pythagoras'], pyqFrequency: 'high' },
      { id: 'nc910-mat-3', number: 'Ch 7–9', title: 'Coordinate Geometry, Introduction to Trigonometry & Applications', keywords: ['trigonometry', 'sin', 'cos', 'coordinate', 'distance', 'height'], pyqFrequency: 'high' },
      { id: 'nc910-mat-4', number: 'Ch 10–14', title: 'Circles, Surface Areas & Volumes, Statistics and Probability', keywords: ['circle', 'tangent', 'volume', 'mean', 'median', 'probability'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [9, 10],
    subject: 'science',
    textbooks: ['Science (NCERT Class IX / X)'],
    chapters: [
      { id: 'nc910-sci-1', number: 'Chemistry', title: 'Chemical Reactions & Equations, Acids Bases & Salts, Metals & Carbon Compounds', keywords: ['chemical reaction', 'acid', 'base', 'salt', 'carbon', 'ph', 'oxidation'], pyqFrequency: 'high' },
      { id: 'nc910-sci-2', number: 'Biology', title: 'Life Processes, Control & Coordination, Heredity & Our Environment', keywords: ['photosynthesis', 'respiration', 'nephron', 'mendel', 'heredity', 'ecosystem'], pyqFrequency: 'high' },
      { id: 'nc910-sci-3', number: 'Physics', title: 'Light: Reflection & Refraction, Human Eye, Electricity & Magnetic Effects', keywords: ['ohm', 'resistance', 'lens', 'mirror', 'refraction', 'magnetic', 'power'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [9, 10],
    subject: 'social_science',
    textbooks: [
      'India and the Contemporary World (History)',
      'Contemporary India (Geography)',
      'Democratic Politics (Civics)',
      'Understanding Economic Development (Economics)',
    ],
    chapters: [
      { id: 'nc910-sst-1', number: 'History', title: 'Rise of Nationalism in Europe, Nationalism in India & Print Culture', keywords: ['nationalism', 'gandhi', 'civil disobedience', 'non-cooperation', 'print'], pyqFrequency: 'high' },
      { id: 'nc910-sst-2', number: 'Geography', title: 'Resources & Development, Agriculture, Minerals & Manufacturing Industries', keywords: ['soil', 'resources', 'agriculture', 'crops', 'minerals', 'dam'], pyqFrequency: 'high' },
      { id: 'nc910-sst-3', number: 'Civics', title: 'Power Sharing, Federalism, Political Parties & Outcomes of Democracy', keywords: ['federalism', 'power sharing', 'democracy', 'constitution', 'election'], pyqFrequency: 'high' },
      { id: 'nc910-sst-4', number: 'Economics', title: 'Development, Sectors of Indian Economy, Money & Credit, Globalisation', keywords: ['gdp', 'credit', 'rbi', 'globalisation', 'primary', 'tertiary'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [9, 12],
    subject: 'economics',
    textbooks: [
      'Understanding Economic Development (IX–X)',
      'Statistics for Economics & Introductory Microeconomics (XI)',
      'Introductory Macroeconomics & Indian Economic Development (XII)',
    ],
    chapters: [
      { id: 'nc1112-eco-1', number: 'Micro / XI', title: 'Consumer Equilibrium, Demand, Supply, Production & Cost Curves', keywords: ['demand', 'utility', 'elasticity', 'mrs', 'marginal cost', 'supply'], pyqFrequency: 'high' },
      { id: 'nc1112-eco-2', number: 'Macro 1', title: 'National Income and Related Aggregates (GDP, GNP, Value Added)', keywords: ['national income', 'gdp', 'nnp', 'nfia', 'depreciation', 'value added'], pyqFrequency: 'high' },
      { id: 'nc1112-eco-3', number: 'Macro 2', title: 'Money & Banking, Determination of Income & Employment (MPC/Multiplier)', keywords: ['money', 'rbi', 'repo', 'lrr', 'multiplier', 'mpc', 'aggregate demand'], pyqFrequency: 'high' },
      { id: 'nc1112-eco-4', number: 'Macro 3', title: 'Government Budget and Balance of Payments (BoP)', keywords: ['budget', 'fiscal deficit', 'revenue', 'capital', 'bop', 'exchange rate'], pyqFrequency: 'high' },
      { id: 'nc1112-eco-5', number: 'IED / XII', title: 'Indian Economic Development (1950–1990, LPG Reforms, Human Capital & Environment)', keywords: ['lpg', 'five year plan', 'sustainable', 'rural', 'employment'], pyqFrequency: 'high' },
    ],
  },

  // ==================== CLASSES 11–12 SCIENCE, COMMERCE, HUMANITIES ====================
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'english',
    textbooks: ['Hornbill & Snapshots (Class XI NCERT)', 'Flamingo & Vistas (Class XII NCERT)'],
    chapters: [
      { id: 'nc1112-eng-1', number: 'Reading', title: 'Unseen Factual/Discursive Passages & Case-Based Comprehension', keywords: ['comprehension', 'inference', 'tone', 'vocabulary'], pyqFrequency: 'high' },
      { id: 'nc1112-eng-2', number: 'Writing', title: 'Notice, Formal Invitation, Job Application, Letter to Editor & Article/Report', keywords: ['notice', 'invitation', 'report', 'article', 'letter'], pyqFrequency: 'high' },
      { id: 'nc1112-eng-3', number: 'Flamingo', title: 'The Last Lesson, Lost Spring, Deep Water, The Rattrap & My Mother at Sixty-Six', keywords: ['franz', 'saheb', 'rattrap', 'kamala das'], pyqFrequency: 'high' },
      { id: 'nc1112-eng-4', number: 'Vistas', title: 'The Third Level, The Tiger King, Journey to the End of the Earth & On the Face of It', keywords: ['charley', 'tiger king', 'mr lamb', 'derry'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'physics',
    textbooks: ['Physics Part I & Part II (NCERT Class XI / XII)'],
    chapters: [
      { id: 'nc1112-phy-1', number: 'Unit 1–2', title: 'Electrostatics, Electric Potential, Capacitance & Current Electricity', keywords: ['gauss', 'dipole', 'kirchhoff', 'wheatstone', 'capacitance', 'drift velocity'], pyqFrequency: 'high' },
      { id: 'nc1112-phy-2', number: 'Unit 3–4', title: 'Moving Charges, Magnetism, EMI (Faraday/Lenz) & Alternating Current', keywords: ['biot-savart', 'ampere', 'faraday', 'lenz', 'transformer', 'lcr'], pyqFrequency: 'high' },
      { id: 'nc1112-phy-3', number: 'Unit 5–6', title: 'Electromagnetic Waves, Ray Optics & Wave Optics (YDSE)', keywords: ['snell', 'lens maker', 'prism', 'diffraction', 'interference', 'huygens'], pyqFrequency: 'high' },
      { id: 'nc1112-phy-4', number: 'Unit 7–9', title: 'Dual Nature, Atoms, Nuclei & Semiconductor Electronics', keywords: ['photoelectric', 'einstein', 'bohr', 'binding energy', 'p-n junction', 'rectifier'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'chemistry',
    textbooks: ['Chemistry Part I & Part II (NCERT Class XI / XII)'],
    chapters: [
      { id: 'nc1112-che-1', number: 'Physical', title: 'Solutions (Raoult’s Law), Electrochemistry (Nernst Eq.) & Chemical Kinetics', keywords: ['raoult', 'nernst', 'molarity', 'first order', 'half life', 'kohlrausch'], pyqFrequency: 'high' },
      { id: 'nc1112-che-2', number: 'Inorganic', title: 'd & f Block Elements and Coordination Compounds (CFT & IUPAC)', keywords: ['lanthanoid', 'crystal field', 'werner', 'isomerism', 'ligands'], pyqFrequency: 'high' },
      { id: 'nc1112-che-3', number: 'Organic I', title: 'Haloalkanes, Haloarenes, Alcohols, Phenols & Ethers (SN1/SN2)', keywords: ['sn1', 'sn2', 'reimer-tiemann', 'williamson', 'lucas'], pyqFrequency: 'high' },
      { id: 'nc1112-che-4', number: 'Organic II', title: 'Aldehydes, Ketones, Carboxylic Acids, Amines & Biomolecules', keywords: ['aldol', 'cannizzaro', 'hoffmann', 'carbylamine', 'dna', 'protein'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'biology',
    textbooks: ['Biology (NCERT Class XI / XII)'],
    chapters: [
      { id: 'nc1112-bio-1', number: 'Unit VI', title: 'Sexual Reproduction in Flowering Plants, Human Reproduction & Reproductive Health', keywords: ['double fertilisation', 'embryo sac', 'spermatogenesis', 'menstrual', 'art'], pyqFrequency: 'high' },
      { id: 'nc1112-bio-2', number: 'Unit VII', title: 'Principles of Inheritance, Molecular Basis of Inheritance & Evolution', keywords: ['lac operon', 'transcription', 'dna replication', 'mendel', 'hardy-weinberg'], pyqFrequency: 'high' },
      { id: 'nc1112-bio-3', number: 'Unit VIII–IX', title: 'Human Health & Disease, Biotechnology (PCR, rDNA) & Applications', keywords: ['pcr', 'plasmid', 'restriction enzyme', 'bt cotton', 'immunity', 'elisa'], pyqFrequency: 'high' },
      { id: 'nc1112-bio-4', number: 'Unit X', title: 'Organisms & Populations, Ecosystem and Biodiversity Conservation', keywords: ['pyramid', 'productivity', 'biodiversity', 'hotspot', 'mutualism'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'mathematics',
    textbooks: ['Mathematics Part I & Part II (NCERT Class XI / XII)'],
    chapters: [
      { id: 'nc1112-mat-1', number: 'Unit I–II', title: 'Relations & Functions, Inverse Trigonometry, Matrices & Determinants', keywords: ['equivalence', 'matrix', 'determinant', 'adjoint', 'inverse'], pyqFrequency: 'high' },
      { id: 'nc1112-mat-2', number: 'Unit III', title: 'Continuity, Differentiability, Integrals & Differential Equations', keywords: ['derivative', 'maxima', 'minima', 'integral', 'bayesian', 'differential'], pyqFrequency: 'high' },
      { id: 'nc1112-mat-3', number: 'Unit IV–VI', title: 'Vectors, 3D Geometry, Linear Programming & Probability (Bayes’ Theorem)', keywords: ['vector', 'shortest distance', 'lpp', 'bayes', 'variance'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'computer_science',
    textbooks: ['Computer Science with Python (NCERT Class XI / XII)', 'Informatics Practices (NCERT)'],
    chapters: [
      { id: 'nc1112-cs-1', number: 'Unit I', title: 'Python Functions, File Handling (Text/Binary/CSV) & Data Structures (Stack)', keywords: ['python', 'stack', 'lifo', 'csv', 'pickle', 'recursion'], pyqFrequency: 'high' },
      { id: 'nc1112-cs-2', number: 'Unit II', title: 'Computer Networks (Topologies, Protocols, TCP/IP, HTTP, Cyber Security)', keywords: ['topology', 'router', 'http', 'tcp', 'firewall', 'bandwidth'], pyqFrequency: 'high' },
      { id: 'nc1112-cs-3', number: 'Unit III', title: 'Database Management, SQL Queries (JOIN, GROUP BY) & Python-MySQL Connector', keywords: ['sql', 'primary key', 'foreign key', 'group by', 'select', 'join'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'accountancy',
    textbooks: [
      'Accountancy: Financial Accounting Part I & II (NCERT Class XI)',
      'Accountancy: Partnership & Company Accounts (NCERT Class XII)',
    ],
    chapters: [
      { id: 'nc1112-acc-1', number: 'XI Core', title: 'Accounting Principles, Journal, Ledger, Trial Balance, BRS & Depreciation', keywords: ['journal', 'ledger', 'depreciation', 'brs', 'golden rules', 'trial balance'], pyqFrequency: 'high' },
      { id: 'nc1112-acc-2', number: 'Part A-1', title: 'Partnership Fundamentals, Goodwill Valuation & Admission/Retirement of Partner', keywords: ['goodwill', 'sacrificing ratio', 'revaluation', 'partner', 'capital'], pyqFrequency: 'high' },
      { id: 'nc1112-acc-3', number: 'Part A-2', title: 'Dissolution of Partnership Firm & Company Accounts (Issue/Forfeiture of Shares)', keywords: ['forfeiture', 'share capital', 'realisation', 'pro-rata', 'debentures'], pyqFrequency: 'high' },
      { id: 'nc1112-acc-4', number: 'Part B', title: 'Financial Statement Analysis, Accounting Ratios & Cash Flow Statement (AS-3)', keywords: ['cash flow', 'current ratio', 'debt equity', 'operating activities', 'schedule iii'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'business_studies',
    textbooks: ['Business Studies Part I & Part II (NCERT Class XI / XII)'],
    chapters: [
      { id: 'nc1112-bst-1', number: 'Part A-1', title: 'Nature & Significance of Management, Fayol & Taylor Principles, Business Environment', keywords: ['fayol', 'taylor', 'management', 'planning', 'organising'], pyqFrequency: 'high' },
      { id: 'nc1112-bst-2', number: 'Part A-2', title: 'Staffing, Directing (Maslow/Leadership) & Controlling', keywords: ['maslow', 'motivation', 'delegation', 'decentralisation', 'controlling'], pyqFrequency: 'high' },
      { id: 'nc1112-bst-3', number: 'Part B', title: 'Financial Management, Financial Markets (SEBI), Marketing Mix & Consumer Protection', keywords: ['sebi', 'capital structure', 'marketing mix', 'consumer', '4ps'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'applied_mathematics',
    textbooks: ['Applied Mathematics (CBSE Class XI / XII)'],
    chapters: [
      { id: 'nc1112-appm-1', number: 'Unit 1–2', title: 'Modular Arithmetic, Allegation/Mixture, Boats & Streams & Matrices', keywords: ['modulo', 'matrix', 'determinant', 'inequality'], pyqFrequency: 'high' },
      { id: 'nc1112-appm-2', number: 'Unit 3–5', title: 'Marginal Revenue/Cost Calculus, Inferential Statistics & Index Numbers', keywords: ['marginal cost', 'time series', 'moving average', 't-test'], pyqFrequency: 'high' },
      { id: 'nc1112-appm-3', number: 'Unit 6–8', title: 'Financial Mathematics (EMI, Sinking Fund, CAGR) & Linear Programming', keywords: ['emi', 'sinking fund', 'cagr', 'perpetuity', 'lpp'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'history',
    textbooks: ['Themes in World History (XI NCERT)', 'Themes in Indian History Part I, II & III (XII NCERT)'],
    chapters: [
      { id: 'nc1112-his-1', number: 'Part I', title: 'Bricks, Beads & Bones (Harappan), Kings, Farmers & Towns, Kinship & Caste', keywords: ['harappa', 'mohenjodaro', 'ashoka', 'mahabharata', 'buddhism'], pyqFrequency: 'high' },
      { id: 'nc1112-his-2', number: 'Part II', title: 'Through the Eyes of Travellers, Bhakti-Sufi Traditions & Vijayanagara Empire', keywords: ['bhakti', 'sufi', 'kabir', 'vijayanagara', 'ain-i-akbari', 'mughal'], pyqFrequency: 'high' },
      { id: 'nc1112-his-3', number: 'Part III', title: 'Colonialism, 1857 Revolt, Mahatma Gandhi & Framing the Constitution', keywords: ['1857', 'gandhi', 'salt march', 'constituent assembly', 'zamindar'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'political_science',
    textbooks: [
      'Indian Constitution at Work & Political Theory (XI NCERT)',
      'Contemporary World Politics & Politics in India Since Independence (XII NCERT)',
    ],
    chapters: [
      { id: 'nc1112-pol-1', number: 'Part A', title: 'End of Bipolarity, Alternative Centres of Power, UN & Environment/Globalisation', keywords: ['un', 'asean', 'eu', 'bipolarity', 'globalisation', 'security'], pyqFrequency: 'high' },
      { id: 'nc1112-pol-2', number: 'Part B', title: 'Nation Building, Planned Development, Emergency (1975) & Coalition Politics', keywords: ['partition', 'niti aayog', 'emergency', 'regional', 'constitution'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'geography',
    textbooks: [
      'Fundamentals of Physical Geography (XI NCERT)',
      'Fundamentals of Human Geography & India: People and Economy (XII NCERT)',
    ],
    chapters: [
      { id: 'nc1112-geo-1', number: 'Book I', title: 'Human Geography, World Population, Human Development & Primary/Secondary/Tertiary Activities', keywords: ['population', 'hdi', 'migration', 'quaternary', 'transport'], pyqFrequency: 'high' },
      { id: 'nc1112-geo-2', number: 'Book II', title: 'India Population Density, Water/Mineral Resources, Planning & International Trade', keywords: ['density', 'rainwater', 'minerals', 'ports', 'sustainable'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'sociology',
    textbooks: ['Introducing Sociology (XI NCERT)', 'Indian Society & Social Change (XII NCERT)'],
    chapters: [
      { id: 'nc1112-soc-1', number: 'Unit I', title: 'Demographic Structure, Social Institutions (Caste, Kinship, Family) & Exclusion', keywords: ['caste', 'sanskritisation', 'demography', 'kinship'], pyqFrequency: 'high' },
      { id: 'nc1112-soc-2', number: 'Unit II', title: 'Cultural Diversity, Structural Change, Globalisation & Social Movements', keywords: ['westernisation', 'secularism', 'social movement', 'tribal'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'psychology',
    textbooks: ['Psychology (NCERT Class XI / XII)'],
    chapters: [
      { id: 'nc1112-psy-1', number: 'Ch 1–3', title: 'Variations in Psychological Attributes (IQ), Self & Personality, Meeting Life Challenges', keywords: ['iq', 'gardner', 'big five', 'freud', 'stress', 'coping'], pyqFrequency: 'high' },
      { id: 'nc1112-psy-2', number: 'Ch 4–7', title: 'Psychological Disorders, Therapeutic Approaches (CBT), Attitude & Social Influence', keywords: ['cbt', 'disorder', 'anxiety', 'cognitive dissonance', 'groupthink'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'CBSE',
    classRange: [11, 12],
    subject: 'fine_arts',
    textbooks: ['An Introduction to Indian Art Part I & II (NCERT)'],
    chapters: [
      { id: 'nc1112-fa-1', number: 'Unit I–II', title: 'Rajasthani & Pahari Miniature Paintings and Mughal & Deccan Schools', keywords: ['bani thani', 'kangra', 'mughal', 'miniature'], pyqFrequency: 'high' },
      { id: 'nc1112-fa-2', number: 'Unit III', title: 'Bengal School of Painting, Modern Indian Art & Indian National Flag Evolution', keywords: ['abanindranath', 'nandalal bose', 'amrita sher-gil', 'national flag'], pyqFrequency: 'high' },
    ],
  },
];
