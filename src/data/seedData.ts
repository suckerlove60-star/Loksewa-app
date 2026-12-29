import { Subject, Topic, MCQQuestion, StudyMaterial, PreviousQuestionPaper, Notice, AdminSettings, PracticeSet } from '../types';

export const INITIAL_SETTINGS: AdminSettings = {
  siteNameNepali: 'कृषि लोकसेवा नेपाल',
  siteNameEnglish: 'Agriculture Loksewa Nepal',
  taglineNepali: 'नेपाल कृषि सेवा प्राविधिक तथा अधिकृत परीक्षा तयारी',
  taglineEnglish: 'Nepal Agriculture Service Technical & Officer Exam Preparation',
  defaultLanguage: 'ne',
  dailyPracticeQuestionCount: 50,
  dailyPracticeDurationMinutes: 45,
  negativeMarkingPercentage: 20,
  bannerNoticeNepali: 'सूचना: लोकसेवा आयोग कृषि सेवाको नयाँ पाठ्यक्रम अनुसार अध्ययन सामग्रीहरू नियमित अपडेट हुँदैछन्।',
  bannerNoticeEnglish: 'Notice: Study materials and model questions are regularly updated according to PSC Agriculture syllabus.',
  bannerActive: true,
  maintenanceMode: false
};

