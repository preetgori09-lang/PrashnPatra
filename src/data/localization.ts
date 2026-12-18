import type {
  BlueprintPreset,
  PaperLanguage,
  SecondaryLanguage,
  SectionId,
  SubjectKey,
} from '../types/exam';

export interface PaperStrings {
  classLabel: string;
  subjectLabel: string;
  timeLabel: string;
  maxMarksLabel: string;
  marksUnit: string;
  markSingular: string;
  nameLabel: string;
  rollNoLabel: string;
  divisionLabel: string;
  dateLabel: string;
  instructionsTitle: string;
  orWord: string;
  bestOfLuck: string;
  studentCopyLabel: string;
  teacherCopyLabel: string;
  answerLabel: string;
  markingSchemeLabel: string;
  trueLabel: string;
  falseLabel: string;
  optionLabels: [string, string, string, string];
  questionPrefix: string;
  eachCarries: (marks: number) => string;
  sectionTitles: Record<SectionId, string>;
  sectionSubtitles: Record<SectionId, string>;
  examTitlePresets: {
    unit_test: string;
    mid_term: string;
    annual: string;
    quiz: string;
  };
  defaultTimeLabels: {
    min40: string;
    hr1: string;
    hr1_5: string;
    hr2: string;
    hr3: string;
  };
  subjectNames: Record<SubjectKey, string>;
  formatClass: (level: number) => string;
  buildGeneralInstructions: (
    totalQuestions: number,
    enabledSections: SectionId[],
    hasOrChoice: boolean,
    sectionCounts: Record<SectionId, { count: number; marks: number }>
  ) => string[];
  questionStems: {
    define: string;
    explain: string;
    shortWhy: string;
    fillBlankLead: string;
    trueFalseLead: string;
    mcqLead: string;
    longDiscuss: string;
    answerFromText: string;
  };
}

