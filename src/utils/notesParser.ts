import { PAPER_STRINGS } from '../data/localization';
import type {
  ExamQuestion,
  PaperLanguage,
  SectionBlueprint,
  SectionId,
} from '../types/exam';

function uid(prefix = 'nt'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

const ENGLISH_STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'been', 'were',
  'they', 'their', 'which', 'when', 'where', 'what', 'while', 'about', 'into',
  'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under',
  'again', 'further', 'then', 'once', 'here', 'there', 'also', 'very', 'more',
  'most', 'other', 'some', 'such', 'only', 'same', 'than', 'each', 'both',
  'into', 'over', 'many', 'much', 'called', 'known', 'makes', 'make', 'made',
  'helps', 'help', 'used', 'uses', 'using', 'because', 'therefore', 'these',
  'those', 'will', 'would', 'could', 'should', 'must', 'does', 'done', 'being',
  'its', 'our', 'your', 'has', 'had', 'are', 'was', 'not', 'but', 'can', 'all',
]);

const DEVANAGARI_STOP_WORDS = new Set([
  'और', 'तथा', 'एवं', 'या', 'अथवा', 'कि', 'जो', 'जिस', 'यह', 'ये', 'वह', 'वे',
  'है', 'हैं', 'था', 'थे', 'थी', 'होता', 'होती', 'होते', 'होना', 'जाता', 'जाती',
  'जाते', 'किया', 'कहते', 'कहलाता', 'कहलाती', 'द्वारा', 'लिए', 'साथ', 'अधिक',
  'कम', 'बहुत', 'सभी', 'एक', 'दो', 'इस', 'उस', 'इन', 'उन', 'अपने', 'अपनी',
  'करते', 'करता', 'करती', 'होकर', 'पर', 'में', 'से', 'को', 'का', 'की', 'के',
  'ने', 'भी', 'ही', 'तो', 'तब', 'जब', 'जहाँ', 'वहाँ', 'यहाँ', 'करने', 'पाया',
  'आणि', 'व', 'किंवा', 'म्हणून', 'म्हणतात', 'आहे', 'आहेत', 'होते', 'होतो', 'होता',
  'असते', 'असतात', 'असून', 'करणे', 'करतात', 'केले', 'केला', 'केली', 'यांना',
  'त्याच्या', 'तिच्या', 'आपल्या', 'सर्व', 'प्रत्येक', 'यामध्ये', 'त्यामध्ये',
  'मधून', 'पर्यंत', 'कडे', 'वर', 'खाली', 'सांगितले', 'येते', 'जातो', 'जाते',
  'ज्याला', 'ज्याने', 'असे', 'असा', 'अशी', 'पण', 'परंतु', 'कारण',
]);

