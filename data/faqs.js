// Rich FAQ generation: answers students actually ask.
// Facts come from the exam/college record itself; unconfirmed items say so.
function examFaqs(exam) {
  const awaiting = exam.status === 'awaiting';
  const faqs = [
    { q: `When is the ${exam.name} application form coming out?`,
      a: awaiting
        ? `The official notification for the current ${exam.name} cycle has not been published yet (last verified ${exam.last_verified}). The form will open only on the official website — ${exam.official_website}. Do not trust dates on unofficial sites. Message Admission Arena on WhatsApp and we will alert you when the official notice is out.`
        : `The official schedule is announced — see the Important Dates section on this page and confirm on ${exam.official_website} before applying.` },
    { q: `Who is eligible for ${exam.name}?`, a: exam.eligibility },
    { q: `What is the exam pattern of ${exam.name}?`, a: exam.pattern },
    { q: `What is the syllabus of ${exam.name}?`, a: exam.syllabus },
    { q: `What is the application fee for ${exam.name}?`,
      a: `${exam.application_fee} Always pay only through the official website ${exam.official_website}.` },
    { q: `How does counselling/admission work after ${exam.name}?`, a: exam.counselling },
    { q: `Which documents should I keep ready for ${exam.name}?`,
      a: 'Generally: Class 10 and 12 marksheets/certificates, photo ID (Aadhaar), recent photograph and signature in the prescribed format, category certificate (SC/ST/OBC/EWS) and domicile certificate where applicable, and income certificate for fee-waiver schemes. The exact list is given in the official Information Bulletin — keep scanned copies ready before the form opens.' },
    { q: `Is there negative marking in ${exam.name}?`,
      a: 'Marking scheme and negative marking are notified in the official Information Bulletin for each cycle. Check the pattern section above and the official website for the current cycle before the exam.' },
    { q: `Can Admission Arena help me with ${exam.name} admission?`,
      a: `Yes. Admission Arena helps students with exam selection, college and branch shortlisting, counselling choice filling and admission procedures. Message us on WhatsApp at 8240227815 with your ${exam.name} query.` },
  ];
  const extra = {
    'wbjee': [
      { q:'What rank do I need for CSE in a good Kolkata college through WBJEE?', a:'As a historical guide (WBJEE 2026, Round 3, General, All India quota): Heritage CSE closed at 3,204, Techno Main Salt Lake at 5,830, HIT Haldia at 12,532, Narula at 15,851, RCCIIT at 21,543 and MCKV at 31,199. Cutoffs change every year — use our College Predictor for a rank-wise list and treat it as a guide, not a guarantee.' },
      { q:'Is IEM Kolkata available through WBJEE counselling?', a:'No. IEM Kolkata admits B.Tech students through IEMJEE, its own entrance exam — IEM is not part of WBJEE counselling. A WBJEE or JEE Main rank alone does not give a seat at IEM; top ranks may only earn a tuition waiver as per institute rules, admission still comes through IEMJEE.' },
      { q:'What is the difference between Home State and All India quota in WBJEE?', a:'In WBJEE counselling, private institutes have Home State quota seats for West Bengal domicile students and All India quota seats open to all. Government institutes generally require West Bengal domicile. Quota-wise closing ranks differ, so check the quota while comparing cutoffs.' },
      { q:'How does WBJEE choice filling work?', a:'After results, register for counselling on wbjeeb.nic.in, pay the counselling fee, fill college-branch choices in order of preference, lock them, and check seat allotment in each round. If allotted, pay the seat acceptance fee, verify documents and report to the institute. Choice order matters a lot — message us on WhatsApp for help with your choice list.' },
    ],
    'jee-main': [
      { q:'Can I appear in both JEE Main sessions?', a:'Yes. JEE Main is held in two sessions (January and April) and the better of the two scores is used for ranking, as per NTA rules.' },
      { q:'What if I miss JEE Main Session 1?', a:'You can still apply for Session 2 (April) when its application window opens. Check the Important Dates on this page and jeemain.nta.nic.in.' },
      { q:'Which colleges can I get through JEE Main?', a:'NITs, IIITs and GFTIs through JoSAA/CSAB counselling, plus many state and private institutes that accept JEE Main scores through their own process — including several West Bengal colleges with a JEE Main quota.' },
    ],
    'neet-ug': [
      { q:'Is NEET compulsory for MBBS admission in private colleges?', a:'Yes. NEET UG is mandatory for MBBS/BDS admission in government and private medical colleges across India, including management and NRI quota seats.' },
      { q:'How does NEET counselling work in West Bengal?', a:'All India Quota seats are counselled by MCC; West Bengal state quota seats are counselled by WBMCC. You must register separately for each counselling you want to participate in.' },
    ],
    'cuet-ug': [
      { q:'Which subjects should I choose in CUET UG?', a:'Choose domain subjects matching the eligibility of your target university programmes. Subject mapping mistakes are the most common reason for rejection — check each university requirement before filling the form, or ask us on WhatsApp.' },
    ],
    'kiitee': [
      { q:'How many phases does KIITEE have?', a:'KIIT announces KIITEE phases on kiit.ac.in for each cycle. Apply only through the official website and check phase dates there; this page is updated only after official announcement.' },
    ],
  };
  return [...(extra[exam.slug] || []), ...faqs];
}