// Initial Subjects (dynamic in Firestore)
export const SEED_SUBJECTS: Subject[] = [
  {
    id: 'sub-agronomy',
    nameNepali: 'बाली विज्ञान (Agronomy)',
    nameEnglish: 'Crop Science / Agronomy',
    code: 'AGR-01',
    order: 1,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sub-horticulture',
    nameNepali: 'बागबानी (Horticulture)',
    nameEnglish: 'Horticulture & Olericulture',
    code: 'HOR-02',
    order: 2,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sub-soil',
    nameNepali: 'माटो विज्ञान (Soil Science)',
    nameEnglish: 'Soil Management & Fertility',
    code: 'SOIL-03',
    order: 3,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sub-extension',
    nameNepali: 'कृषि प्रसार (Agricultural Extension)',
    nameEnglish: 'Agricultural Extension & Rural Dev',
    code: 'EXT-04',
    order: 4,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sub-economics',
    nameNepali: 'कृषि अर्थशास्त्र तथा बजार (Agri-Economics & Marketing)',
    nameEnglish: 'Agri-Economics, Marketing & Policy',
    code: 'ECON-05',
    order: 5,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sub-plant-prot',
    nameNepali: 'वनस्पति संरक्षण तथा कीट विज्ञान (Plant Protection & Entomology)',
    nameEnglish: 'Plant Protection, Pathology & Entomology',
    code: 'PROT-06',
    order: 6,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Initial Practice Sets for Set-wise Loksewa preparation
export const SEED_PRACTICE_SETS: PracticeSet[] = [
  {
    id: 'set-1',
    setNumber: 1,
    titleNepali: 'दैनिक अभ्यास सेट १ (कृषि लोकसेवा ५० प्रश्न मोडल)',
    titleEnglish: 'Daily Practice Set 1 (Agriculture Loksewa 50 MCQs Model)',
    descriptionNepali: 'लोकसेवा आयोग प्रा.स./ना.प्रा.स. तथा अधिकृत तहको पाठ्यक्रममा आधारित ठीक ५० वस्तुगत प्रश्नहरू।',
    descriptionEnglish: 'Exactly 50 MCQs based on PSC Agriculture Officer & Technical Assistant syllabus.',
    targetQuestionCount: 50,
    durationMinutes: 45,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'set-2',
    setNumber: 2,
    titleNepali: 'दैनिक अभ्यास सेट २ (कृषि प्रसार तथा बागबानी विशेष)',
    titleEnglish: 'Daily Practice Set 2 (Agri Extension & Horticulture Special)',
    descriptionNepali: 'कृषि प्रसार, बागबानी, माटो विज्ञान तथा बाली संरक्षणका ५० महत्वपूर्ण नमूना प्रश्नहरू।',
    descriptionEnglish: '50 essential model questions on extension, horticulture, soil science and plant protection.',
    targetQuestionCount: 50,
    durationMinutes: 45,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'set-3',
    setNumber: 3,
    titleNepali: 'दैनिक अभ्यास सेट ३ (बाली विज्ञान तथा कीट विज्ञान विशेष)',
    titleEnglish: 'Daily Practice Set 3 (Agronomy & Entomology Special)',
    descriptionNepali: 'अन्नबाली, बीउ प्रविधि, रोग तथा कीरा नियन्त्रण सम्बन्धी ५० वस्तुगत प्रश्नहरू।',
    descriptionEnglish: '50 MCQs focusing on cereal crops, seed technology, diseases and pests management.',
    targetQuestionCount: 50,
    durationMinutes: 45,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Initial Topics with Study Materials (dynamic in Firestore)
export const SEED_TOPICS: Topic[] = [];

// Question bank is initialized clean - all demo questions deleted
export const SEED_QUESTIONS: MCQQuestion[] = [];

export const SEED_MATERIALS: StudyMaterial[] = [];

export const SEED_PREVIOUS_PAPERS: PreviousQuestionPaper[] = [
  {
    id: 'paper-2080-jt',
    examTitleNepali: 'लोकसेवा आयोग कृषि प्रसार/बागबानी/बाली संरक्षण (प्रा.स. / जे.टी. पद) २०८०',
    examTitleEnglish: 'PSC Agriculture Technical Assistant (JT / JTA) Examination 2080',
    year: '२०८० (2024)',
    subjectId: 'sub-extension',
    descriptionNepali: 'लोकसेवा आयोगद्वारा लिइएको राजपत्र अनंकित प्रथम श्रेणी प्राविधिक सहायक पदको वास्तविक प्रश्नपत्र ढाँचा।',
    descriptionEnglish: 'Official exam pattern & paper structure for PSC Technical Assistant level examinations.',
    fileUrl: '',
    active: true,
    questionCount: 50,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'paper-2079-officer',
    examTitleNepali: 'नेपाल कृषि सेवा कृषि प्रसार अधिकृत (सातौँ तह) खुला प्रतियोगिता २०७९',
    examTitleEnglish: 'Nepal Agriculture Service Officer (Level 7) Open Competition 2079',
    year: '२०७९ (2023)',
    subjectId: 'sub-agronomy',
    descriptionNepali: 'कृषि प्रसार अधिकृत सातौँ तहको प्रथम चरणको वस्तुगत (MCQ) परीक्षाको मोडल संरचना।',
    descriptionEnglish: 'First phase objective MCQ model structure for Agriculture Officer Level 7 exam.',
    fileUrl: '',
    active: true,
    questionCount: 50,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const SEED_NOTICES: Notice[] = [
  {
    id: 'not-01',
    titleNepali: 'कृषि लोकसेवा दैनिक ५० प्रश्न मोडल अभ्यास सुरु गरिएको सम्बन्धमा',
    titleEnglish: 'Daily 50 Questions Full-length Model Exam Available',
    contentNepali: 'सम्पूर्ण परीक्षार्थीहरूको मागलाई सम्बोधन गर्दै प्रत्येक दिन ५० प्रश्न र ४५ मिनेटको समयसीमा सहितको पूर्ण अभ्यास सुरु भएको छ। समयमै अभ्यास गरी आफ्नो तयारी बलियो बनाउनुहोस्।',
    contentEnglish: 'In accordance with PSC exam guidelines, full-length 50 questions daily model test with a 45-minute countdown is now live.',
    date: '२०८१-०५-२० (Today)',
    published: true,
    isImportant: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'not-02',
    titleNepali: 'आगामी कृषि सेवा परीक्षा तालिका तथा पाठ्यक्रम सम्बन्धी जानकारी',
    titleEnglish: 'Notice on Agriculture Service Examination Schedule & Syllabus',
    contentNepali: 'लोकसेवा आयोगको वार्षिक क्यालेन्डर अनुसार प्राविधिक तथा अधिकृत तहको विज्ञापन सम्बन्धी अद्यावधिक पाठ्यक्रम पोर्टलमा समावेश गरिएको छ।',
    contentEnglish: 'Latest syllabus and test specifications for Agriculture extension and horticulture have been updated.',
    date: '२०८१-०५-१८',
    published: true,
    isImportant: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];