export const SAMPLE_NOTES: Record<'en' | 'hi' | 'mr', { title: string; text: string }> = {
  en: {
    title: 'Photosynthesis & Plant Nutrition',
    text: `Photosynthesis is the process by which green plants prepare their own food using sunlight, water, and carbon dioxide. Leaves contain a green pigment called chlorophyll that traps solar energy efficiently. Carbon dioxide enters the leaf through tiny pores called stomata surrounded by guard cells. Oxygen is released into the atmosphere during photosynthesis and supports living organisms. The prepared food is stored in plants in the form of starch and glucose. Plants that cannot synthesize their own food depend on other organisms and are known as heterotrophs. The vascular tissue xylem transports water and minerals from the roots to the leaves. Phloem distributes prepared food from the leaves to all other parts of the plant.`,
  },
  hi: {
    title: 'प्रकाश-संश्लेषण और पादप पोषण',
    text: `प्रकाश-संश्लेषण वह प्रक्रिया है जिसके द्वारा हरे पौधे सूर्य के प्रकाश, जल और कार्बन डाइऑक्साइड की सहायता से अपना भोजन बनाते हैं। पत्तियों में क्लोरोफिल नामक हरा वर्णक पाया जाता है जो सौर ऊर्जा को अवशोषित करता है। पत्तियों की सतह पर स्थित सूक्ष्म छिद्रों को रंध्र कहते हैं जिनके द्वारा गैसों का आदान-प्रदान होता है। प्रकाश-संश्लेषण के दौरान ऑक्सीजन गैस वायुमंडल में मुक्त होती है जो जीवों के श्वसन के लिए आवश्यक है। पौधों में बना हुआ भोजन मंड और ग्लूकोज़ के रूप में संचित होता है। जाइलम ऊतक जड़ों से जल और खनिज लवण पत्तियों तक पहुँचाता है। फ्लोएम ऊतक पत्तियों से तैयार भोजन को पौधे के सभी भागों में वितरित करता है।`,
  },
  mr: {
    title: 'प्रकाशसंश्लेषण आणि वनस्पतींचे पोषण',
    text: `प्रकाशसंश्लेषण ही अशी प्रक्रिया आहे ज्याद्वारे हिरव्या वनस्पती सूर्यप्रकाश, पाणी आणि कार्बन डायऑक्साइड यांच्या मदतीने स्वतःचे अन्न तयार करतात। पानांमध्ये हरितद्रव्य नावाचा हिरवा रंगद्रव्य घटक असतो जो सौर ऊर्जा शोषून घेतो। पानांच्या पृष्ठभागावर असणाऱ्या सूक्ष्म छिद्रांना पर्णरंध्रे म्हणतात ज्यांमार्फत वायूंची देवाणघेवाण होते। प्रकाशसंश्लेषणाच्या वेळी ऑक्सिजन वायू वातावरणात सोडला जातो जो सजीवांच्या श्वसनासाठी उपयुक्त ठरतो। वनस्पतींमध्ये तयार झालेले अन्न स्टार्च आणि ग्लुकोजच्या स्वरूपात साठवले जाते। जलवाहिनी म्हणजेच झायलेम मुळांपासून पाणी आणि क्षार पानांपर्यंत पोहोचवते। रसवाहिनी म्हणजेच फ्लोएम तयार झालेले अन्न वनस्पतीच्या सर्व भागांना पुरवते।`,
  },
};

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function splitSentences(raw: string): string[] {
  return raw
    .replace(/\r?\n+/g, ' ')
    .split(/(?<=[.!?।॥])\s+|[।॥]+/)
    .map((s) => s.trim().replace(/^[•\-–*\d.)\s]+/, '').trim())
    .filter((s) => s.length >= 22);
}

