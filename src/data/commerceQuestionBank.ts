import type { BankEntry } from './questionBank';

export const COMMERCE_QUESTION_BANK: BankEntry[] = [
  // ====================================================================
  // ACCOUNTANCY — CBSE CLASS 11 & CLASS 12 (NCERT PATTERN)
  // ====================================================================
  {
    id: 'acc-a1',
    subject: 'accountancy',
    classes: [11],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'Which accounting principle states that a business is treated as a separate unit distinct from its owner?',
      hi: 'कौन-सा लेखांकन सिद्धांत यह मानता है कि व्यवसाय अपने स्वामी से पृथक एक स्वतंत्र इकाई है?',
      mr: 'कोणते लेखांकन तत्त्व असे सांगते की व्यवसाय हा त्याच्या मालकापासून वेगळा मानला जातो?',
    },
    options: {
      en: ['Money Measurement Concept', 'Business Entity Concept', 'Going Concern Concept', 'Dual Aspect Concept'],
      hi: ['मुद्रा मापन अवधारणा', 'व्यावसायिक इकाई अवधारणा', 'निरंतरता अवधारणा', 'द्विपक्षीय अवधारणा'],
      mr: ['मुद्रा मापन संकल्पना', 'व्यावसायिक अस्तित्व संकल्पना', 'सातत्य संकल्पना', 'द्वि-नोंद संकल्पना'],
    },
    answer: {
      en: '(b) Business Entity Concept',
      hi: '(ब) व्यावसायिक इकाई अवधारणा',
      mr: '(ब) व्यावसायिक अस्तित्व संकल्पना',
    },
  },
  {
    id: 'acc-a2',
    subject: 'accountancy',
    classes: [11],
    section: 'A',
    kind: 'assertion_reason',
    defaultMarks: 1,
    text: {
      en: 'Assertion (A): Depreciation is charged on fixed tangible assets every year.\nReason (R): Depreciation is a non-cash expense that allocates the cost of an asset over its useful life.',
      hi: 'अभिकथन (A): स्थायी मूर्त संपत्तियों पर प्रतिवर्ष मूल्यह्रास लगाया जाता है।\nकारण (R): मूल्यह्रास एक गैर-नकद व्यय है जो संपत्ति की लागत को उसके उपयोगी जीवन में बाँटता है।',
      mr: 'विधान (A): स्थिर मूर्त मालमत्तेवर दरवर्षी घसारा आकारला जातो.\nकारण (R): घसारा हा एक रोख-रहित खर्च असून तो मालमत्तेची किंमत तिच्या उपयुक्त आयुष्यमानात विभागतो.',
    },
    options: {
      en: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is not the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true',
      ],
      hi: [
        'A और R दोनों सत्य हैं तथा R, A की सही व्याख्या है',
        'A और R दोनों सत्य हैं परन्तु R, A की सही व्याख्या नहीं है',
        'A सत्य है परन्तु R असत्य है',
        'A असत्य है परन्तु R सत्य है',
      ],
      mr: [
        'A आणि R दोन्ही सत्य असून R हे A चे अचूक स्पष्टीकरण आहे',
        'A आणि R दोन्ही सत्य आहेत परंतु R हे A चे अचूक स्पष्टीकरण नाही',
        'A सत्य परंतु R असत्य आहे',
        'A असत्य परंतु R सत्य आहे',
      ],
    },
    answer: {
      en: '(a) Both A and R are true and R is the correct explanation of A',
      hi: '(अ) A और R दोनों सत्य हैं तथा R, A की सही व्याख्या है',
      mr: '(अ) A आणि R दोन्ही सत्य असून R हे A चे अचूक स्पष्टीकरण आहे',
    },
  },
  {
    id: 'acc-a3',
    subject: 'accountancy',
    classes: [12],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'In the absence of a Partnership Deed, interest on a partner’s loan to the firm is allowed at:',
      hi: 'साझेदारी संलेख के अभाव में साझेदार द्वारा फर्म को दिए गए ऋण पर ब्याज किस दर से दिया जाता है?',
      mr: 'भागीदारी कराराच्या अभावी भागीदाराने संस्थेस दिलेल्या कर्जावर व्याज कोणत्या दराने दिले जाते?',
    },
    options: {
      en: ['6% p.a.', '8% p.a.', '10% p.a.', 'No interest is allowed'],
      hi: ['6% वार्षिक', '8% वार्षिक', '10% वार्षिक', 'कोई ब्याज नहीं'],
      mr: ['द.सा.द.शे. 6%', 'द.सा.द.शे. 8%', 'द.सा.द.शे. 10%', 'व्याज दिले जात नाही'],
    },
    answer: { en: '(a) 6% p.a.', hi: '(अ) 6% वार्षिक', mr: '(अ) द.सा.द.शे. 6%' },
  },
  {
    id: 'acc-a4',
    subject: 'accountancy',
    classes: [12],
    section: 'A',
    kind: 'assertion_reason',
    defaultMarks: 1,
    text: {
      en: 'Assertion (A): Sacrificing ratio is calculated at the time of admission of a new partner.\nReason (R): The new partner compensates old partners for their sacrificed share of profit in the sacrificing ratio.',
      hi: 'अभिकथन (A): नए साझेदार के प्रवेश के समय त्याग अनुपात की गणना की जाती है।\nकारण (R): नया साझेदार पुराने साझेदारों को उनके त्यागे गए लाभ भाग के लिए त्याग अनुपात में क्षतिपूर्ति करता है।',
      mr: 'विधान (A): नवीन भागीदाराच्या प्रवेशाच्या वेळी त्याग गुणोत्तराची गणना केली जाते.\nकारण (R): नवीन भागीदार जुन्या भागीदारांना त्यांच्या त्याग केलेल्या नफ्याच्या हिश्श्याबद्दल त्याग गुणोत्तरात भरपाई देतो.',
    },
    options: {
      en: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is not the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true',
      ],
    },
    answer: { en: '(a) Both A and R are true and R is the correct explanation of A' },
  },
  {
    id: 'acc-a5',
    subject: 'accountancy',
    classes: [12],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'When forfeited shares are reissued at a discount, the maximum discount allowed cannot exceed:',
      hi: 'जब हरण किए गए अंशों को बट्टे पर पुनः निर्गमित किया जाता है, तो अधिकतम बट्टा किससे अधिक नहीं हो सकता?',
      mr: 'जप्त केलेले भाग सवलतीवर पुन्हा विक्रीस काढल्यास कमाल सवलत कशापेक्षा जास्त असू शकत नाही?',
    },
    options: {
      en: [
        '10% of face value',
        'Amount forfeited on those shares',
        'Called-up capital',
        'Securities Premium balance',
      ],
    },
    answer: { en: '(b) Amount forfeited on those shares' },
  },
  {
    id: 'acc-a6',
    subject: 'accountancy',
    classes: [11, 12],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'Under Schedule III of the Companies Act, 2013, "Proposed Dividend" is shown under:',
      hi: 'कंपनी अधिनियम 2013 की अनुसूची III के अंतर्गत "प्रस्तावित लाभांश" को कहाँ दर्शाया जाता है?',
      mr: 'कंपनी कायदा 2013 च्या अनुसूची III नुसार "प्रस्तावित लाभांश" कुठे दाखवला जातो?',
    },
    options: {
      en: [
        'Short-term Provisions',
        'Contingent Liabilities in Notes to Accounts',
        'Other Current Liabilities',
        'Reserves and Surplus',
      ],
    },
    answer: { en: '(b) Contingent Liabilities in Notes to Accounts' },
  },
  {
    id: 'acc-b1',
    subject: 'accountancy',
    classes: [11],
    section: 'B',
    kind: 'short',
    defaultMarks: 3,
    text: {
      en: 'Pass Journal Entries for the following transactions in the books of Ramesh Traders:\n(i) Purchased goods on credit from Mahesh ₹ 24,000.\n(ii) Goods costing ₹ 4,000 withdrawn for personal use.\n(iii) Paid ₹ 23,500 to Mahesh in full settlement.',
      hi: 'रमेश ट्रेडर्स की पुस्तकों में निम्नलिखित लेन-देनों की रोजनामचा प्रविष्टियाँ कीजिए:\n(i) महेश से ₹ 24,000 का उधार माल खरीदा।\n(ii) ₹ 4,000 लागत का माल निजी उपयोग हेतु निकाला।\n(iii) महेश को पूर्ण भुगतान में ₹ 23,500 नकद दिए।',
      mr: 'रमेश ट्रेडर्सच्या पुस्तकांमध्ये खालील व्यवहारांच्या रोजकीर्द नोंदी करा:\n(i) महेशकडून ₹ 24,000 चा माल उधार खरेदी केला.\n(ii) ₹ 4,000 किमतीचा माल वैयक्तिक वापरासाठी काढला.\n(iii) महेशला पूर्ण चुकते म्हणून ₹ 23,500 रोख दिले.',
    },
    answer: {
      en: 'Three compound/simple journal entries recorded in chronological order with narrations:',
      hi: 'रोजनामचा प्रविष्टियाँ (Journal Entries):',
      mr: 'रोजकीर्द नोंदी (Journal Entries):',
    },
    answerTableData: {
      caption: 'Journal of Ramesh Traders',
      headers: ['Date', 'Particulars', 'L.F.', 'Debit (₹)', 'Credit (₹)'],
      rows: [
        ['(i)', 'Purchases A/c ...Dr.\n  To Mahesh A/c\n(Credit purchases from Mahesh)', '', '24,000', '24,000'],
        ['(ii)', 'Drawings A/c ...Dr.\n  To Purchases A/c\n(Goods withdrawn for personal use)', '', '4,000', '4,000'],
        ['(iii)', 'Mahesh A/c ...Dr.\n  To Cash A/c\n  To Discount Received A/c\n(Full settlement made)', '', '24,000', '23,500\n500'],
      ],
    },
    markingScheme: {
      en: ['1 mark for each correct Journal Entry with narration'],
    },
  },
  {
    id: 'acc-b2',
    subject: 'accountancy',
    classes: [12],
    section: 'B',
    kind: 'short',
    defaultMarks: 3,
    text: {
      en: 'A and B are partners sharing profits in the ratio of 3:2. The firm earned average profits of ₹ 1,80,000 over the last 4 years. Normal rate of return is 10% and capital employed is ₹ 12,00,000. Calculate Goodwill at 3 years’ purchase of Super Profit.',
    },
    answer: {
      en: 'Normal Profit = 10% of ₹ 12,00,000 = ₹ 1,20,000.\nSuper Profit = Average Profit − Normal Profit = 1,80,000 − 1,20,000 = ₹ 60,000.\nGoodwill = ₹ 60,000 × 3 = ₹ 1,80,000.',
    },
    markingScheme: {
      en: ['Normal Profit — 1 mark', 'Super Profit — 1 mark', 'Goodwill valuation — 1 mark'],
    },
  },
  {
    id: 'acc-c1',
    subject: 'accountancy',
    classes: [11],
    section: 'C',
    kind: 'case_study',
    defaultMarks: 4,
    text: {
      en: 'Case-Based Question: On 1st April 2025, Zenith Ltd. purchased Machinery for ₹ 2,00,000 and paid ₹ 20,000 for its installation. The company charges depreciation @ 10% p.a. on Straight Line Method and closes books on 31st March every year.\nPrepare Machinery Account for the first two years (2025–26 and 2026–27).',
    },
    answer: {
      en: 'Total Cost = ₹ 2,00,000 + ₹ 20,000 = ₹ 2,20,000. Annual Depreciation = 10% of ₹ 2,20,000 = ₹ 22,000.',
    },
    answerTableData: {
      caption: 'Dr.                    Machinery Account                    Cr.',
      headers: ['Date', 'Particulars (Dr.)', 'Amount (₹)', 'Date', 'Particulars (Cr.)', 'Amount (₹)'],
      rows: [
        ['2025 Apr 1', 'To Bank A/c (2,00,000 + 20,000)', '2,20,000', '2026 Mar 31', 'By Depreciation A/c', '22,000'],
        ['', '', '', '2026 Mar 31', 'By Balance c/d', '1,98,000'],
        ['', 'Total', '2,20,000', '', 'Total', '2,20,000'],
        ['2026 Apr 1', 'To Balance b/d', '1,98,000', '2027 Mar 31', 'By Depreciation A/c', '22,000'],
        ['', '', '', '2027 Mar 31', 'By Balance c/d', '1,76,000'],
        ['', 'Total', '1,98,000', '', 'Total', '1,98,000'],
      ],
    },
    markingScheme: {
      en: ['Capitalising installation charges — 1 mark', 'Year 1 Ledger postings & balance — 1.5 marks', 'Year 2 Ledger postings & closing balance — 1.5 marks'],
    },
  },
  {
    id: 'acc-c2',
    subject: 'accountancy',
    classes: [12],
    section: 'C',
    kind: 'case_study',
    defaultMarks: 4,
    text: {
      en: 'Case-Based Question: Star Tech Ltd. forfeited 500 equity shares of ₹ 10 each issued at par, on which ₹ 7 per share was called up (including ₹ 2 on allotment), for non-payment of allotment money of ₹ 2 per share and first call of ₹ 2 per share. Later, 300 of these shares were reissued as ₹ 7 paid-up for ₹ 6 per share.\nPass necessary Journal Entries for forfeiture and reissue of shares.',
    },
    answer: {
      en: 'Amount received per share = ₹ 7 − (₹ 2 + ₹ 2) = ₹ 3. Capital Reserve on 300 reissued shares = (300 × ₹ 3) − (300 × ₹ 1) = ₹ 600.',
    },
    answerTableData: {
      caption: 'Journal of Star Tech Ltd.',
      headers: ['S.No.', 'Particulars', 'L.F.', 'Debit (₹)', 'Credit (₹)'],
      rows: [
        ['1', 'Share Capital A/c (500 × ₹7) ...Dr.\n  To Share Allotment A/c (500 × ₹2)\n  To Share First Call A/c (500 × ₹2)\n  To Share Forfeiture A/c (500 × ₹3)', '', '3,500', '1,000\n1,000\n1,500'],
        ['2', 'Bank A/c (300 × ₹6) ...Dr.\nShare Forfeiture A/c (300 × ₹1) ...Dr.\n  To Share Capital A/c (300 × ₹7)', '', '1,800\n300', '2,100'],
        ['3', 'Share Forfeiture A/c ...Dr.\n  To Capital Reserve A/c', '', '600', '600'],
      ],
    },
    markingScheme: {
      en: ['Forfeiture entry — 1.5 marks', 'Reissue entry — 1.5 marks', 'Transfer to Capital Reserve — 1 mark'],
    },
  },
  {
    id: 'acc-d1',
    subject: 'accountancy',
    classes: [12],
    section: 'D',
    kind: 'long',
    defaultMarks: 6,
    text: {
      en: 'X and Y are partners sharing profits in the ratio of 3:2. Their Balance Sheet as at 31st March 2026 was as follows. They admit Z for 1/5th share on the terms: (i) Z brings ₹ 80,000 as capital and ₹ 20,000 as his share of goodwill; (ii) Machinery is appreciated by ₹ 15,000 and Provision for Doubtful Debts is created @ 5% on Debtors.\nPrepare Revaluation Account, Partners’ Capital Accounts, and the Balance Sheet of the reconstituted firm.',
    },
    tableData: {
      caption: 'Balance Sheet of X and Y as at 31st March 2026',
      headers: ['Liabilities', 'Amount (₹)', 'Assets', 'Amount (₹)'],
      rows: [
        ['Creditors', '40,000', 'Cash at Bank', '30,000'],
        ['General Reserve', '25,000', 'Debtors', '60,000'],
        ['Capital A/cs:', '', 'Stock', '55,000'],
        ['  X: 1,20,000 | Y: 90,000', '2,10,000', 'Machinery', '1,30,000'],
        ['Total', '2,75,000', 'Total', '2,75,000'],
      ],
    },
    orText: {
      en: 'Kaveri Ltd. invited applications for 20,000 equity shares of ₹ 10 each at a premium of ₹ 2 per share payable as: ₹ 3 on Application, ₹ 5 on Allotment (including premium), and ₹ 4 on First & Final Call. Applications were received for 28,000 shares. Pro-rata allotment was made to 25,000 applicants and remaining applications were rejected. Pass Journal Entries in the books of Kaveri Ltd.',
    },
    answer: {
      en: 'Revaluation Profit = ₹ 15,000 − ₹ 3,000 = ₹ 12,000 (X: ₹ 7,200; Y: ₹ 4,800). General Reserve distributed in 3:2 (X: ₹ 15,000; Y: ₹ 10,000). Goodwill ₹ 20,000 credited in 3:2 (X: ₹ 12,000; Y: ₹ 8,000). Closing Capitals: X ₹ 1,54,200; Y ₹ 1,12,800; Z ₹ 80,000.',
    },
    answerTableData: {
      caption: 'Balance Sheet of Reconstituted Firm (X, Y & Z)',
      headers: ['Liabilities', 'Amount (₹)', 'Assets', 'Amount (₹)'],
      rows: [
        ['Creditors', '40,000', 'Cash at Bank (30k+80k+20k)', '1,30,000'],
        ['Capital A/cs: X', '1,54,200', 'Debtors 60,000 − Prov. 3,000', '57,000'],
        ['Capital A/cs: Y', '1,12,800', 'Stock', '55,000'],
        ['Capital A/cs: Z', '80,000', 'Machinery (1,30,000 + 15,000)', '1,45,000'],
        ['Total', '3,87,000', 'Total', '3,87,000'],
      ],
    },
    markingScheme: {
      en: ['Revaluation Account — 1.5 marks', 'Partners’ Capital Accounts — 2.5 marks', 'New Balance Sheet — 2 marks'],
    },
  },
  {
    id: 'acc-d2',
    subject: 'accountancy',
    classes: [11],
    section: 'D',
    kind: 'long',
    defaultMarks: 6,
    text: {
      en: 'From the following Trial Balance balances of Kapoor Enterprises as on 31st March 2026, prepare Trading and Profit & Loss Account and Balance Sheet.\nAdjustments: (i) Closing Stock was valued at ₹ 35,000; (ii) Depreciate Furniture @ 10% p.a.; (iii) Outstanding Salaries ₹ 4,000.',
    },
    tableData: {
      caption: 'Trial Balance Extract as at 31st March 2026',
      headers: ['Debit Balances', '₹', 'Credit Balances', '₹'],
      rows: [
        ['Opening Stock', '22,000', 'Sales', '1,95,000'],
        ['Purchases', '1,10,000', 'Capital', '1,20,000'],
        ['Salaries', '24,000', 'Sundry Creditors', '28,000'],
        ['Furniture', '40,000', 'Commission Received', '5,000'],
        ['Debtors & Cash', '1,52,000', '', ''],
        ['Total', '3,48,000', 'Total', '3,48,000'],
      ],
    },
    orText: {
      en: 'Prepare a Bank Reconciliation Statement of M/s Sharma Brothers as on 31st December 2026:\n(i) Debit balance as per Cash Book ₹ 42,500.\n(ii) Cheques issued for ₹ 12,000 not yet presented for payment.\n(iii) Cheques deposited into bank for ₹ 8,500 not yet credited.\n(iv) Bank charges debited by bank ₹ 350 not recorded in Cash Book.',
    },
    answer: {
      en: 'Gross Profit = (1,95,000 + 35,000) − (22,000 + 1,10,000) = ₹ 98,000. Net Profit = 98,000 + 5,000 − (28,000 + 4,000) = ₹ 71,000.',
    },
    answerTableData: {
      caption: 'Balance Sheet as at 31st March 2026',
      headers: ['Liabilities', 'Amount (₹)', 'Assets', 'Amount (₹)'],
      rows: [
        ['Capital (1,20,000 + NP 71,000)', '1,91,000', 'Furniture (40,000 − 4,000)', '36,000'],
        ['Sundry Creditors', '28,000', 'Closing Stock', '35,000'],
        ['Outstanding Salaries', '4,000', 'Debtors & Cash', '1,52,000'],
        ['Total', '2,23,000', 'Total', '2,23,000'],
      ],
    },
    markingScheme: {
      en: ['Trading Account (Gross Profit) — 2 marks', 'Profit & Loss Account (Net Profit) — 2 marks', 'Balance Sheet — 2 marks'],
    },
  },

  // ====================================================================
  // ECONOMICS — CBSE CLASS 11 & CLASS 12 (NCERT PATTERN)
  // ====================================================================
  {
    id: 'eco-a1',
    subject: 'economics',
    classes: [11],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'Which of the following is the shape of a Production Possibility Curve (PPC) when Marginal Opportunity Cost is increasing?',
      hi: 'जब सीमांत अवसर लागत बढ़ती है, तो उत्पादन संभावना वक्र (PPC) का आकार कैसा होता है?',
      mr: 'सीमांत पर्यायी खर्च वाढत असताना उत्पादन शक्यता वक्राचा (PPC) आकार कसा असतो?',
    },
    options: {
      en: ['Convex to the origin', 'Concave to the origin', 'Downward sloping straight line', 'Horizontal straight line'],
      hi: ['मूल बिंदु के प्रति उत्तल', 'मूल बिंदु के प्रति अवतल', 'नीचे गिरती सीधी रेखा', 'क्षैतिज सीधी रेखा'],
      mr: ['मूळबिंदूशी बहिर्वक्र', 'मूळबिंदूशी अंतर्वक्र', 'खाली उतरणारी सरळ रेषा', 'आडवी सरळ रेषा'],
    },
    answer: {
      en: '(b) Concave to the origin',
      hi: '(ब) मूल बिंदु के प्रति अवतल',
      mr: '(ब) मूळबिंदूशी अंतर्वक्र',
    },
  },
  {
    id: 'eco-a2',
    subject: 'economics',
    classes: [11, 12],
    section: 'A',
    kind: 'assertion_reason',
    defaultMarks: 1,
    text: {
      en: 'Assertion (A): Demand for a commodity with several close substitutes is relatively elastic.\nReason (R): Consumers easily shift to alternative goods when the price of such a commodity rises.',
      hi: 'अभिकथन (A): निकट स्थानापन्न वस्तुओं वाली वस्तु की माँग अपेक्षाकृत लोचदार होती है।\nकारण (R): कीमत बढ़ने पर उपभोक्ता आसानी से वैकल्पिक वस्तुओं की ओर मुड़ जाते हैं।',
      mr: 'विधान (A): जवळचे पर्याय उपलब्ध असलेल्या वस्तूची मागणी लवचिक असते.\nकारण (R): अशा वस्तूची किंमत वाढल्यास ग्राहक सहजपणे पर्यायी वस्तूंकडे वळतात.',
    },
    options: {
      en: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is not the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true',
      ],
    },
    answer: { en: '(a) Both A and R are true and R is the correct explanation of A' },
  },
  {
    id: 'eco-a3',
    subject: 'economics',
    classes: [12],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'If Legal Reserve Ratio (LRR) is 20%, what is the value of the Money Multiplier?',
      hi: 'यदि वैधानिक आरक्षित अनुपात (LRR) 20% है, तो मुद्रा गुणक (Money Multiplier) का मान क्या होगा?',
      mr: 'कायदेशीर राखीव प्रमाण (LRR) 20% असल्यास मुद्रा गुणकाची किंमत किती असेल?',
    },
    options: { en: ['2', '4', '5', '10'] },
    answer: { en: '(c) 5 (Money Multiplier = 1 / LRR = 1 / 0.20 = 5)' },
  },
  {
    id: 'eco-a4',
    subject: 'economics',
    classes: [12],
    section: 'A',
    kind: 'assertion_reason',
    defaultMarks: 1,
    text: {
      en: 'Assertion (A): Revenue Deficit indicates that the government is borrowing to meet its day-to-day consumption expenditure.\nReason (R): Revenue Deficit arises when Revenue Expenditure exceeds Revenue Receipts.',
    },
    options: {
      en: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is not the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true',
      ],
    },
    answer: { en: '(a) Both A and R are true and R is the correct explanation of A' },
  },
  {
    id: 'eco-a5',
    subject: 'economics',
    classes: [12],
    section: 'A',
    kind: 'mcq',
    defaultMarks: 1,
    text: {
      en: 'In India, the Industrial Policy Resolution of 1956 classified industries into how many categories?',
      hi: 'भारत में 1956 के औद्योगिक नीति प्रस्ताव ने उद्योगों को कितनी श्रेणियों में वर्गीकृत किया?',
      mr: 'भारताच्या 1956 च्या औद्योगिक धोरण ठरावात उद्योगांचे किती श्रेणींमध्ये वर्गीकरण केले होते?',
    },
    options: { en: ['Two categories', 'Three categories', 'Four categories', 'Five categories'] },
    answer: { en: '(b) Three categories (Schedule A, B, and C)' },
  },
  {
    id: 'eco-b1',
    subject: 'economics',
    classes: [11],
    section: 'B',
    kind: 'short',
    defaultMarks: 3,
    text: {
      en: 'Distinguish between Microeconomics and Macroeconomics on three bases in tabular form.',
      hi: 'व्यष्टि अर्थशास्त्र और समष्टि अर्थशास्त्र के बीच तीन आधारों पर तालिका रूप में अंतर स्पष्ट कीजिए।',
      mr: 'सूक्ष्म अर्थशास्त्र आणि स्थूल अर्थशास्त्र यांतील तीन मुद्द्यांवर आधारित फरक तक्त्याच्या स्वरूपात लिहा.',
    },
    answer: { en: 'Comparison between Microeconomics and Macroeconomics:' },
    answerTableData: {
      caption: 'Microeconomics vs. Macroeconomics',
      headers: ['Basis', 'Microeconomics', 'Macroeconomics'],
      rows: [
        ['Unit of Study', 'Individual consumer, firm, or industry', 'Economy as a whole (aggregate level)'],
        ['Central Problem', 'Price determination & resource allocation', 'Determination of income & employment'],
        ['Main Tools', 'Individual Demand and Supply', 'Aggregate Demand and Aggregate Supply'],
      ],
    },
    markingScheme: { en: ['1 mark for each valid basis of distinction (3 × 1 = 3 marks)'] },
  },
  {
    id: 'eco-b2',
    subject: 'economics',
    classes: [12],
    section: 'B',
    kind: 'short',
    defaultMarks: 3,
    text: {
      en: 'Explain the "Banker’s Bank and Supervisor" function of the Reserve Bank of India (RBI).',
    },
    answer: {
      en: 'As Banker’s Bank, RBI holds cash reserves (CRR) of commercial banks, acts as Lender of Last Resort during liquidity crises, and clears inter-bank cheques. As Supervisor, RBI regulates licensing, branch expansion, liquidity, and audits commercial banks.',
    },
  },
  {
    id: 'eco-c1',
    subject: 'economics',
    classes: [11],
    section: 'C',
    kind: 'case_study',
    defaultMarks: 4,
    text: {
      en: 'Case-Based Schedule: Complete the following Cost Schedule of a firm when Total Fixed Cost (TFC) is ₹ 60, and compute Total Cost (TC) and Marginal Cost (MC) at each output level.',
    },
    tableData: {
      caption: 'Cost Schedule (in ₹)',
      headers: ['Output (Units)', 'TFC (₹)', 'TVC (₹)', 'TC (₹)', 'MC (₹)'],
      rows: [
        ['0', '60', '0', '?', '—'],
        ['1', '?', '30', '?', '?'],
        ['2', '?', '54', '?', '?'],
        ['3', '?', '84', '?', '?'],
      ],
    },
    answer: {
      en: 'TFC remains constant at ₹ 60 across all output levels. TC = TFC + TVC; MCₙ = TCₙ − TCₙ₋₁ (or TVCₙ − TVCₙ₋₁).',
    },
    answerTableData: {
      caption: 'Completed Cost Schedule (in ₹)',
      headers: ['Output (Units)', 'TFC (₹)', 'TVC (₹)', 'TC (₹)', 'MC (₹)'],
      rows: [
        ['0', '60', '0', '60', '—'],
        ['1', '60', '30', '90', '30'],
        ['2', '60', '54', '114', '24'],
        ['3', '60', '84', '144', '30'],
      ],
    },
    markingScheme: { en: ['TFC column — 1 mark', 'TC column — 1.5 marks', 'MC column — 1.5 marks'] },
  },
  {
    id: 'eco-c2',
    subject: 'economics',
    classes: [12],
    section: 'C',
    kind: 'case_study',
    defaultMarks: 4,
    text: {
      en: 'Distinguish between Revenue Expenditure and Capital Expenditure of the Government Budget with two examples each.',
    },
    answer: { en: 'Comparison of Revenue Expenditure and Capital Expenditure:' },
    answerTableData: {
      caption: 'Revenue Expenditure vs. Capital Expenditure',
      headers: ['Basis', 'Revenue Expenditure', 'Capital Expenditure'],
      rows: [
        ['Asset / Liability Impact', 'Neither creates assets nor reduces liabilities.', 'Either creates physical/financial assets or reduces liabilities.'],
        ['Nature', 'Recurring (day-to-day administration).', 'Non-recurring (long-term development).'],
        ['Examples', 'Salaries, pensions, interest payments, subsidies.', 'Building highways, metro rail, repayment of loans.'],
      ],
    },
  },
  {
    id: 'eco-d1',
    subject: 'economics',
    classes: [12],
    section: 'D',
    kind: 'long',
    defaultMarks: 6,
    text: {
      en: 'Calculate (a) Net National Product at Factor Cost (NNP_FC / National Income) and (b) Gross Domestic Product at Market Price (GDP_MP) from the following data using the Income Method:',
    },
    tableData: {
      caption: 'National Income Aggregates (₹ in Crore)',
      headers: ['S.No.', 'Particulars', 'Amount (₹ Cr.)'],
      rows: [
        ['(i)', 'Compensation of Employees', '1,800'],
        ['(ii)', 'Operating Surplus (Rent + Interest + Profit)', '1,100'],
        ['(iii)', 'Mixed Income of Self-Employed', '650'],
        ['(iv)', 'Consumption of Fixed Capital (Depreciation)', '180'],
        ['(v)', 'Net Indirect Taxes (NIT)', '220'],
        ['(vi)', 'Net Factor Income from Abroad (NFIA)', '(−) 40'],
      ],
    },
    orText: {
      en: 'Explain the working of the Investment Multiplier with the help of a numerical schedule when Marginal Propensity to Consume (MPC) = 0.8 and an initial autonomous investment of ₹ 1,000 crore is made in the economy.',
    },
    answer: {
      en: '(a) NDP_FC = Compensation of Employees + Operating Surplus + Mixed Income = 1,800 + 1,100 + 650 = ₹ 3,550 Cr.\nNNP_FC = NDP_FC + NFIA = 3,550 + (−40) = ₹ 3,510 Crore.\n(b) GDP_MP = NDP_FC + Depreciation + Net Indirect Taxes = 3,550 + 180 + 220 = ₹ 3,950 Crore.',
    },
    answerTableData: {
      caption: 'Step-by-Step Computation Summary',
      headers: ['Aggregate', 'Formula', 'Value (₹ Cr.)'],
      rows: [
        ['NDP_FC', '1,800 + 1,100 + 650', '3,550'],
        ['NNP_FC (National Income)', '3,550 + (−40)', '3,510'],
        ['GDP_MP', '3,550 + 180 + 220', '3,950'],
      ],
    },
    markingScheme: {
      en: ['NDP_FC formula & calculation — 2 marks', 'NNP_FC calculation — 2 marks', 'GDP_MP calculation — 2 marks'],
    },
  },
  {
    id: 'eco-d2',
    subject: 'economics',
    classes: [11],
    section: 'D',
    kind: 'long',
    defaultMarks: 6,
    text: {
      en: 'Explain Consumer’s Equilibrium using Indifference Curve Analysis (Ordinal Utility Approach). State the two conditions of equilibrium with a neat explanation of Marginal Rate of Substitution (MRS).',
    },
    orText: {
      en: 'Calculate Karl Pearson’s Coefficient of Correlation or Arithmetic Mean (Step-Deviation Method) for the following frequency distribution of marks scored by 50 students in Economics:',
    },
    orTableData: {
      caption: 'Marks Distribution (50 Students)',
      headers: ['Marks (Class Interval)', '0–10', '10–20', '20–30', '30–40', '40–50'],
      rows: [['Number of Students (f)', '5', '10', '18', '12', '5']],
    },
    answer: {
      en: 'A consumer attains equilibrium where the budget line is tangent to the highest attainable indifference curve. Conditions: (1) MRS_XY = P_X / P_Y (Slope of IC equals slope of Budget Line); (2) MRS_XY must be diminishing at the point of tangency (IC is convex to the origin).',
    },
    markingScheme: {
      en: ['Meaning & assumptions — 1.5 marks', 'First condition (MRS = Px/Py) — 2.5 marks', 'Second condition (Convexity / Diminishing MRS) — 2 marks'],
    },
  },
];
