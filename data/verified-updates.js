// Verified current-cycle updates (checked 21 Dec 2026 against official
// sources / reporting of official notices). Unconfirmed items stay AWAITING.
module.exports = {
  exams: {
    'viteee': {
      status: 'open', verification_status: 'Officially Announced — Applications Open',
      application_fee: '₹1,450 for India centres (non-refundable); counselling fee ₹5,900 as per VITEEE 2027 prospectus.',
      eligibility: 'Class 12 passed (2025/2026) or appearing (2027), regular/full-time with English. 60% aggregate in PCM with at least 50% in Mathematics, or 60% in PCB with at least 50% in Biology. SC/ST, J&K, Ladakh and North-East candidates: 50% aggregate.',
      pattern: 'Computer Based Test, 100 MCQs in 2 hours with sectional timers: Mathematics/Biology 40, Physics 25, Chemistry 25, English 5, Aptitude 5. +4 for correct, −1 for wrong (400 marks).',
      counselling: 'Rank from percentile-normalised scores. Centralised online counselling in phases by rank for campus (Vellore/Chennai/AP/Bhopal), programme and fee category.',
      source_url: 'https://viteee.vit.ac.in',
      source_note: 'VITEEE 2027 prospectus (revised 15 Dec 2026) on viteee.vit.ac.in: applications open 20 Oct 2026 – 31 Mar 2027; exam tentatively 27 Apr – 2 May 2027.',
      dates: [
        { event:'Application form', date:'20 Oct 2026 – 31 Mar 2027', month:'2026-10', type:'application' },
        { event:'Examination (tentative)', date:'27 Apr – 2 May 2027', month:'2027-04', type:'exam' },
        { event:'Result & counselling (tentative)', date:'2nd week of May 2027', month:'2027-05', type:'counselling' },
      ],
    },
    'comedk-uget': {
      status: 'announced', verification_status: 'Exam Date Announced — Brochure Awaited',
      source_url: 'https://www.comedk.org',
      source_note: 'COMEDK announced the UGET 2027 exam date as Saturday, 8 May 2027 (14 Dec 2026). Application dates, fee and brochure are awaited on comedk.org — previous-cycle figures are not shown as confirmed.',
      dates: [ { event:'Examination', date:'8 May 2027', month:'2027-05', type:'exam' } ],
    },
    'mht-cet': {
      status: 'announced', verification_status: 'Tentative Dates Announced — Brochure Awaited',
      pattern: 'Computer Based Test, 180 minutes per group, no negative marking. PCM: Physics 50 + Chemistry 50 (90 min), Mathematics 50 questions × 2 marks (90 min). PCB: Physics 50, Chemistry 50, Biology 100. Syllabus approx. 20% Class 11 / 80% Class 12.',
      source_url: 'https://cetcell.mahacet.org',
      source_note: 'State CET Cell announced tentative MHT CET 2027 dates (16 Nov 2026) with two attempts. Registration dates, fee and brochure are awaited on cetcell.mahacet.org.',
      dates: [
        { event:'PCB group exam (tentative)', date:'8–13 Apr and 6–8 May 2027', month:'2027-04', type:'exam' },
        { event:'PCM group exam (tentative)', date:'16–26 Apr and 10–15 May 2027', month:'2027-04', type:'exam' },
      ],
    },
    'cat': {
      status: 'expected', verification_status: 'CAT 2026 Exam Held — Result Awaited',
      application_fee: 'CAT 2026: ₹2,700 (General/EWS/NC-OBC), ₹1,350 (SC/ST/PwBD). CAT 2027 fee will be in its notification.',
      eligibility: 'Bachelor degree with at least 50% marks (45% for SC/ST/PwBD) from a recognised university, or equivalent professional qualification. Final-year students can apply provisionally. No age limit.',
      pattern: 'Computer Based Test, 120 minutes with 40 minutes per section and no section switching: Verbal Ability & Reading Comprehension, Data Interpretation & Logical Reasoning, Quantitative Ability. MCQ +3/−1, TITA +3/0.',
      source_url: 'https://iimcat.ac.in',
      source_note: 'CAT 2026 was conducted by IIM Indore on 29 Nov 2026. Result is expected by the first week of January 2027 as per the bulletin; exact date awaited. CAT 2027 notification awaited.',
      dates: [
        { event:'CAT 2026 examination', date:'29 Nov 2026 (held)', month:'2026-11', type:'exam' },
        { event:'CAT 2026 result (expected)', date:'By 1st week of Jan 2027', month:'2027-01', type:'result' },
      ],
    },
    'clat': {
      status: 'counselling', verification_status: 'CLAT 2027 Result Declared — Counselling Open',
      application_fee: 'CLAT 2027: ₹4,000 (General/OBC), ₹3,500 (SC/ST/BPL/PwD). Counselling registration fee ₹30,000 (General) / ₹20,000 (SC/ST/OBC/BC/EWS/PwD), refundable/adjustable as per rules.',
      eligibility: 'UG (5-year LL.B.): Class 12 with at least 45% (40% SC/ST/PwD); appearing students eligible; no upper age limit. PG (LL.M.): LL.B. with at least 50% (45% SC/ST/PwD).',
      pattern: 'Offline OMR test, 120 MCQs, 120 marks, 2 hours. +1 for correct, −0.25 for wrong. Sections: English, Current Affairs/GK, Legal Reasoning, Logical Reasoning, Quantitative Techniques.',
      counselling: 'Centralised counselling by the Consortium of NLUs for invited candidates, in 5 rounds. Allotments: Round 1 on 7 Jan, Round 2 on 22 Jan, Round 3 on 5 Feb, Round 4 on 15 Mar, Round 5 on 29 Mar 2027.',
      source_url: 'https://consortiumofnlus.ac.in',
      source_note: 'CLAT 2027 exam was held on 6 Dec 2026; result declared 18 Dec 2026; counselling registration 18–28 Dec 2026 on consortiumofnlus.ac.in.',
      dates: [
        { event:'Examination', date:'6 Dec 2026 (held)', month:'2026-12', type:'exam' },
        { event:'Result', date:'18 Dec 2026 (declared)', month:'2026-12', type:'result' },
        { event:'Counselling registration', date:'18 – 28 Dec 2026', month:'2026-12', type:'counselling' },
        { event:'Round 1 allotment', date:'7 Jan 2027', month:'2027-01', type:'counselling' },
      ],
    },
    'bitsat': {
      status: 'announced', verification_status: 'Registration Announced — Brochure Awaited',
      last_verified: '2026-12-22',
      source_url: 'https://admissions.bits-pilani.ac.in',
      source_note: 'BITS Pilani announced on admissions.bits-pilani.ac.in that BITSAT 2027 applications for First Degree programmes (Pilani, Goa, Hyderabad) will open tentatively from 23 Dec 2026 (revised from 21 Dec 2026; verified 22 Dec 2026). Application last date, exam dates, fee and the BITSAT-2027 brochure are awaited — previous-cycle figures are not shown as confirmed.',
      dates: [ { event:'Registration opens (tentative)', date:'23 Dec 2026', month:'2026-12', type:'application' } ],
    },

    'wbjee': {
      eligibility: 'As per WBJEE 2026 bulletin (2027 awaited): Indian citizen/OCI; passed or appearing in Class 12; minimum age 17. For engineering: at least 45% (40% reserved) in three AICTE-listed subjects taken together and at least 30% in English. Institute-specific criteria apply.',
      pattern: 'Offline OMR test, two papers on one day (2026 pattern): Paper 1 Mathematics 75 questions/100 marks; Paper 2 Physics 40 + Chemistry 40 questions/100 marks. Category-wise marking with negative marking for Category 1 and 2 questions.',
      source_url: 'https://wbjeeb.nic.in/wbjee/',
    },
    'jee-advanced': {
      status: 'announced', verification_status: 'Exam Date Announced — Registration Awaited',
      eligibility: 'Among top 2,50,000 in JEE Main 2027 B.E./B.Tech paper; born on/after 1 Oct 2002 (SC/ST/PwD: 1 Oct 1997); maximum two attempts in two consecutive years; Class 12 first attempt in 2026 or 2027 with Physics, Chemistry, Mathematics compulsory.',
      pattern: 'Computer Based Test, two compulsory papers of 3 hours each on the same day, covering Physics, Chemistry and Mathematics. Question types and marking scheme are announced in the brochure each year.',
      source_url: 'https://jeeadv.ac.in',
      source_note: 'IIT Delhi is the organising institute. JEE Advanced 2027 exam: 23 May 2027 (official press release 13 Nov 2026). Registration dates, fee and brochure awaited.',
      dates: [ { event:'Examination', date:'23 May 2027', month:'2027-05', type:'exam' } ],
    },
    'kiitee': {
      status: 'open', verification_status: 'Officially Announced — Applications Open',
      application_fee: 'Nil — no application/examination fee for KIITEE 2027 as per the official portal.',
      eligibility: 'B.Tech: passed Class 12 in 2025/2026 or appearing in 2027, regular full-time schooling, at least 60% in Physics, Chemistry and Mathematics/Biology/Biotechnology taken together.',
      pattern: 'Computer Based Test: 120 MCQs (Physics 40, Chemistry 40, Mathematics 40), 150 minutes, +4 correct / −1 wrong, 480 marks.',
      counselling: 'Merit-based counselling after results; schedule published on the KIIT website. Document verification at counselling/admission.',
      official_website: 'https://kiitee.kiit.ac.in', source_url: 'https://kiitee.kiit.ac.in',
      source_note: 'KIITEE 2027 applications opened 10 Nov 2026. Phase 1: apply by 8 Apr 2027, exam 16–20 Apr 2027. Phase 2: apply by 30 May 2027, exam 4–6 Jun 2027. Exam dates are tentative in the official brochure.',
      dates: [
        { event:'Phase 1 application last date', date:'8 Apr 2027', month:'2027-04', type:'application' },
        { event:'Phase 1 examination (tentative)', date:'16–20 Apr 2027', month:'2027-04', type:'exam' },
        { event:'Phase 2 application last date', date:'30 May 2027', month:'2027-05', type:'application' },
        { event:'Phase 2 examination (tentative)', date:'4–6 Jun 2027', month:'2027-06', type:'exam' },
      ],
    },
    'srmjeee': {
      status: 'open', verification_status: 'Officially Announced — Applications Open',
      application_fee: '₹1,400 per phase, non-refundable.',
      eligibility: 'Passed or appearing in Class 12; minimum 60% aggregate in Physics, Mathematics and one of Chemistry/Biotechnology/Biology/Computer Science/IT and related subjects, regular stream from a recognised board.',
      pattern: 'Centre-based computer test: 130 MCQs, 130 marks, 2 hours 30 minutes, +1 correct, no negative marking. Physics 35, Chemistry 35, Mathematics/Biology 40, English & Aptitude 20.',
      counselling: 'Online counselling separately for each phase after results; allotment by SRMJEEE rank and seat availability.',
      source_url: 'https://applications.srmist.edu.in/btech',
      source_note: 'SRMJEEE 2027 applications are open in two phases (dates tentative): Phase 1 apply by 2 Apr 2027, exam 17–18 Apr 2027; Phase 2 apply by 4 Jun 2027, exam 19–20 Jun 2027.',
      dates: [
        { event:'Phase 1 application last date', date:'2 Apr 2027', month:'2027-04', type:'application' },
        { event:'Phase 1 examination (tentative)', date:'17–18 Apr 2027', month:'2027-04', type:'exam' },
        { event:'Phase 2 application last date', date:'4 Jun 2027', month:'2027-06', type:'application' },
        { event:'Phase 2 examination (tentative)', date:'19–20 Jun 2027', month:'2027-06', type:'exam' },
      ],
    },
  },
  colleges: {
    'techno-main-salt-lake': {
      fees: 'WBJEEB institute profile semester totals add up to approx. ₹4,02,000 for 4 years (fee-table year not verified). Confirm the current 2026-27 fee structure with the institute before admission.',
      placement: 'WBJEEB profile reports highest ₹29 LPA and average ₹7.5 LPA with 96% placed (2023). Median package is not verified from an official/NIRF source — confirm latest data with the institute.',
      courses: 'B.Tech in CSE, CSE (AI & ML), CSE (Data Science), CSE (Cyber Security), CSE (IoT), CS & Business System, IT, ECE, EE, Electronics & Instrumentation, Electronics & Computer Science, Food Technology, Civil and Mechanical.',
    },
    'techno-international-new-town': {
      fees: 'Official mandatory disclosure (2025-26) indicates approx. ₹7,65,000 for CS-family branches and ₹6,97,500 for ECE for 4 years. Verify the current branch-wise fee sheet with the college before admission.',
      placement: 'Median package ₹5.00 LPA for 2024-25 as per NIRF 2026 filing. Highest-package figures conflict across sources, so Admission Arena does not headline them.',
      courses: 'B.Tech in CSE, CSE (AI & ML), CSE (Data Science), CSE (Cyber Security), CSE (IoT), CS & Business System, CS & IT, AI & Data Science, IT, ECE, EE, Civil and Mechanical.',
    },
    'narula-institute-of-technology': {
      fees: 'Branch-wise fees vary; WBJEEB profile totals approx. ₹6,99,900 for 4 years while recent admission material reports higher CSE fees. Confirm the current branch-wise fee sheet with the institute before admission.',
      placement: 'Median package ₹6.15 LPA for 2024-25 as per NIRF 2026 filing (773 of 942 placed). Highest reported ₹47.88 LPA (2024). Hostel: 200 boys + 200 girls seats as per WBJEEB profile.',
      courses: 'B.Tech in CSE, CSE (AI & ML), CSE (Data Science), CS & Business System, Computer Science & Technology, IT, ECE, Electronics & Computer Science, EE, Civil and Mechanical.',
    },
    'mckv-institute-of-engineering': {
      fees: '₹5,09,600 total for 4 years for 2025-26 as per the official fee-structure PDF (₹82,600 at admission including refundable caution + ₹61,000 x 7 semesters; university/exam/uniform extra). Confirm 2026-27 fees with the institute.',
      placement: 'Median package ₹5.21 LPA for 2023-24 as per NIRF 2025. Separate boys and girls hostels are available (official Facilities page).',
      courses: 'B.Tech in CSE, CSE (Data Science), CSE (AI & ML), IT, ECE, Electronics & Communication (VLSI Design), EE, Mechanical and Automobile.',
    },
    'bc-roy-engineering-college': {
      fees: 'Official fee structure 2026-30 (without hostel): CSE/IT/ECE ₹6,17,700; EE/CSE (AIML)/CSE (Data Science)/CSE (Cyber Security) ₹5,67,100; Civil/Mechanical ₹4,57,100 for 4 years. Hostel is extra.',
      placement: 'Highest package ₹12.00 LPA in 2024 as per the official placement list. Median package is not verified from an official/NIRF source. On-campus hostels: 3 boys + 2 girls.',
      courses: 'B.Tech in CSE, CSE (AIML), CSE (Data Science), CSE (Cyber Security), Computer Science & Design, IT, ECE, EE, Civil and Mechanical.',
    },
    'rcciit': {
      fees: 'Reported ₹6,04,300 total for 4 years for 2026-27, all branches, from the institute fee sheet. Re-verify from the official fee PDF before admission.',
      placement: 'Median package ₹4.50 LPA for 2023-24 as per NIRF 2025 filing. RCCIIT has no own on-campus hostel; students use private PG/hostels nearby.',
      courses: 'B.Tech in CSE, CSE (AI & ML), IT, ECE and EE.',
      official_website: 'https://rcciit.edu.in',
    },
  },
  updates: [
    { title:'BITSAT 2027 registration now tentatively from 23 Dec 2026', body:'BITS Pilani has revised the BITSAT 2027 application opening to tentatively 23 December 2026 (earlier announced by 21 December) on admissions.bits-pilani.ac.in. Last date, exam dates, fee and brochure are awaited.', exam_slug:'bitsat', kind:'Application Open', published:'2026-12-22' },
    { title:'KIITEE 2027 applications open, no application fee', body:'KIITEE 2027 Phase 1: apply by 8 April 2027, exam 16–20 April 2027 (tentative). Phase 2: apply by 30 May 2027, exam 4–6 June 2027. No application fee. Apply only on kiitee.kiit.ac.in.', exam_slug:'kiitee', kind:'Application Open', published:'2026-12-21' },
    { title:'SRMJEEE 2027 applications open in two phases', body:'SRMJEEE 2027 Phase 1: apply by 2 April 2027, exam 17–18 April 2027. Phase 2: apply by 4 June 2027, exam 19–20 June 2027. Fee ₹1,400 per phase.', exam_slug:'srmjeee', kind:'Application Open', published:'2026-12-21' },
    { title:'JEE Advanced 2027 on 23 May 2027', body:'IIT Delhi will conduct JEE Advanced 2027 on 23 May 2027. Registration dates and brochure are awaited on jeeadv.ac.in.', exam_slug:'jee-advanced', kind:'Exam Dates', published:'2026-12-21' },

    { title:'VITEEE 2027 applications open', body:'VITEEE 2027 applications are open till 31 March 2027 on viteee.vit.ac.in. Exam is tentatively scheduled 27 April – 2 May 2027. Application fee ₹1,450 for India centres.', exam_slug:'viteee', kind:'Application Open', published:'2026-12-21' },
    { title:'CLAT 2027 result declared, counselling registration open', body:'CLAT 2027 result was declared on 18 December 2026. Counselling registration is open till 28 December 2026 on consortiumofnlus.ac.in. Round 1 allotment: 7 January 2027.', exam_slug:'clat', kind:'Counselling', published:'2026-12-21' },
    { title:'COMEDK UGET 2027 exam date announced: 8 May 2027', body:'COMEDK has announced UGET 2027 on Saturday, 8 May 2027. Application dates and brochure are awaited on comedk.org.', exam_slug:'comedk-uget', kind:'Exam Dates', published:'2026-12-21' },
  ],
};