export const PAPER_STRINGS: Record<'en' | 'hi' | 'mr', PaperStrings> = {
  en: {
    classLabel: 'Class',
    subjectLabel: 'Subject',
    timeLabel: 'Time Allowed',
    maxMarksLabel: 'Maximum Marks',
    marksUnit: 'Marks',
    markSingular: 'Mark',
    nameLabel: 'Student Name',
    rollNoLabel: 'Roll No.',
    divisionLabel: 'Sec / Div',
    dateLabel: 'Date',
    instructionsTitle: 'General Instructions',
    orWord: 'OR',
    bestOfLuck: '*** Best of Luck ***',
    studentCopyLabel: 'Question Paper — Student Copy',
    teacherCopyLabel: 'Answer Key & Marking Scheme — Teacher Copy',
    answerLabel: 'Ans.',
    markingSchemeLabel: 'Marking Scheme',
    trueLabel: 'True',
    falseLabel: 'False',
    optionLabels: ['a', 'b', 'c', 'd'],
    questionPrefix: 'Q',
    eachCarries: (m) => `${m} ${m === 1 ? 'Mark' : 'Marks'} each`,
    sectionTitles: {
      A: 'Section A — Objective Type Questions',
      B: 'Section B — Very Short Answer Questions',
      C: 'Section C — Short Answer Questions',
      D: 'Section D — Long Answer / Case Study Questions',
    },
    sectionSubtitles: {
      A: 'Choose the correct option, fill in the blanks, or state True/False.',
      B: 'Answer the following questions in 1–2 sentences each.',
      C: 'Answer the following questions in 40–60 words each.',
      D: 'Answer the following questions in detail (80–120 words).',
    },
    examTitlePresets: {
      unit_test: 'Unit Test — I',
      mid_term: 'Mid-Term Examination',
      annual: 'Annual Examination',
      quiz: 'Objective Practice Quiz',
    },
    defaultTimeLabels: {
      min40: '40 Minutes',
      hr1: '1 Hour',
      hr1_5: '1½ Hours',
      hr2: '2 Hours',
      hr3: '3 Hours',
    },
    subjectNames: {
      evs: 'Environmental Studies (EVS)',
      science: 'Science',
      social_science: 'Social Science',
      mathematics: 'Mathematics',
      english: 'English',
      hindi: 'Hindi',
      marathi: 'Marathi',
      sanskrit: 'Sanskrit',
      physics: 'Physics (042)',
      chemistry: 'Chemistry (043)',
      biology: 'Biology (044)',
      computer_science: 'Computer Science / IT',
      accountancy: 'Accountancy (055)',
      economics: 'Economics (030)',
      business_studies: 'Business Studies / OCM',
      secretarial_practice: 'Secretarial Practice (SP)',
      applied_mathematics: 'Applied Mathematics (241)',
      history: 'History',
      political_science: 'Political Science',
      geography: 'Geography',
      sociology: 'Sociology',
      psychology: 'Psychology',
      fine_arts: 'Fine Arts',
    },
    formatClass: (level) => `Class ${level}`,
    buildGeneralInstructions: (totalQuestions, enabledSections, hasOrChoice, sectionCounts) => {
      const lines = [
        `This question paper contains ${totalQuestions} questions divided into ${enabledSections.length} section${enabledSections.length > 1 ? 's' : ''}: ${enabledSections.join(', ')}.`,
      ];
      const breakdown = enabledSections
        .map((s) => `Section ${s} (${sectionCounts[s].count} × ${sectionCounts[s].marks}M)`)
        .join(', ');
      if (breakdown) {
        lines.push(`Marks distribution: ${breakdown}.`);
      }
      lines.push(
        'All questions are compulsory. Write neat and legible answers with correct question numbers.'
      );
      if (hasOrChoice) {
        lines.push(
          'Internal choice (OR) is provided in selected long answer questions. Attempt only one option in such questions.'
        );
      }
      return lines;
    },
    questionStems: {
      define: 'Define / What is meant by',
      explain: 'Explain the following in detail:',
      shortWhy: 'Write a short note on:',
      fillBlankLead: 'Fill in the blank:',
      trueFalseLead: 'State whether the following statement is True or False:',
      mcqLead: 'Choose the correct term to complete the statement:',
      longDiscuss: 'Describe clearly with suitable points:',
      answerFromText: 'Based on the given textbook statement:',
    },
  },

  hi: {
    classLabel: 'कक्षा',
    subjectLabel: 'विषय',
    timeLabel: 'समय',
    maxMarksLabel: 'पूर्णांक',
    marksUnit: 'अंक',
    markSingular: 'अंक',
    nameLabel: 'विद्यार्थी का नाम',
    rollNoLabel: 'अनुक्रमांक',
    divisionLabel: 'वर्ग',
    dateLabel: 'दिनांक',
    instructionsTitle: 'सामान्य निर्देश',
    orWord: 'अथवा',
    bestOfLuck: '*** शुभकामनाएँ ***',
    studentCopyLabel: 'प्रश्न-पत्र — विद्यार्थी प्रति',
    teacherCopyLabel: 'उत्तर कुंजी एवं अंक योजना — शिक्षक प्रति',
    answerLabel: 'उत्तर',
    markingSchemeLabel: 'अंक विभाजन',
    trueLabel: 'सत्य',
    falseLabel: 'असत्य',
    optionLabels: ['अ', 'ब', 'क', 'ड'],
    questionPrefix: 'प्र.',
    eachCarries: (m) => `प्रत्येक ${m} अंक`,
    sectionTitles: {
      A: 'खंड अ — वस्तुनिष्ठ प्रश्न',
      B: 'खंड ब — अति लघु उत्तरीय प्रश्न',
      C: 'खंड क — लघु उत्तरीय प्रश्न',
      D: 'खंड ड — दीर्घ उत्तरीय / अध्ययन आधारित प्रश्न',
    },
    sectionSubtitles: {
      A: 'सही विकल्प चुनिए, रिक्त स्थान भरिए अथवा सत्य/असत्य लिखिए।',
      B: 'निम्नलिखित प्रश्नों के उत्तर 1–2 वाक्यों में दीजिए।',
      C: 'निम्नलिखित प्रश्नों के उत्तर 40–60 शब्दों में लिखिए।',
      D: 'निम्नलिखित प्रश्नों के उत्तर विस्तार से (80–120 शब्दों में) लिखिए।',
    },
    examTitlePresets: {
      unit_test: 'इकाई परीक्षा — १',
      mid_term: 'प्रथम सत्र परीक्षा',
      annual: 'वार्षिक परीक्षा',
      quiz: 'वस्तुनिष्ठ अभ्यास प्रश्नोत्तरी',
    },
    defaultTimeLabels: {
      min40: '40 मिनट',
      hr1: '1 घंटा',
      hr1_5: '1½ घंटे',
      hr2: '2 घंटे',
      hr3: '3 घंटे',
    },
    subjectNames: {
      evs: 'पर्यावरण अध्ययन (EVS)',
      science: 'विज्ञान',
      social_science: 'सामाजिक विज्ञान',
      mathematics: 'गणित',
      english: 'अंग्रेज़ी (English)',
      hindi: 'हिंदी',
      marathi: 'मराठी',
      sanskrit: 'संस्कृत',
      physics: 'भौतिक विज्ञान (Physics)',
      chemistry: 'रसायन विज्ञान (Chemistry)',
      biology: 'जीव विज्ञान (Biology)',
      computer_science: 'कंप्यूटर विज्ञान / IT',
      accountancy: 'लेखाशास्त्र (Accountancy)',
      economics: 'अर्थशास्त्र (Economics)',
      business_studies: 'व्यवसाय अध्ययन (Business Studies)',
      secretarial_practice: 'सचिवीय कार्यपद्धति (SP)',
      applied_mathematics: 'व्यावहारिक गणित (Applied Maths)',
      history: 'इतिहास (History)',
      political_science: 'राजनीति विज्ञान (Political Science)',
      geography: 'भूगोल (Geography)',
      sociology: 'समाजशास्त्र (Sociology)',
      psychology: 'मनोविज्ञान (Psychology)',
      fine_arts: 'ललित कला (Fine Arts)',
    },
    formatClass: (level) => `कक्षा ${level}`,
    buildGeneralInstructions: (totalQuestions, enabledSections, hasOrChoice, sectionCounts) => {
      const hiSec: Record<SectionId, string> = { A: 'अ', B: 'ब', C: 'क', D: 'ड' };
      const lines = [
        `इस प्रश्न-पत्र में कुल ${totalQuestions} प्रश्न हैं, जिन्हें ${enabledSections.length} खंडों (${enabledSections.map((s) => hiSec[s]).join(', ')}) में विभाजित किया गया है।`,
      ];
      const breakdown = enabledSections
        .map((s) => `खंड ${hiSec[s]} (${sectionCounts[s].count} × ${sectionCounts[s].marks} अंक)`)
        .join(', ');
      if (breakdown) {
        lines.push(`अंक विभाजन: ${breakdown}।`);
      }
      lines.push(
        'सभी प्रश्न अनिवार्य हैं। कृपया स्पष्ट, स्वच्छ और सही प्रश्न क्रमांक सहित उत्तर लिखिए।'
      );
      if (hasOrChoice) {
        lines.push(
          'चयनित दीर्घ उत्तरीय प्रश्नों में आंतरिक विकल्प (अथवा) दिया गया है। ऐसे प्रश्नों में केवल एक उत्तर लिखिए।'
        );
      }
      return lines;
    },
    questionStems: {
      define: 'परिभाषित कीजिए:',
      explain: 'स्पष्ट कीजिए:',
      shortWhy: 'संक्षिप्त टिप्पणी लिखिए:',
      fillBlankLead: 'रिक्त स्थान भरिए:',
      trueFalseLead: 'बताइए कि निम्नलिखित कथन सत्य है या असत्य:',
      mcqLead: 'कथन को पूरा करने के लिए सही विकल्प चुनिए:',
      longDiscuss: 'उचित बिंदुओं के साथ विस्तारपूर्वक वर्णन कीजिए:',
      answerFromText: 'दिए गए कथन के आधार पर उत्तर दीजिए:',
    },
  },

  mr: {
    classLabel: 'इयत्ता',
    subjectLabel: 'विषय',
    timeLabel: 'वेळ',
    maxMarksLabel: 'एकूण गुण',
    marksUnit: 'गुण',
    markSingular: 'गुण',
    nameLabel: 'विद्यार्थ्याचे नाव',
    rollNoLabel: 'हजेरी क्रमांक',
    divisionLabel: 'तुकडी',
    dateLabel: 'दिनांक',
    instructionsTitle: 'सामान्य सूचना',
    orWord: 'किंवा',
    bestOfLuck: '*** शुभेच्छा ***',
    studentCopyLabel: 'प्रश्नपत्रिका — विद्यार्थी प्रत',
    teacherCopyLabel: 'उत्तरसूची व गुणदान योजना — शिक्षक प्रत',
    answerLabel: 'उत्तर',
    markingSchemeLabel: 'गुणदान योजना',
    trueLabel: 'बरोबर',
    falseLabel: 'चूक',
    optionLabels: ['अ', 'ब', 'क', 'ड'],
    questionPrefix: 'प्र.',
    eachCarries: (m) => `प्रत्येकी ${m} गुण`,
    sectionTitles: {
      A: 'विभाग अ — वस्तुनिष्ठ प्रश्न',
      B: 'विभाग ब — अति लघू उत्तरी प्रश्न',
      C: 'विभाग क — लघू उत्तरी प्रश्न',
      D: 'विभाग ड — दीर्घ उत्तरी / उपयोजित प्रश्न',
    },
    sectionSubtitles: {
      A: 'योग्य पर्याय निवडा, रिकाम्या जागा भरा किंवा चूक की बरोबर ते लिहा.',
      B: 'खालील प्रश्नांची उत्तरे १–२ वाक्यांत लिहा.',
      C: 'खालील प्रश्नांची उत्तरे ४०–६० शब्दांत लिहा.',
      D: 'खालील प्रश्नांची सविस्तर उत्तरे (८०–१२० शब्दांत) लिहा.',
    },
    examTitlePresets: {
      unit_test: 'घटक चाचणी — १',
      mid_term: 'प्रथम सत्र परीक्षा',
      annual: 'वार्षिक परीक्षा',
      quiz: 'वस्तुनिष्ठ सराव प्रश्नमंजुषा',
    },
    defaultTimeLabels: {
      min40: '40 मिनिटे',
      hr1: '1 तास',
      hr1_5: '1½ तास',
      hr2: '2 तास',
      hr3: '3 तास',
    },
    subjectNames: {
      evs: 'परिसर अभ्यास (EVS)',
      science: 'विज्ञान आणि तंत्रज्ञान',
      social_science: 'सामाजिक शास्त्रे',
      mathematics: 'गणित',
      english: 'इंग्रजी (English)',
      hindi: 'हिंदी',
      marathi: 'मराठी',
      sanskrit: 'संस्कृत',
      physics: 'भौतिकशास्त्र (Physics)',
      chemistry: 'रसायनशास्त्र (Chemistry)',
      biology: 'जीवशास्त्र (Biology)',
      computer_science: 'संगणकशास्त्र / IT',
      accountancy: 'पुस्तपालन व लेखाकर्म (Accountancy)',
      economics: 'अर्थशास्त्र (Economics)',
      business_studies: 'वाणिज्य संघटन व व्यवस्थापन (OCM)',
      secretarial_practice: 'चिटणिसाची कार्यपद्धती (SP)',
      applied_mathematics: 'उपयोजित गणित (Applied Maths)',
      history: 'इतिहास (History)',
      political_science: 'राज्यशास्त्र (Political Science)',
      geography: 'भूगोल (Geography)',
      sociology: 'समाजशास्त्र (Sociology)',
      psychology: 'मानसशास्त्र (Psychology)',
      fine_arts: 'ललित कला (Fine Arts)',
    },
    formatClass: (level) => `इयत्ता ${level}`,
    buildGeneralInstructions: (totalQuestions, enabledSections, hasOrChoice, sectionCounts) => {
      const mrSec: Record<SectionId, string> = { A: 'अ', B: 'ब', C: 'क', D: 'ड' };
      const lines = [
        `या प्रश्नपत्रिकेत एकूण ${totalQuestions} प्रश्न असून ते ${enabledSections.length} विभागांत (${enabledSections.map((s) => mrSec[s]).join(', ')}) विभागलेले आहेत.`,
      ];
      const breakdown = enabledSections
        .map((s) => `विभाग ${mrSec[s]} (${sectionCounts[s].count} × ${sectionCounts[s].marks} गुण)`)
        .join(', ');
      if (breakdown) {
        lines.push(`गुण विभागणी: ${breakdown}.`);
      }
      lines.push(
        'सर्व प्रश्न सोडवणे आवश्यक आहे. अचूक प्रश्न क्रमांकांसह सुवाच्य व नीटनेटके हस्ताक्षर काढा.'
      );
      if (hasOrChoice) {
        lines.push(
          'निवडक दीर्घ उत्तरी प्रश्नांमध्ये अंतर्गत पर्याय (किंवा) दिलेला आहे. अशा प्रश्नांमध्ये कोणताही एकच पर्याय सोडवा.'
        );
      }
      return lines;
    },
    questionStems: {
      define: 'व्याख्या लिहा:',
      explain: 'स्पष्ट करा:',
      shortWhy: 'थोडक्यात टीप लिहा:',
      fillBlankLead: 'रिकाम्या जागा भरा:',
      trueFalseLead: 'खालील विधान बरोबर आहे की चूक ते लिहा:',
      mcqLead: 'विधान पूर्ण करण्यासाठी योग्य पर्याय निवडा:',
      longDiscuss: 'योग्य मुद्द्यांसह सविस्तर वर्णन करा:',
      answerFromText: 'दिलेल्या पाठ्यपुस्तकातील माहितीच्या आधारे उत्तर लिहा:',
    },
  },
};