function cleanWord(token: string): string {
  return token
    .replace(/^[\s"'“”‘’()[\],;:—–-]+|[\s"'“”‘’()[\],;:—–.!?।॥-]+$/g, '')
    .trim();
}

function isUsefulTerm(word: string, isDevanagari: boolean): boolean {
  if (!word) return false;
  if (isDevanagari) {
    if (word.length < 3) return false;
    if (DEVANAGARI_STOP_WORDS.has(word)) return false;
    return /[\u0900-\u097F]/.test(word);
  }
  if (word.length < 5) return false;
  if (!/^[A-Za-z][A-Za-z-]*$/.test(word)) return false;
  return !ENGLISH_STOP_WORDS.has(word.toLowerCase());
}

function extractKeyTerms(sentences: string[], isDevanagari: boolean): string[] {
  const counts = new Map<string, { display: string; score: number }>();

  for (const sentence of sentences) {
    const tokens = sentence.split(/\s+/);
    tokens.forEach((rawToken, idx) => {
      const cleaned = cleanWord(rawToken);
      if (!isUsefulTerm(cleaned, isDevanagari)) return;
      const key = isDevanagari ? cleaned : cleaned.toLowerCase();
      const existing = counts.get(key);
      // Slight bonus for capitalized nouns mid-sentence or longer academic words
      const bonus =
        !isDevanagari && idx > 0 && /^[A-Z]/.test(cleaned) ? 1.5 : cleaned.length >= 8 ? 1.2 : 1;
      if (existing) {
        existing.score += bonus;
      } else {
        counts.set(key, { display: cleaned, score: bonus });
      }
    });
  }

  return Array.from(counts.values())
    .sort((a, b) => b.score - a.score || b.display.length - a.display.length)
    .map((item) => item.display);
}

function pickKeywordInSentence(
  sentence: string,
  rankedTerms: string[],
  isDevanagari: boolean
): string | null {
  const tokens = sentence.split(/\s+/).map(cleanWord).filter((w) => isUsefulTerm(w, isDevanagari));
  if (tokens.length === 0) return null;

  // Prefer a token that appears near the top of our ranked academic terms
  for (const term of rankedTerms) {
    const found = tokens.find((t) =>
      isDevanagari ? t === term : t.toLowerCase() === term.toLowerCase()
    );
    if (found) return found;
  }
  return tokens.sort((a, b) => b.length - a.length)[0];
}

function maskTermInSentence(sentence: string, term: string): string {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|[\\s"'“‘(])${escaped}(?=[\\s"'”’).,;:!?।॥]|$)`, 'i');
  if (regex.test(sentence)) {
    return sentence.replace(regex, `$1________`);
  }
  return sentence.replace(term, '________');
}

function pickDistractors(
  correct: string,
  pool: string[],
  isDevanagari: boolean,
  count = 3
): string[] {
  const lowerCorrect = correct.toLowerCase();
  const unique: string[] = [];
  for (const item of pool) {
    if (unique.length >= count) break;
    const cmp = isDevanagari ? item : item.toLowerCase();
    if (cmp === lowerCorrect) continue;
    if (unique.some((u) => (isDevanagari ? u === item : u.toLowerCase() === cmp))) continue;
    if (cmp.includes(lowerCorrect) || lowerCorrect.includes(cmp)) continue;
    unique.push(item);
  }

  const fallbacks = isDevanagari
    ? ['ऊर्जा', 'प्रक्रिया', 'घटक', 'माध्यम', 'तापमान']
    : ['Nucleus', 'Membrane', 'Energy', 'Molecule', 'Mineral'];

  let fi = 0;
  while (unique.length < count && fi < fallbacks.length) {
    const f = fallbacks[fi++];
    if (f.toLowerCase() !== lowerCorrect && !unique.includes(f)) {
      unique.push(f);
    }
  }
  return unique.slice(0, count);
}

function shuffleWithSeedOffset<T>(arr: T[], shift: number): T[] {
  const copy = [...arr];
  for (let i = 0; i < copy.length; i++) {
    const j = (i + shift) % copy.length;
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractDefinitionSubject(sentence: string, isDevanagari: boolean): string | null {
  if (!isDevanagari) {
    const m = sentence.match(/^([A-Z][A-Za-z\s-]{2,28}?)\s+(?:is|are|refers to|means|represents)\b/);
    if (m?.[1]) return m[1].trim();
  } else {
    const m = sentence.match(/^(.{3,28}?)\s+(?:वह|एक|अशी|असा|म्हणजे|अर्थ)/);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

function buildPunctuation(sentence: string, isDevanagari: boolean): string {
  const trimmed = sentence.trim();
  if (/[.!?।॥]$/.test(trimmed)) return trimmed;
  return isDevanagari ? `${trimmed}।` : `${trimmed}.`;
}

export function parseNotesToQuestions(params: {
  notesText: string;
  paperLanguage: PaperLanguage;
  blueprint: Record<SectionId, SectionBlueprint>;
}): { questions: ExamQuestion[]; sentenceCount: number; termCount: number; detectedLocale: 'en' | 'hi' | 'mr' } {
  const { notesText, paperLanguage, blueprint } = params;
  const sentences = splitSentences(notesText);
  const textIsDevanagari = hasDevanagari(notesText);

  const detectedLocale: 'en' | 'hi' | 'mr' = textIsDevanagari
    ? paperLanguage === 'mr'
      ? 'mr'
      : 'hi'
    : paperLanguage === 'bilingual'
      ? 'en'
      : paperLanguage;

  const uiLocale: 'en' | 'hi' | 'mr' = textIsDevanagari
    ? paperLanguage === 'mr'
      ? 'mr'
      : 'hi'
    : 'en';
  const strings = PAPER_STRINGS[uiLocale];

  if (sentences.length === 0) {
    return { questions: [], sentenceCount: 0, termCount: 0, detectedLocale };
  }

  const rankedTerms = extractKeyTerms(sentences, textIsDevanagari);
  const questions: ExamQuestion[] = [];

  // ----- Section A: Mix of MCQ, Fill in the Blanks, True/False -----
  const bpA = blueprint.A;
  if (bpA.enabled && bpA.count > 0) {
    for (let i = 0; i < bpA.count; i++) {
      const sentence = sentences[i % sentences.length];
      const keyword = pickKeywordInSentence(sentence, rankedTerms, textIsDevanagari) || rankedTerms[i % Math.max(1, rankedTerms.length)] || 'concept';
      const masked = maskTermInSentence(buildPunctuation(sentence, textIsDevanagari), keyword);
      const mode = i % 4; // 0,1 -> MCQ, 2 -> Fill blank, 3 -> True/False

      if (mode === 0 || mode === 1) {
        const distractors = pickDistractors(keyword, rankedTerms, textIsDevanagari, 3);
        const options = shuffleWithSeedOffset([keyword, ...distractors], i + 1);
        const correctIdx = options.indexOf(keyword);
        const optLabel = strings.optionLabels[correctIdx] || 'a';
        questions.push({
          id: uid('nt-a'),
          section: 'A',
          kind: 'mcq',
          marks: bpA.marksPerQuestion,
          text: `${strings.questionStems.mcqLead} ${masked}`,
          options,
          answer: `(${optLabel}) ${keyword}`,
          markingScheme: [`Exact term "${keyword}" identified — ${bpA.marksPerQuestion} ${bpA.marksPerQuestion === 1 ? 'mark' : 'marks'}`],
          sourceTag: 'notes',
        });
      } else if (mode === 2) {
        questions.push({
          id: uid('nt-a'),
          section: 'A',
          kind: 'fill_blank',
          marks: bpA.marksPerQuestion,
          text: `${strings.questionStems.fillBlankLead} ${masked}`,
          answer: keyword,
          markingScheme: [`Correct fill: ${keyword} — ${bpA.marksPerQuestion} ${bpA.marksPerQuestion === 1 ? 'mark' : 'marks'}`],
          sourceTag: 'notes',
        });
      } else {
        // Flip statement ~half the time by swapping keyword with a distractor
        const makeFalse = i % 8 === 3 && rankedTerms.length >= 2;
        if (makeFalse) {
          const fakeTerm = pickDistractors(keyword, rankedTerms, textIsDevanagari, 1)[0];
          const falseSentence = buildPunctuation(sentence, textIsDevanagari).replace(keyword, fakeTerm);
          questions.push({
            id: uid('nt-a'),
            section: 'A',
            kind: 'true_false',
            marks: bpA.marksPerQuestion,
            text: `${strings.questionStems.trueFalseLead} "${falseSentence}"`,
            answer: `${uiLocale === 'hi' ? 'असत्य' : uiLocale === 'mr' ? 'चूक' : 'False'} (${keyword} ≠ ${fakeTerm})`,
            sourceTag: 'notes',
          });
        } else {
          questions.push({
            id: uid('nt-a'),
            section: 'A',
            kind: 'true_false',
            marks: bpA.marksPerQuestion,
            text: `${strings.questionStems.trueFalseLead} "${buildPunctuation(sentence, textIsDevanagari)}"`,
            answer: uiLocale === 'hi' ? 'सत्य' : uiLocale === 'mr' ? 'बरोबर' : 'True',
            sourceTag: 'notes',
          });
        }
      }
    }
  }

  // ----- Section B: Very Short Answer (Define / Brief Explanation) -----
  const bpB = blueprint.B;
  if (bpB.enabled && bpB.count > 0) {
    for (let i = 0; i < bpB.count; i++) {
      const sentence = sentences[(i + 1) % sentences.length];
      const subjectTerm =
        extractDefinitionSubject(sentence, textIsDevanagari) ||
        pickKeywordInSentence(sentence, rankedTerms, textIsDevanagari) ||
        rankedTerms[i % Math.max(1, rankedTerms.length)] ||
        'key concept';

      const prompt =
        i % 2 === 0
          ? `${strings.questionStems.define} ${subjectTerm}.`
          : `${strings.questionStems.shortWhy} ${subjectTerm}.`;

      questions.push({
        id: uid('nt-b'),
        section: 'B',
        kind: 'short',
        marks: bpB.marksPerQuestion,
        text: prompt,
        answer: buildPunctuation(sentence, textIsDevanagari),
        markingScheme: [
          uiLocale === 'hi'
            ? `सटीक परिभाषा / मुख्य बिंदु — ${bpB.marksPerQuestion} अंक`
            : uiLocale === 'mr'
              ? `अचूक व्याख्या / मुख्य मुद्दा — ${bpB.marksPerQuestion} गुण`
              : `Accurate definition / core point — ${bpB.marksPerQuestion} marks`,
        ],
        sourceTag: 'notes',
      });
    }
  }

  // ----- Section C: Short Answer (Combine 2 related sentences in answer key) -----
  const bpC = blueprint.C;
  if (bpC.enabled && bpC.count > 0) {
    for (let i = 0; i < bpC.count; i++) {
      const s1 = sentences[(i * 2) % sentences.length];
      const s2 = sentences[(i * 2 + 1) % sentences.length];
      const term =
        extractDefinitionSubject(s1, textIsDevanagari) ||
        pickKeywordInSentence(s1, rankedTerms, textIsDevanagari) ||
        rankedTerms[(i + 2) % Math.max(1, rankedTerms.length)] ||
        'concept';
      const cleanAnswer = s1 === s2
        ? buildPunctuation(s1, textIsDevanagari)
        : `${buildPunctuation(s1, textIsDevanagari)} ${buildPunctuation(s2, textIsDevanagari)}`;

      questions.push({
        id: uid('nt-c'),
        section: 'C',
        kind: 'short',
        marks: bpC.marksPerQuestion,
        text: `${strings.questionStems.explain} ${term}.`,
        answer: cleanAnswer,
        markingScheme: [
          uiLocale === 'hi'
            ? `मुख्य अवधारणा की व्याख्या — ${Math.max(1, bpC.marksPerQuestion - 1)} अंक`
            : uiLocale === 'mr'
              ? `मुख्य संकल्पनेचे स्पष्टीकरण — ${Math.max(1, bpC.marksPerQuestion - 1)} गुण`
              : `Explanation of core concept — ${Math.max(1, bpC.marksPerQuestion - 1)} marks`,
          uiLocale === 'hi'
            ? 'सही उदाहरण / सहायक तथ्य — 1 अंक'
            : uiLocale === 'mr'
              ? 'योग्य उदाहरण / पूरक माहिती — 1 गुण'
              : 'Supporting fact / example from text — 1 mark',
        ],
        sourceTag: 'notes',
      });
    }
  }

  // ----- Section D: Long Answer with optional internal OR choice -----
  const bpD = blueprint.D;
  if (bpD.enabled && bpD.count > 0) {
    for (let i = 0; i < bpD.count; i++) {
      const start = (i * 3) % sentences.length;
      const chunk = [
        sentences[start],
        sentences[(start + 1) % sentences.length],
        sentences[(start + 2) % sentences.length],
      ].filter((v, idx, arr) => arr.indexOf(v) === idx);
      const focusTerm =
        extractDefinitionSubject(chunk[0], textIsDevanagari) ||
        pickKeywordInSentence(chunk[0], rankedTerms, textIsDevanagari) ||
        rankedTerms[0] ||
        'chapter topic';

      const altStart = (start + 3) % sentences.length;
      const altChunk = [
        sentences[altStart],
        sentences[(altStart + 1) % sentences.length],
      ].filter((v, idx, arr) => arr.indexOf(v) === idx);
      const altTerm =
        extractDefinitionSubject(altChunk[0], textIsDevanagari) ||
        pickKeywordInSentence(altChunk[0], rankedTerms, textIsDevanagari) ||
        rankedTerms[1] ||
        'process';

      questions.push({
        id: uid('nt-d'),
        section: 'D',
        kind: 'long',
        marks: bpD.marksPerQuestion,
        text: `${strings.questionStems.longDiscuss} ${focusTerm} (${uiLocale === 'hi' ? 'संबंधित बिंदुओं और उदाहरणों सहित' : uiLocale === 'mr' ? 'योग्य मुद्दे व उदाहरणांसह' : 'include key points and examples'}).`,
        orText: bpD.includeOrChoice
          ? `${strings.questionStems.explain} ${altTerm}.`
          : undefined,
        answer: chunk.map((s) => buildPunctuation(s, textIsDevanagari)).join(' '),
        orAnswer: bpD.includeOrChoice
          ? altChunk.map((s) => buildPunctuation(s, textIsDevanagari)).join(' ')
          : undefined,
        markingScheme: [
          uiLocale === 'hi'
            ? 'परिचय व मुख्य परिभाषा — 2 अंक'
            : uiLocale === 'mr'
              ? 'ओळख व मुख्य व्याख्या — 2 गुण'
              : 'Introduction & core definition — 2 marks',
          uiLocale === 'hi'
            ? 'विस्तृत बिंदुवार स्पष्टीकरण — 2 अंक'
            : uiLocale === 'mr'
              ? 'सविस्तर मुद्द्यांसह स्पष्टीकरण — 2 गुण'
              : 'Detailed point-wise explanation — 2 marks',
          uiLocale === 'hi'
            ? 'उदाहरण / निष्कर्ष — 1 अंक'
            : uiLocale === 'mr'
              ? 'उदाहरण / निष्कर्ष — 1 गुण'
              : 'Example / summary — 1 mark',
        ],
        sourceTag: 'notes',
      });
    }
  }

  return {
    questions,
    sentenceCount: sentences.length,
    termCount: rankedTerms.length,
    detectedLocale,
  };
}
