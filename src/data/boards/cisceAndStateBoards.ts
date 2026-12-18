import type { CurriculumEntry, OfficialArchiveLink } from './types';

export const CISCE_AND_OTHER_CURRICULUM: CurriculumEntry[] = [
  // ==================== CISCE (ICSE Class 1–10 & ISC Class 11–12) ====================
  {
    board: 'ICSE',
    classRange: [1, 10],
    subject: 'english',
    textbooks: ['Treasure Chest (CISCE Prose & Poetry)', 'Julius Caesar (ICSE IX–X)'],
    chapters: [
      { id: 'icse-eng-1', number: 'Paper 1', title: 'Composition, Formal/Informal Letter, Notice & Email, Functional Grammar', keywords: ['synthesis', 'prepositions', 'tenses', 'transformation', 'notice', 'email'], pyqFrequency: 'high' },
      { id: 'icse-eng-2', number: 'Drama', title: 'Julius Caesar (Acts I–V: Caesar, Brutus, Antony & Cassius)', keywords: ['brutus', 'antony', 'caesar', 'cassius', 'forum'], pyqFrequency: 'high' },
      { id: 'icse-eng-3', number: 'Treasure Chest', title: 'With the Photographer, The Elevator, The Glove and the Lions & Haunted Houses', keywords: ['leacock', 'longfellow', 'maya angelou', 'poetry'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ICSE',
    classRange: [6, 10],
    subject: 'mathematics',
    textbooks: ['Concise / Selina Mathematics (ICSE)', 'Understanding ICSE Mathematics (M.L. Aggarwal)'],
    chapters: [
      { id: 'icse-mat-1', number: 'Commercial', title: 'GST, Banking (Recurring Deposit) & Shares and Dividends', keywords: ['gst', 'recurring deposit', 'dividend', 'shares'], pyqFrequency: 'high' },
      { id: 'icse-mat-2', number: 'Algebra & Geom', title: 'Linear Inequations, Quadratic Equations, Factorisation, Matrices & Similarity', keywords: ['matrix', 'factor theorem', 'remainder', 'ap', 'gp', 'circle', 'locus'], pyqFrequency: 'high' },
      { id: 'icse-mat-3', number: 'Trig & Stats', title: 'Trigonometrical Identities, Heights & Distances, Ogive, Mean/Median/Mode & Probability', keywords: ['trigonometry', 'ogive', 'median', 'cylinder', 'cone', 'sphere'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ICSE',
    classRange: [6, 10],
    subject: 'science',
    textbooks: [
      'Concise / Selina Physics (ICSE)',
      'Concise / Selina Chemistry (ICSE)',
      'Concise / Selina Biology (ICSE)',
    ],
    chapters: [
      { id: 'icse-sci-1', number: 'Physics', title: 'Force, Work-Energy-Power, Machines, Refraction, Spectrum, Sound & House-hold Circuits', keywords: ['torque', 'pulley', 'refraction', 'ohm', 'echo', 'calorimetry', 'radioactivity'], pyqFrequency: 'high' },
      { id: 'icse-sci-2', number: 'Chemistry', title: 'Periodic Properties, Chemical Bonding, Mole Concept, Electrolysis, Metallurgy & HCl/NH3/HNO3/H2SO4', keywords: ['electrolysis', 'mole', 'haber', 'ostwald', 'contact process', 'alkane', 'alkene'], pyqFrequency: 'high' },
      { id: 'icse-sci-3', number: 'Biology', title: 'Cell Division, Transpiration, Photosynthesis, Circulatory/Excretory/Nervous System & Population', keywords: ['mitosis', 'photosynthesis', 'nephron', 'heart', 'transpiration', 'endocrine'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ICSE',
    classRange: [6, 10],
    subject: 'social_science',
    textbooks: ['Total History & Civics (ICSE)', 'Total Geography (ICSE)'],
    chapters: [
      { id: 'icse-sst-1', number: 'History & Civics', title: 'Union Parliament, President & Judiciary; 1857, Indian National Movement & Contemporary World (WWI/II, UN)', keywords: ['parliament', 'president', 'supreme court', '1857', 'gandhi', 'un', 'who'], pyqFrequency: 'high' },
      { id: 'icse-sst-2', number: 'Geography', title: 'Toposheet Interpretation, Climate of India, Soil, Natural Vegetation, Water, Minerals & Transport', keywords: ['toposheet', 'monsoon', 'alluvial', 'black soil', 'irrigation', 'transport'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ISC',
    classRange: [11, 12],
    subject: 'english',
    textbooks: ['Macbeth (ISC Shakespeare)', 'Prism (Short Stories) & Rhapsody (Poems)'],
    chapters: [
      { id: 'isc-eng-1', number: 'Paper 1', title: 'Directed Writing (Article/Report/Review/SOP), Proposal Writing & Transformation of Sentences', keywords: ['proposal', 'directed writing', 'phrasal verbs', 'grammar'], pyqFrequency: 'high' },
      { id: 'isc-eng-2', number: 'Macbeth', title: 'Macbeth (Acts III–V: Banquo’s Ghost, Sleepwalking Scene, Tragic Flaw)', keywords: ['macbeth', 'lady macbeth', 'duncan', 'banquo', 'macduff'], pyqFrequency: 'high' },
      { id: 'isc-eng-3', number: 'Prism & Rhapsody', title: 'Atithi, The Cookie Lady, Beethoven & Telephone Conversation', keywords: ['tagore', 'wole soyinka', 'tennyson', 'shakespeare'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ISC',
    classRange: [11, 12],
    subject: 'accountancy',
    textbooks: ['ISC Accountancy (T.S. Grewal / D.K. Goel — Class XI / XII)'],
    chapters: [
      { id: 'isc-acc-1', number: 'Sec A', title: 'Partnership Accounts (Goodwill, Admission, Retirement, Dissolution) & Joint Stock Company (Schedule III)', keywords: ['partnership', 'goodwill', 'schedule iii', 'debentures', 'forfeiture'], pyqFrequency: 'high' },
      { id: 'isc-acc-2', number: 'Sec B', title: 'Financial Statement Analysis, Comparative/Common-Size Statements, Cash Flow & Accounting Ratios', keywords: ['cash flow', 'comparative', 'current ratio', 'roi'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ISC',
    classRange: [11, 12],
    subject: 'economics',
    textbooks: ['ISC Economics (Frank / Saraswati — Class XI / XII)'],
    chapters: [
      { id: 'isc-eco-1', number: 'Micro', title: 'Demand, Elasticity, Consumer Behaviour, Supply, Market Equilibrium & Forms of Market', keywords: ['elasticity', 'indifference curve', 'cost', 'revenue', 'monopoly'], pyqFrequency: 'high' },
      { id: 'isc-eco-2', number: 'Macro', title: 'Money & Banking, National Income Accounting, Theory of Income/Employment, Public Finance & BoP', keywords: ['national income', 'multiplier', 'fiscal policy', 'bop', 'commercial bank'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'ISC',
    classRange: [11, 12],
    subject: 'business_studies',
    textbooks: ['ISC Commerce / Commercial Studies (C.B. Gupta)'],
    chapters: [
      { id: 'isc-com-1', number: 'Unit I–II', title: 'Business Environment, Financing (Shares, Debentures, Angel/Venture) & Banking/E-Banking', keywords: ['rtgs', 'neft', 'swot', 'equity', 'management'], pyqFrequency: 'high' },
      { id: 'isc-com-2', number: 'Unit III–IV', title: 'Management Principles (Fayol/Taylor), Planning, Organising, Marketing Mix & Consumer Protection', keywords: ['fayol', 'marketing', 'branding', 'consumer rights'], pyqFrequency: 'high' },
    ],
  },

  // ==================== OTHER INDIAN & INTERNATIONAL BOARDS ====================
  {
    board: 'UP Board (UPMSP)',
    classRange: [1, 12],
    subject: 'hindi',
    textbooks: ['UPMSP / NCERT हिंदी (कक्षा 1–12)'],
    chapters: [
      { id: 'up-hin-1', number: 'गद्य–पद्य', title: 'मित्रता, ममता, सूरदास के पद, तुलसीदास व बिहारी के दोहे', keywords: ['संदर्भ', 'व्याख्या', 'रस', 'छंद', 'अलंकार'], pyqFrequency: 'high' },
      { id: 'up-hin-2', number: 'व्याकरण', title: 'उपसर्ग, प्रत्यय, समास, तत्सम-तद्भव व निबंध/पत्र लेखन', keywords: ['समास', 'रस', 'छंद', 'अलंकार', 'निबंध'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Karnataka Board (KSEAB)',
    classRange: [1, 12],
    subject: 'science',
    textbooks: ['KTBS / KSEAB Science (NCERT Aligned — Class 1–10)', 'Karnataka PU I & II Science'],
    chapters: [
      { id: 'ka-sci-1', number: 'Part I', title: 'Chemical Reactions, Acids-Bases, Electricity & Magnetic Effects of Electric Current', keywords: ['reaction', 'acid', 'ohm', 'magnet', 'refraction'], pyqFrequency: 'high' },
      { id: 'ka-sci-2', number: 'Part II', title: 'Life Processes, Control & Coordination, Heredity & Carbon Compounds', keywords: ['photosynthesis', 'nephron', 'mendel', 'carbon', 'ecosystem'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Tamil Nadu State Board',
    classRange: [1, 12],
    subject: 'science',
    textbooks: ['Samacheer Kalvi Science / Physics / Chemistry / Biology'],
    chapters: [
      { id: 'tn-sci-1', number: 'Unit I–III', title: 'Laws of Motion, Optics, Thermal Physics, Electricity & Acoustics', keywords: ['newton', 'lens', 'ohm', 'sound', 'boyle'], pyqFrequency: 'high' },
      { id: 'tn-sci-2', number: 'Unit IV–VII', title: 'Atoms & Molecules, Periodic Classification, Plant Anatomy, Nervous System & Genetics', keywords: ['mole', 'photosynthesis', 'neuron', 'dna', 'heredity'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'NIOS',
    classRange: [9, 12],
    subject: 'economics',
    textbooks: ['NIOS Secondary & Senior Secondary Economics (Modules 1–8)'],
    chapters: [
      { id: 'nios-eco-1', number: 'Module 1–4', title: 'Indian Economy, Statistical Tools, Production, Demand-Supply & Market Structures', keywords: ['demand', 'supply', 'mean', 'median', 'economy'], pyqFrequency: 'high' },
      { id: 'nios-eco-2', number: 'Module 5–8', title: 'National Income, Money, Banking, Government Budget & Sustainable Development', keywords: ['gdp', 'rbi', 'budget', 'sustainable'], pyqFrequency: 'high' },
    ],
  },
  {
    board: 'Cambridge IGCSE / IB',
    classRange: [6, 12],
    subject: 'mathematics',
    textbooks: ['Cambridge IGCSE Mathematics Core & Extended (0580)', 'IB Diploma Mathematics AA / AI'],
    chapters: [
      { id: 'igcse-mat-1', number: 'Number & Alg', title: 'Surds, Indices, Algebraic Manipulation, Simultaneous & Quadratic Equations, Sequences', keywords: ['surds', 'quadratic', 'sequence', 'ratio', 'percentage'], pyqFrequency: 'high' },
      { id: 'igcse-mat-2', number: 'Geom & Calc', title: 'Circle Theorems, Trigonometry, Vectors, Transformations, Differentiation & Probability', keywords: ['circle', 'trigonometry', 'vector', 'derivative', 'probability'], pyqFrequency: 'high' },
    ],
  },
];

export const OFFICIAL_ARCHIVE_LINKS: OfficialArchiveLink[] = [
  {
    id: 'ncert-books',
    boardTag: 'NCERT / CBSE',
    title: 'NCERT Official Textbooks (Classes I–XII)',
    subtitle: 'Free official 2026–27 NCERT PDFs including Mridang, Santoor, Poorvi, Ganita Prakash, Curiosity, Accountancy & Economics.',
    url: 'https://ncert.nic.in/textbook.php',
    category: 'textbooks',
  },
  {
    id: 'cbse-sqp',
    boardTag: 'CBSE',
    title: 'CBSE Official Sample Papers & Marking Schemes',
    subtitle: 'Year-wise Class X & Class XII board sample question papers and official step-wise marking schemes.',
    url: 'https://cbse.gov.in',
    category: 'sample_papers',
  },
  {
    id: 'cbse-qbank',
    boardTag: 'CBSE',
    title: 'CBSE Competency & Chapter Question Banks',
    subtitle: 'Case-based, Assertion-Reason, and competency-focused items curated by CBSE Academics.',
    url: 'https://www.cbse.gov.in/cbsenew/question_bank.html',
    category: 'question_bank',
  },
  {
    id: 'maharashtra-board',
    boardTag: 'MSBSHSE',
    title: 'Maharashtra SSC & HSC Official Portal',
    subtitle: 'Official Std 10 SSC & Std 12 HSC question banks, activity sheet blueprints, and board notifications.',
    url: 'https://mahahsscboard.in',
    category: 'sample_papers',
  },
  {
    id: 'cisce-portal',
    boardTag: 'CISCE',
    title: 'CISCE (ICSE & ISC) Specimen Question Papers',
    subtitle: 'Official ICSE Class X and ISC Class XII specimen papers, regulations, and reduced/revised syllabi.',
    url: 'https://cisce.org',
    category: 'sample_papers',
  },
  {
    id: 'diksha-portal',
    boardTag: 'National',
    title: 'DIKSHA National E-Content & QR Textbook Portal',
    subtitle: 'Interactive textbooks, chapter videos, and multi-state board e-resources across India.',
    url: 'https://diksha.gov.in',
    category: 'portal',
  },
];
