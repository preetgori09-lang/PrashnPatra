import type { CurriculumEntry } from './types';

export const MAHARASHTRA_CURRICULUM: CurriculumEntry[] = [
  // ==================== CLASSES 1–8 BALBARATI ====================
  {
    board: 'Maharashtra State Board',
    classRange: [1, 8],
    subject: 'english',
    textbooks: ['My English Book (Balbharati)', 'English Balbharati'],
    chapters: [
      { id: 'mh-eng-1', number: 'Unit 1', title: 'Songs, Dialogues & Language Study (Parts of Speech)', keywords: ['nouns', 'verbs', 'rhymes', 'dialogue', 'tenses'], pyqFrequency: 'high' },
      { id: 'mh-eng-2', number: 'Unit 2', title: 'Non-Textual Comprehension, Summary & Informal Letter', keywords: ['comprehension', 'letter', 'paragraph', 'punctuation'], pyqFrequency: 'high' },
      { id: 'mh-eng-3', number: 'Unit 3–4', title: 'Appreciation of Poem, Figures of Speech & Story Expansion', keywords: ['simile', 'metaphor', 'alliteration', 'poem'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [1, 8],
    subject: 'marathi',
    textbooks: ['Marathi Sulabhbharati / मराठी सुलभभारती (Balbharati)', 'Marathi Balbharati'],
    chapters: [
      { id: 'mh-mar-1', number: 'विभाग १', title: 'कविता व गद्य पाठ — शब्दांच्या जाती (नाम, सर्वनाम, विशेषण, क्रियापद)', keywords: ['नाम', 'सर्वनाम', 'विशेषण', 'क्रियापद'], pyqFrequency: 'high' },
      { id: 'mh-mar-2', number: 'विभाग २', title: 'व्याकरण व उपयोजित लेखन — काळ, वाक्प्रचार, समानार्थी व विरुद्धार्थी', keywords: ['काळ', 'वाक्प्रचार', 'समानार्थी', 'विरुद्धार्थी'], pyqFrequency: 'high' },
      { id: 'mh-mar-3', number: 'विभाग ३', title: 'अपठित उतारा, पत्रलेखन व निबंध लेखन', keywords: ['पत्रलेखन', 'निबंध', 'उतारा'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [1, 8],
    subject: 'hindi',
    textbooks: ['Hindi Sulabhbharati / हिंदी सुलभभारती (Balbharati)'],
    chapters: [
      { id: 'mh-hin-1', number: 'इकाई १', title: 'काव्य व गद्य — संज्ञा, सर्वनाम, लिंग, वचन व विलोम', keywords: ['संज्ञा', 'सर्वनाम', 'लिंग', 'वचन', 'विलोम'], pyqFrequency: 'high' },
      { id: 'mh-hin-2', number: 'इकाई २', title: 'उपयोजित लेखन — पत्र लेखन, कहानी लेखन व गद्यांश आकलन', keywords: ['पत्र', 'कहानी', 'मुहावरे', 'गद्यांश'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [1, 8],
    subject: 'mathematics',
    textbooks: ['Mathematics / गणित (Balbharati)'],
    chapters: [
      { id: 'mh-mat-1', number: 'Part 1', title: 'Geometrical Constructions, Integers, HCF & LCM and Fractions', keywords: ['angles', 'hcf', 'lcm', 'integers', 'fractions'], pyqFrequency: 'high' },
      { id: 'mh-mat-2', number: 'Part 2', title: 'Ratio & Proportion, Simple Interest, Algebraic Expressions & Equations', keywords: ['ratio', 'percentage', 'algebra', 'equation', 'perimeter', 'area'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [1, 8],
    subject: 'science',
    textbooks: ['General Science / सामान्य विज्ञान (Balbharati)'],
    chapters: [
      { id: 'mh-sci-1', number: 'Ch 1–5', title: 'The Living World, Nutrition in Living Organisms, Cell & Microorganisms', keywords: ['living', 'photosynthesis', 'chlorophyll', 'cell', 'nutrition'], pyqFrequency: 'high' },
      { id: 'mh-sci-2', number: 'Ch 6–12', title: 'Force & Pressure, Measurement, Properties of Matter & Acids-Bases', keywords: ['force', 'heat', 'acid', 'litmus', 'magnet', 'sound'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [5, 8],
    subject: 'social_science',
    textbooks: ['History and Civics (Balbharati)', 'Geography / भूगोल (Balbharati)'],
    chapters: [
      { id: 'mh-sst-1', number: 'History', title: 'Medieval India, Maratha Kingdom (Chhatrapati Shivaji Maharaj) & Freedom Struggle', keywords: ['shivaji', 'swarajya', 'history', 'british', '1857'], pyqFrequency: 'high' },
      { id: 'mh-sst-2', number: 'Geography & Civics', title: 'Interior of the Earth, Oceans, Constitution of India & Parliament', keywords: ['earth', 'crust', 'constitution', 'parliament', 'fundamental rights'], pyqFrequency: 'high' },
    ],
  },

  // ==================== CLASSES 9–10 SSC (BALBHARATI) ====================
  {
    board: 'Maharashtra State Board',
    classRange: [9, 10],
    subject: 'english',
    textbooks: ['English Kumarbharati / My English Coursebook (MSBSHSE SSC)'],
    chapters: [
      { id: 'mhssc-eng-1', number: 'Sec I–II', title: 'Language Study (Compound Words, Gerunds, Voice) & Textual Passages', keywords: ['tenses', 'passive', 'clauses', 'comprehension'], pyqFrequency: 'high' },
      { id: 'mhssc-eng-2', number: 'Sec III–IV', title: 'Poetry Appreciation (Rhyme Scheme, Figures of Speech) & Non-Textual Passage', keywords: ['appreciation', 'simile', 'alliteration', 'summary'], pyqFrequency: 'high' },
      { id: 'mhssc-eng-3', number: 'Sec V–VI', title: 'Writing Skills: Formal Letter, Speech, View-Counterview & Report', keywords: ['letter', 'report', 'speech', 'dialogue'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [9, 10],
    subject: 'marathi',
    textbooks: ['Marathi Aksharbharati / मराठी अक्षरभारती', 'Marathi Kumarbharati / मराठी कुमारभारती'],
    chapters: [
      { id: 'mhssc-mar-1', number: 'विभाग १–२', title: 'गद्य व पद्य — आकलन कृती व काव्यसौंदर्य (रसग्रहण)', keywords: ['कविता', 'रसग्रहण', 'उतारा'], pyqFrequency: 'high' },
      { id: 'mhssc-mar-2', number: 'विभाग ३–५', title: 'स्थूलवाचन, भाषाभ्यास (समास, प्रयोग, अलंकार) व उपयोजित लेखन', keywords: ['समास', 'अलंकार', 'वाक्प्रचार', 'पत्रलेखन', 'जाहिरात'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [9, 10],
    subject: 'hindi',
    textbooks: ['Hindi Lokbharati / हिंदी लोकभारती (SSC)'],
    chapters: [
      { id: 'mhssc-hin-1', number: 'विभाग १–३', title: 'गद्य, पद्य व पूरक पठन — भारत महिमा, लक्ष्मी, गोवा जैसा मैंने देखा', keywords: ['संदेश', 'भावार्थ', 'आकलन'], pyqFrequency: 'high' },
      { id: 'mhssc-hin-2', number: 'विभाग ४–५', title: 'व्याकरण (अव्यय, संधि, कारक, काल) व रचना (पत्र, वृत्तांत, विज्ञापन)', keywords: ['संधि', 'वाक्य', 'विज्ञापन', 'पत्र', 'निबंध'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [9, 10],
    subject: 'mathematics',
    textbooks: [
      'Mathematics Part I — Algebra (Balbharati SSC)',
      'Mathematics Part II — Geometry (Balbharati SSC)',
    ],
    chapters: [
      { id: 'mhssc-mat-1', number: 'Algebra', title: 'Linear Equations in Two Variables, Quadratic Equations, A.P., Financial Planning & Probability', keywords: ['quadratic', 'ap', 'linear equation', 'gst', 'probability', 'statistics'], pyqFrequency: 'high' },
      { id: 'mhssc-mat-2', number: 'Geometry', title: 'Similarity, Pythagoras Theorem, Circle, Coordinate Geometry, Trigonometry & Mensuration', keywords: ['similarity', 'pythagoras', 'circle', 'tangent', 'trigonometry', 'volume'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [9, 10],
    subject: 'science',
    textbooks: [
      'Science & Technology Part I (Balbharati SSC)',
      'Science & Technology Part II (Balbharati SSC)',
    ],
    chapters: [
      { id: 'mhssc-sci-1', number: 'Part I', title: 'Gravitation, Periodic Classification, Chemical Reactions, Electric Current & Lenses', keywords: ['gravitation', 'kepler', 'periodic', 'chemical reaction', 'refraction', 'lens', 'ohm'], pyqFrequency: 'high' },
      { id: 'mhssc-sci-2', number: 'Part II', title: 'Heredity & Evolution, Life Processes, Environmental Management & Cell Biology', keywords: ['heredity', 'atp', 'mitosis', 'ecosystem', 'biotechnology'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [9, 10],
    subject: 'social_science',
    textbooks: [
      'History & Political Science / इतिहास व राज्यशास्त्र (Balbharati SSC)',
      'Geography / भूगोल (Balbharati SSC)',
    ],
    chapters: [
      { id: 'mhssc-sst-1', number: 'History & Pol.', title: 'Historiography, Applied History, Sports/Tourism & Working of the Constitution', keywords: ['historiography', 'constitution', 'election commission', 'democracy'], pyqFrequency: 'high' },
      { id: 'mhssc-sst-2', number: 'Geography', title: 'India & Brazil — Physiography, Climate, Natural Vegetation, Economy & Transport', keywords: ['india', 'brazil', 'climate', 'amazon', 'ganga', 'population'], pyqFrequency: 'high' },
    ],
  },

  // ==================== CLASSES 11–12 HSC (BALBHARATI) ====================
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'english',
    textbooks: ['English Yuvakbharati (HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-eng-1', number: 'Sec I Prose', title: 'An Astrologer’s Day, On Saying Please, The Cop and the Anthem & Into the Wild', keywords: ['rk narayan', 'manners', 'comprehension', 'personal response'], pyqFrequency: 'high' },
      { id: 'mhhsc-eng-2', number: 'Sec II Poetry', title: 'Song of the Open Road, Indian Weavers, The Inchcape Rock & Appreciation', keywords: ['whitman', 'sarojini naidu', 'appreciation', 'figures of speech'], pyqFrequency: 'high' },
      { id: 'mhhsc-eng-3', number: 'Sec III–IV', title: 'Writing Skills (Drafting Virtual Message, SOP, Interview) & Genre-Novel (To Sir, With Love)', keywords: ['sop', 'virtual message', 'email', 'novel', 'plot'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'accountancy',
    textbooks: ['Book-Keeping and Accountancy / पुस्तपालन व लेखाकर्म (HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-acc-1', number: 'Ch 1–4', title: 'Partnership Final Accounts, NPO Accounts, Admission & Retirement of Partner', keywords: ['final accounts', 'trading', 'profit loss', 'npo', 'income expenditure', 'goodwill'], pyqFrequency: 'high' },
      { id: 'mhhsc-acc-2', number: 'Ch 5–10', title: 'Dissolution, Bills of Exchange, Issue of Shares & Analysis of Financial Statements', keywords: ['bills of exchange', 'realisation', 'forfeiture', 'ratio', 'journal'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'economics',
    textbooks: ['Economics / अर्थशास्त्र (HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-eco-1', number: 'Ch 1–5', title: 'Micro & Macro Economics, Utility Analysis, Demand & Elasticity of Demand, Supply & Market Forms', keywords: ['utility', 'dmu', 'demand', 'elasticity', 'monopoly', 'perfect competition'], pyqFrequency: 'high' },
      { id: 'mhhsc-eco-2', number: 'Ch 6–10', title: 'Index Numbers, National Income, Public Finance, Money/Capital Market & Foreign Trade', keywords: ['index number', 'national income', 'public finance', 'rbi', 'balance of payments'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'business_studies',
    textbooks: ['Organisation of Commerce and Management (OCM — HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-ocm-1', number: 'Ch 1–4', title: 'Principles of Management (Fayol & Taylor), Functions of Management & Business Services', keywords: ['fayol', 'planning', 'organising', 'staffing', 'banking', 'insurance'], pyqFrequency: 'high' },
      { id: 'mhhsc-ocm-2', number: 'Ch 5–8', title: 'Emerging Modes (E-Business), Social Responsibility, Consumer Protection & Marketing', keywords: ['e-business', 'csr', 'consumer', 'district commission', 'marketing mix'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'secretarial_practice',
    textbooks: ['Secretarial Practice (SP — HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-sp-1', number: 'Ch 1–5', title: 'Corporate Finance, Sources of Finance (Shares & Debentures), Issue of Shares & Deposits', keywords: ['equity shares', 'preference shares', 'debentures', 'fixed capital', 'working capital'], pyqFrequency: 'high' },
      { id: 'mhhsc-sp-2', number: 'Ch 6–12', title: 'Correspondence with Members/Debentureholders, Depository System (NSDL/CDSL), Dividend & Stock Exchange', keywords: ['depository', 'demat', 'dividend', 'interest', 'sebi', 'bse'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'physics',
    textbooks: ['Physics (Balbharati HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-phy-1', number: 'Ch 1–6', title: 'Rotational Dynamics, Mechanical Properties of Fluids, KTG, Thermodynamics & Superposition', keywords: ['moment of inertia', 'surface tension', 'thermodynamics', 'carnot', 'waves'], pyqFrequency: 'high' },
      { id: 'mhhsc-phy-2', number: 'Ch 7–16', title: 'Wave Optics, Electrostatics, Current Electricity, Magnetic Fields, EMI & Semiconductors', keywords: ['interference', 'gauss', 'kirchhoff', 'faraday', 'photoelectric', 'logic gates'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'chemistry',
    textbooks: ['Chemistry (Balbharati HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-che-1', number: 'Ch 1–6', title: 'Solid State, Solutions, Ionic Equilibria, Chemical Thermodynamics, Electrochemistry & Kinetics', keywords: ['unit cell', 'osmotic pressure', 'ostwald', 'hess', 'nernst', 'half life'], pyqFrequency: 'high' },
      { id: 'mhhsc-che-2', number: 'Ch 7–16', title: 'Group 16–18, Transition Elements, Coordination Compounds, Aldehydes, Amines & Polymers', keywords: ['coordination', 'sn1', 'aldol', 'cannizzaro', 'nylon', 'green chemistry'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Maharashtra State Board',
    classRange: [11, 12],
    subject: 'biology',
    textbooks: ['Biology (Balbharati HSC Std XI / XII)'],
    chapters: [
      { id: 'mhhsc-bio-1', number: 'Botany', title: 'Reproduction in Lower & Higher Plants, Plant Water Relations, Growth & Inheritance', keywords: ['double fertilisation', 'transpiration', 'auxin', 'mendel', 'linkage'], pyqFrequency: 'high' },
      { id: 'mhhsc-bio-2', number: 'Zoology', title: 'Human Reproduction, Molecular Basis, Respiration & Circulation, Control, Biotechnology & Ecology', keywords: ['spermatogenesis', 'heart', 'ecg', 'pcr', 'rdna', 'ecosystem'], pyqFrequency: 'high' },
    ],
  },
];