function collegeFaqs(college, cutoffs) {
  const cse = cutoffs.find(c => c.branch === 'CSE') || cutoffs[0];
  const faqs = [
    { q: `How can I get admission in ${college.name}?`, a: college.admission_routes },
    { q: `What is the fee structure of ${college.name}?`, a: college.fees },
    { q: `What branches are available at ${college.name}?`, a: college.courses },
    { q: `What is the placement record of ${college.name}?`, a: college.placement },
    { q: `Where is ${college.name} located?`, a: `${college.location}. Check the official website ${college.official_website} for campus visit and contact details.` },
    { q: `Is hostel facility available at ${college.name}?`,
      a: `Hostel availability, fees and rules change by academic year. Confirm current hostel details directly on the official website ${college.official_website} or ask Admission Arena on WhatsApp and we will help you verify.` },
    { q: `Can I change my branch later at ${college.name}?`,
      a: 'Branch change, where permitted, depends on university/institute rules, first-year performance and vacant seats. It is never guaranteed at admission time — choose a branch you are willing to continue, and confirm the current policy with the institute.' },
    { q: `Is management quota admission available at ${college.name}?`,
      a: 'Management quota seats, where available, are filled as per state/institute rules and usually still require an entrance rank and eligibility. Beware of agents promising guaranteed seats for cash — always verify with the institute and keep payment receipts. Talk to Admission Arena on WhatsApp before paying anyone.' },
  ];
  if (cse) faqs.splice(1, 0, {
    q: `What ${cse.exam} rank is needed for ${cse.branch} at ${college.name}?`,
    a: `In ${cse.exam} ${cse.year} (${cse.round}, ${cse.category}, ${cse.quota} quota), ${cse.branch} closed at rank ${cse.closing_rank.toLocaleString('en-IN')}. This is historical data and a guide for the next cycle, not a guarantee — cutoffs move every year with seats, applicants and preferences.`,
  });
  return faqs;
}

const siteFaqs = [
  { q:'How do I choose the right engineering college?', a:'Compare colleges on verified facts: total 4-year fees, branch-wise closing ranks, placement data from official/NIRF sources, location, hostel and your career goal — not only social media hype or ranking lists. Admission Arena helps you shortlist by rank, budget and branch on WhatsApp.' },
  { q:'What documents are needed for BTech admission counselling?', a:'Typically: Class 10 and 12 marksheets, admit card and rank card of the entrance exam, photo ID, domicile certificate (for state quota), category certificate if applicable, income certificate for TFW/fee waiver, photographs and allotment letter. The exact list is published by the counselling authority each cycle.' },
  { q:'What is TFW (Tuition Fee Waiver) in WBJEE counselling?', a:'TFW is a scheme under which eligible students from economically weaker families get tuition fee waiver in participating institutes, subject to income criteria and seat availability notified by WBJEEB/state government. Check the current bulletin for income limits and documents.' },
  { q:'Can I get BTech admission without JEE or WBJEE?', a:'Some private universities admit through their own entrance tests (for example IEMJEE for IEM Kolkata, KIITEE, SRMJEEE, VITEEE, BITSAT, MET) and some through Class 12 merit as per their rules. Each route has its own eligibility — ask us on WhatsApp for options matching your marks and budget.' },
  { q:'What is the difference between CSE, CSE (AI & ML), IT and ECE?', a:'CSE covers core computing; CSE specialisations add focused subjects like AI/ML or Data Science; IT is similar to CSE with more emphasis on information systems; ECE focuses on electronics and communication with some computing. Placements overlap heavily in IT companies — choose by interest, college quality and cutoff, not name alone.' },
  { q:'How much does BTech cost in a private college in West Bengal?', a:'It varies widely by institute and branch, and fees are revised by academic year. Always check the current official fee structure, hostel and other charges on the institute website before admission. College pages on this site list fees only where verified from official sources, with a note to confirm the current figure with the institute.' },
  { q:'Is management quota admission safe?', a:'Management quota is a legitimate route only when done through the institute under state rules, with eligibility, rank requirements and proper receipts. Never pay cash to unknown agents promising guaranteed admission. Verify directly with the institute — Admission Arena can help you check.' },
  { q:'When should I start preparing for entrance exams?', a:'For JEE/WBJEE/NEET, Class 11 is the ideal start, but focused Class 12 preparation with previous-year questions still works for many state and private exams. Tell us your class and target exam on WhatsApp for a realistic plan.' },
  { q:'Does Admission Arena charge for guidance?', a:'Initial guidance on WhatsApp is free — ask your question and we will explain your options. Any paid service, if applicable, is explained clearly before you decide. No hidden charges.' },
  { q:'How do I contact Admission Arena?', a:'Message us on WhatsApp at 8240227815 (fastest), email gauravsingh03nov@gmail.com, or use the enquiry form on this website. Share your exam, rank/marks, preferred branch and budget for faster, personalised guidance.' },
];

module.exports = { examFaqs, collegeFaqs, siteFaqs };