export function getPrimaryPaperLocale(language: PaperLanguage): 'en' | 'hi' | 'mr' {
  if (language === 'bilingual') return 'en';
  return language;
}

export function getLocalizedLabel(
  language: PaperLanguage,
  secondaryLanguage: SecondaryLanguage,
  getter: (s: PaperStrings) => string
): string {
  if (language === 'bilingual') {
    return `${getter(PAPER_STRINGS.en)} / ${getter(PAPER_STRINGS[secondaryLanguage])}`;
  }
  return getter(PAPER_STRINGS[language]);
}

export const BLUEPRINT_PRESETS: BlueprintPreset[] = [
  {
    id: 'unit_20',
    label: '20M Unit Test',
    marks: 20,
    time: '1 Hour',
    examTitleKey: 'unit_test',
    sections: {
      A: { count: 5, marksPerQuestion: 1, enabled: true },
      B: { count: 3, marksPerQuestion: 2, enabled: true },
      C: { count: 3, marksPerQuestion: 3, enabled: true },
      D: { count: 0, marksPerQuestion: 5, includeOrChoice: false, enabled: false },
    },
  },
  {
    id: 'semester_40',
    label: '40M Semester Exam',
    marks: 40,
    time: '1½ Hours',
    examTitleKey: 'mid_term',
    sections: {
      A: { count: 8, marksPerQuestion: 1, enabled: true },
      B: { count: 5, marksPerQuestion: 2, enabled: true },
      C: { count: 4, marksPerQuestion: 3, enabled: true },
      D: { count: 2, marksPerQuestion: 5, includeOrChoice: true, enabled: true },
    },
  },
  {
    id: 'full_80',
    label: '80M Full Paper',
    marks: 80,
    time: '3 Hours',
    examTitleKey: 'annual',
    sections: {
      A: { count: 16, marksPerQuestion: 1, enabled: true },
      B: { count: 7, marksPerQuestion: 2, enabled: true },
      C: { count: 10, marksPerQuestion: 3, enabled: true },
      D: { count: 4, marksPerQuestion: 5, includeOrChoice: true, enabled: true },
    },
  },
  {
    id: 'cbse_11_12_80',
    label: '80M CBSE XI–XII',
    marks: 80,
    time: '3 Hours',
    examTitleKey: 'annual',
    sections: {
      A: { count: 20, marksPerQuestion: 1, enabled: true },
      B: { count: 4, marksPerQuestion: 3, enabled: true },
      C: { count: 6, marksPerQuestion: 4, enabled: true },
      D: { count: 4, marksPerQuestion: 6, includeOrChoice: true, enabled: true },
    },
  },
  {
    id: 'quiz_15',
    label: '15M MCQ Quiz',
    marks: 15,
    time: '40 Minutes',
    examTitleKey: 'quiz',
    sections: {
      A: { count: 15, marksPerQuestion: 1, enabled: true },
      B: { count: 0, marksPerQuestion: 2, enabled: false },
      C: { count: 0, marksPerQuestion: 3, enabled: false },
      D: { count: 0, marksPerQuestion: 5, includeOrChoice: false, enabled: false },
    },
  },
];

export const SUBJECT_LIST: {
  key: SubjectKey;
  label: string;
  native: string;
  stream?: 'science' | 'commerce' | 'humanities';
}[] = [
  { key: 'evs', label: 'EVS / Our Wondrous World (I–V)', native: 'पर्यावरण' },
  { key: 'science', label: 'Science (I–X)', native: 'विज्ञान' },
  { key: 'social_science', label: 'Social Science (III–X)', native: 'सामाजिक विज्ञान' },
  { key: 'mathematics', label: 'Mathematics (I–XII)', native: 'गणित' },
  { key: 'english', label: 'English (I–XII)', native: 'English' },
  { key: 'hindi', label: 'Hindi (I–XII)', native: 'हिंदी' },
  { key: 'marathi', label: 'Marathi (I–XII)', native: 'मराठी' },
  { key: 'sanskrit', label: 'Sanskrit (VI–XII)', native: 'संस्कृत' },
  { key: 'physics', label: 'Physics (XI–XII)', native: 'भौतिक विज्ञान', stream: 'science' },
  { key: 'chemistry', label: 'Chemistry (XI–XII)', native: 'रसायन विज्ञान', stream: 'science' },
  { key: 'biology', label: 'Biology (XI–XII)', native: 'जीव विज्ञान', stream: 'science' },
  { key: 'computer_science', label: 'Computer Science / IT', native: 'कंप्यूटर', stream: 'science' },
  { key: 'accountancy', label: 'Accountancy (XI–XII)', native: 'लेखाशास्त्र', stream: 'commerce' },
  { key: 'economics', label: 'Economics (IX–XII)', native: 'अर्थशास्त्र', stream: 'commerce' },
  { key: 'business_studies', label: 'Business Studies / OCM', native: 'व्यवसाय अध्ययन', stream: 'commerce' },
  { key: 'secretarial_practice', label: 'Secretarial Practice (SP)', native: 'SP', stream: 'commerce' },
  { key: 'applied_mathematics', label: 'Applied Mathematics', native: 'Applied Maths', stream: 'commerce' },
  { key: 'history', label: 'History (XI–XII)', native: 'इतिहास', stream: 'humanities' },
  { key: 'political_science', label: 'Political Science (XI–XII)', native: 'राजनीति विज्ञान', stream: 'humanities' },
  { key: 'geography', label: 'Geography (XI–XII)', native: 'भूगोल', stream: 'humanities' },
  { key: 'sociology', label: 'Sociology (XI–XII)', native: 'समाजशास्त्र', stream: 'humanities' },
  { key: 'psychology', label: 'Psychology (XI–XII)', native: 'मनोविज्ञान', stream: 'humanities' },
  { key: 'fine_arts', label: 'Fine Arts (XI–XII)', native: 'ललित कला', stream: 'humanities' },
];
