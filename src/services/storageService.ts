import { 
  collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, 
  query, where, orderBy, onSnapshot 
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import app, { db } from '../firebaseConfig';
const storage = getStorage(app);
const isRealFirebaseConfigured = true;
import { 
  Subject, Topic, MCQQuestion, PracticeSession, PracticeResult, 
  BookmarkItem, StudyMaterial, PreviousQuestionPaper, Notice, AdminSettings,
  QuestionReport, UserFeedback, AdminLog, UserProfile, UserRole, PracticeSet
} from '../types';
import { 
  SEED_SUBJECTS, SEED_TOPICS, SEED_QUESTIONS, SEED_MATERIALS, 
  SEED_PREVIOUS_PAPERS, SEED_NOTICES, INITIAL_SETTINGS, SEED_PRACTICE_SETS
} from '../data/seedData';

// Local storage fallback keys
const LS_PREFIX = 'agri_loksewa_';

// Check if live Firestore is ready and configured with real credentials
export const isFirebaseReady = () => isRealFirebaseConfigured && !!db;

// Safe promise with timeout to prevent mobile or offline freezing
async function withTimeout<T>(promise: Promise<T>, timeoutMs = 2500): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Operation timed out')), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

// Helpers to save and load to local cache
export function saveLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(data));
  } catch (e) {
    console.warn('Local storage write error:', e);
  }
}

export function loadLocal<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) return defaultValue;
    const parsed = JSON.parse(raw);
    return parsed;
  } catch (e) {
    return defaultValue;
  }
}

// Synchronous initial getters for zero-latency initial UI rendering
export const OLD_TOPIC_IDS = [
  'top-cereals',
  'top-seed-tech',
  'top-fruits',
  'top-veg',
  'top-soil-nutrients',
  'top-ext-methods',
  'top-ipm'
];
export const OLD_MATERIAL_IDS = ['mat-01', 'mat-02'];

const PURGE_KEY = 'agri_loksewa_purged_all_old_topics_v4';

export function purgeOldTopicsAndMaterialsFromLocal(): void {
  try {
    if (localStorage.getItem(PURGE_KEY) !== 'done') {
      saveLocal('topics', []);
      saveLocal('materials', []);
      localStorage.setItem(PURGE_KEY, 'done');
    }
  } catch (e) {
    // ignore
  }
}

// Helper to check if a question is a demo question
export function isDemoQuestion(q: { id?: string; isDemo?: boolean }): boolean {
  if (!q) return false;
  if (q.isDemo === true) return true;
  const id = (q.id || '').toLowerCase();
  return id.includes('demo') || id.startsWith('seed_') || id.startsWith('q-demo');
}

export function purgeDemoQuestionsFromLocal(): void {
  try {
    const list = loadLocal<MCQQuestion[]>('questions', []);
    const filtered = list.filter(q => !isDemoQuestion(q));
    if (filtered.length !== list.length) {
      saveLocal('questions', filtered);
    }
  } catch (e) {
    // ignore
  }
}

// Immediately trigger local purge on load so subjects and questions start completely clean
purgeOldTopicsAndMaterialsFromLocal();
purgeDemoQuestionsFromLocal();

export function getLocalQuestionsSync(): MCQQuestion[] {
  purgeDemoQuestionsFromLocal();
  return loadLocal<MCQQuestion[]>('questions', []).filter(q => !isDemoQuestion(q));
}

export function getLocalSubjectsSync(): Subject[] {
  return loadLocal<Subject[]>('subjects', SEED_SUBJECTS);
}

export function getLocalTopicsSync(): Topic[] {
  purgeOldTopicsAndMaterialsFromLocal();
  return loadLocal<Topic[]>('topics', SEED_TOPICS).filter(t => !OLD_TOPIC_IDS.includes(t.id));
}

// ----------------- SETTINGS -----------------
export async function getSettings(): Promise<AdminSettings> {
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'settings', 'global')));
      if (snap.exists()) {
        const data = snap.data() as AdminSettings;
        saveLocal('settings', data);
        return data;
      }
    } catch (e) {
      console.warn('Firestore read error for settings, using local:', e);
    }
  }
  return loadLocal('settings', INITIAL_SETTINGS);
}

export async function saveSettings(settings: AdminSettings): Promise<void> {
  saveLocal('settings', settings);
  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'settings', 'global'), settings));
    } catch (e) {
      console.warn('Firestore write error for settings:', e);
    }
  }
}

// ----------------- SUBJECTS -----------------
export async function getSubjects(): Promise<Subject[]> {
  const local = loadLocal('subjects', SEED_SUBJECTS);
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(query(collection(db, 'subjects'), orderBy('order', 'asc'))));
      if (!snap.empty) {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject));
        // Merge with local subjects by id
        const map = new Map<string, Subject>();
        for (const s of local) map.set(s.id, s);
        for (const s of list) map.set(s.id, s);
        const merged = Array.from(map.values()).sort((a, b) => a.order - b.order);
        saveLocal('subjects', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getSubjects error, falling back:', e);
    }
  }
  return local;
}

export async function saveSubject(subject: Subject): Promise<void> {
  const current = loadLocal('subjects', SEED_SUBJECTS);
  const index = current.findIndex(s => s.id === subject.id);
  if (index >= 0) {
    current[index] = subject;
  } else {
    current.push(subject);
  }
  saveLocal('subjects', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'subjects', subject.id), subject));
    } catch (e) {
      console.warn('Firestore saveSubject error:', e);
    }
  }
}

export async function deleteSubject(id: string): Promise<void> {
  const current = loadLocal('subjects', SEED_SUBJECTS).filter(s => s.id !== id);
  saveLocal('subjects', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'subjects', id)));
    } catch (e) {
      console.warn('Firestore deleteSubject error:', e);
    }
  }
}

// ----------------- TOPICS -----------------
export async function clearAllTopicsAndMaterials(): Promise<{ clearedTopics: number; clearedMaterials: number }> {
  saveLocal('topics', []);
  saveLocal('materials', []);
  localStorage.setItem(PURGE_KEY, 'done');

  let clearedTopics = 0;
  let clearedMaterials = 0;

  if (isFirebaseReady()) {
    try {
      // 1. Delete all docs in global topics collection
      const snapTopics = await withTimeout(getDocs(collection(db, 'topics')));
      for (const d of snapTopics.docs) {
        await deleteDoc(d.ref).catch(() => {});
        clearedTopics++;
      }

      // 2. Delete all docs in global materials collection
      const snapMats = await withTimeout(getDocs(collection(db, 'materials')));
      for (const d of snapMats.docs) {
        await deleteDoc(d.ref).catch(() => {});
        clearedMaterials++;
      }

      // 3. Delete nested topics and materials in all subjects
      for (const sub of SEED_SUBJECTS) {
        try {
          const subTopicsSnap = await withTimeout(getDocs(collection(db, 'subjects', sub.id, 'topics')));
          for (const tDoc of subTopicsSnap.docs) {
            await deleteDoc(doc(db, 'subjects', sub.id, 'topics', tDoc.id, 'materials', 'material_main')).catch(() => {});
            await deleteDoc(tDoc.ref).catch(() => {});
          }
        } catch (e) {
          // ignore
        }
      }
    } catch (e) {
      console.warn('Firestore clearAllTopicsAndMaterials error:', e);
    }
  }

  return { clearedTopics, clearedMaterials };
}

let firestorePurgeTriggered = false;
async function autoPurgeOldSeedCloudTopics(): Promise<void> {
  if (firestorePurgeTriggered) return;
  firestorePurgeTriggered = true;
  try {
    const purgeDone = localStorage.getItem('agri_loksewa_purged_cloud_v5');
    if (purgeDone !== 'done' && isFirebaseReady()) {
      // Clean old seed topics from Firestore
      for (const oldId of OLD_TOPIC_IDS) {
        await deleteDoc(doc(db, 'topics', oldId)).catch(() => {});
        for (const sub of SEED_SUBJECTS) {
          await deleteDoc(doc(db, 'subjects', sub.id, 'topics', oldId, 'materials', 'material_main')).catch(() => {});
          await deleteDoc(doc(db, 'subjects', sub.id, 'topics', oldId)).catch(() => {});
        }
      }
      for (const oldMat of OLD_MATERIAL_IDS) {
        await deleteDoc(doc(db, 'materials', oldMat)).catch(() => {});
      }
      localStorage.setItem('agri_loksewa_purged_cloud_v5', 'done');
    }
  } catch (e) {
    // ignore
  }
}

export async function getTopics(subjectId?: string): Promise<Topic[]> {
  purgeOldTopicsAndMaterialsFromLocal();
  await autoPurgeOldSeedCloudTopics();

  let list = loadLocal<Topic[]>('topics', SEED_TOPICS).filter(t => !OLD_TOPIC_IDS.includes(t.id));

  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(query(collection(db, 'topics'), orderBy('order', 'asc'))));
      if (!snap.empty) {
        const cloudList: Topic[] = [];
        for (const d of snap.docs) {
          const t = { id: d.id, ...d.data() } as Topic;
          if (OLD_TOPIC_IDS.includes(t.id)) {
            // Delete obsolete seed document from cloud
            deleteDoc(d.ref).catch(() => {});
          } else {
            cloudList.push(t);
          }
        }
        const map = new Map<string, Topic>();
        for (const t of list) map.set(t.id, t);
        for (const t of cloudList) map.set(t.id, t);
        list = Array.from(map.values()).sort((a, b) => a.order - b.order);
        saveLocal('topics', list);
      }
    } catch (e) {
      console.warn('Firestore getTopics error:', e);
    }
  }
  if (subjectId) {
    return list.filter(t => t.subjectId === subjectId);
  }
  return list;
}

export async function saveTopic(topic: Topic): Promise<void> {
  const current = loadLocal<Topic[]>('topics', SEED_TOPICS).filter(t => !OLD_TOPIC_IDS.includes(t.id));
  const index = current.findIndex(t => t.id === topic.id);
  if (index >= 0) {
    current[index] = topic;
  } else {
    current.push(topic);
  }
  saveLocal('topics', current);

  if (isFirebaseReady()) {
    try {
      // 1. Nested path: subjects/{subjectId}/topics/{topicId}
      if (topic.subjectId) {
        await withTimeout(setDoc(doc(db, 'subjects', topic.subjectId, 'topics', topic.id), topic));
        
        // 2. Nested path: subjects/{subjectId}/topics/{topicId}/materials/material_main
        const materialData = {
          id: 'material_main',
          topicId: topic.id,
          subjectId: topic.subjectId,
          titleNepali: topic.nameNepali,
          titleEnglish: topic.nameEnglish,
          textContent: topic.textContent || '',
          fileUrl: topic.fileUrl || '',
          fileName: topic.fileName || '',
          fileSizeBytes: topic.fileSizeBytes || null,
          updatedAt: new Date().toISOString()
        };
        await withTimeout(
          setDoc(
            doc(db, 'subjects', topic.subjectId, 'topics', topic.id, 'materials', 'material_main'),
            materialData
          )
        ).catch((e) => console.warn('Nested material save note:', e));
      }
      // 3. Global collection for fast querying
      await withTimeout(setDoc(doc(db, 'topics', topic.id), topic));
    } catch (e) {
      console.warn('Firestore saveTopic error:', e);
    }
  }
}

export async function deleteTopic(id: string, subjectId?: string): Promise<void> {
  const current = loadLocal<Topic[]>('topics', SEED_TOPICS);
  const target = current.find(t => t.id === id);
  const updated = current.filter(t => t.id !== id);
  saveLocal('topics', updated);

  const finalSubId = subjectId || target?.subjectId;

  // Cleanup Firebase Storage file if attached
  if (target?.fileUrl && target.fileUrl.includes('firebasestorage.googleapis.com')) {
    await deleteFileFromFirebaseStorage(target.fileUrl).catch(() => {});
  }

  if (isFirebaseReady()) {
    try {
      if (finalSubId) {
        await withTimeout(
          deleteDoc(doc(db, 'subjects', finalSubId, 'topics', id, 'materials', 'material_main'))
        ).catch(() => {});
        await withTimeout(deleteDoc(doc(db, 'subjects', finalSubId, 'topics', id))).catch(() => {});
      }
      await withTimeout(deleteDoc(doc(db, 'topics', id)));
    } catch (e) {
      console.warn('Firestore deleteTopic error:', e);
    }
  }
}

// ----------------- PRACTICE SETS -----------------
export async function getPracticeSets(): Promise<PracticeSet[]> {
  let list = loadLocal<PracticeSet[]>('practiceSets', SEED_PRACTICE_SETS);

  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(query(collection(db, 'practiceSets'), orderBy('setNumber', 'asc'))));
      if (!snap.empty) {
        const cloudList = snap.docs.map(d => ({ id: d.id, ...d.data() } as PracticeSet));
        const map = new Map<string, PracticeSet>();
        for (const s of list) map.set(s.id, s);
        for (const s of cloudList) map.set(s.id, s);
        list = Array.from(map.values()).sort((a, b) => a.setNumber - b.setNumber);
        saveLocal('practiceSets', list);
      }
    } catch (e) {
      console.warn('Firestore getPracticeSets error:', e);
    }
  }
  return list;
}

export async function savePracticeSet(set: PracticeSet): Promise<void> {
  const current = loadLocal<PracticeSet[]>('practiceSets', SEED_PRACTICE_SETS);
  const index = current.findIndex(s => s.id === set.id);
  if (index >= 0) {
    current[index] = set;
  } else {
    current.push(set);
  }
  current.sort((a, b) => a.setNumber - b.setNumber);
  saveLocal('practiceSets', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'practiceSets', set.id), set));
    } catch (e) {
      console.warn('Firestore savePracticeSet error:', e);
    }
  }
}

export async function deletePracticeSet(id: string): Promise<void> {
  const current = loadLocal<PracticeSet[]>('practiceSets', SEED_PRACTICE_SETS).filter(s => s.id !== id);
  saveLocal('practiceSets', current);

  // Also unassign questions that belonged to this set
  const questions = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  let updatedAny = false;
  for (const q of questions) {
    if (q.setId === id) {
      q.setId = undefined;
      q.setOrder = undefined;
      updatedAny = true;
      if (isFirebaseReady()) {
        updateDoc(doc(db, 'questions', q.id), { setId: null, setOrder: null }).catch(() => {});
      }
    }
  }
  if (updatedAny) {
    saveLocal('questions', questions);
  }

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'practiceSets', id)));
    } catch (e) {
      console.warn('Firestore deletePracticeSet error:', e);
    }
  }
}

export async function assignQuestionsToSet(questionIds: string[], setId: string | null): Promise<void> {
  const questions = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  const idSet = new Set(questionIds);
  
  let currentMaxOrder = 0;
  if (setId) {
    for (const q of questions) {
      if (q.setId === setId && (q.setOrder || 0) > currentMaxOrder) {
        currentMaxOrder = q.setOrder || 0;
      }
    }
  }

  for (const q of questions) {
    if (idSet.has(q.id)) {
      if (setId) {
        q.setId = setId;
        if (!q.setOrder) {
          currentMaxOrder++;
          q.setOrder = currentMaxOrder;
        }
      } else {
        q.setId = undefined;
        q.setOrder = undefined;
      }
      q.updatedAt = new Date().toISOString();

      if (isFirebaseReady()) {
        const updatePayload = setId 
          ? { setId, setOrder: q.setOrder, updatedAt: q.updatedAt } 
          : { setId: null, setOrder: null, updatedAt: q.updatedAt };
        updateDoc(doc(db, 'questions', q.id), updatePayload).catch(() => {});
      }
    }
  }

  saveLocal('questions', questions);
}

// Auto assign up to 50 active questions that don't belong to any set
export async function autoAssignQuestionsToSet(setId: string, limit = 50): Promise<number> {
  const questions = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  const alreadyInSet = questions.filter(q => q.setId === setId);
  const needed = limit - alreadyInSet.length;
  if (needed <= 0) return 0;

  const unassigned = questions.filter(q => q.active && (!q.setId || q.setId === ''));
  const toAssign = unassigned.slice(0, needed);
  
  let order = alreadyInSet.length;
  for (const q of toAssign) {
    order++;
    q.setId = setId;
    q.setOrder = order;
    q.updatedAt = new Date().toISOString();
    if (isFirebaseReady()) {
      updateDoc(doc(db, 'questions', q.id), { setId, setOrder: order, updatedAt: q.updatedAt }).catch(() => {});
    }
  }

  saveLocal('questions', questions);
  return toAssign.length;
}

// ----------------- MCQS / QUESTIONS -----------------
export async function getQuestions(): Promise<MCQQuestion[]> {
  purgeDemoQuestionsFromLocal();
  const localList = loadLocal<MCQQuestion[]>('questions', []).filter(q => !isDemoQuestion(q));

  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'questions')));
      if (!snap.empty) {
        const cloudList: MCQQuestion[] = [];
        const demoDocsToDelete: string[] = [];

        snap.docs.forEach(d => {
          const data = d.data() as MCQQuestion;
          const item = { id: d.id, ...data };
          if (isDemoQuestion(item)) {
            demoDocsToDelete.push(d.id);
          } else {
            cloudList.push(item);
          }
        });

        // Clean any demo questions found in firestore
        if (demoDocsToDelete.length > 0) {
          demoDocsToDelete.forEach(id => {
            deleteDoc(doc(db, 'questions', id)).catch(() => {});
          });
        }

        // Merge cloud questions with local cache
        const map = new Map<string, MCQQuestion>();
        for (const item of localList) map.set(item.id, item);
        for (const item of cloudList) map.set(item.id, item);
        const merged = Array.from(map.values()).filter(q => !isDemoQuestion(q));
        saveLocal('questions', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getQuestions error, falling back to local questions:', e);
    }
  }
  return localList;
}

export async function saveQuestion(question: MCQQuestion): Promise<void> {
  const current = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  const index = current.findIndex(q => q.id === question.id);
  if (index >= 0) {
    current[index] = question;
  } else {
    current.push(question);
  }
  saveLocal('questions', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'questions', question.id), question));
    } catch (e) {
      console.warn('Firestore saveQuestion error:', e);
    }
  }
}

export async function toggleQuestionActive(id: string): Promise<boolean> {
  const current = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  const index = current.findIndex(q => q.id === id);
  if (index >= 0) {
    current[index].active = !current[index].active;
    current[index].updatedAt = new Date().toISOString();
    saveLocal('questions', current);

    if (isFirebaseReady()) {
      try {
        await withTimeout(setDoc(doc(db, 'questions', id), current[index]));
      } catch (e) {
        console.warn('Firestore toggleQuestionActive error:', e);
      }
    }
    return current[index].active;
  }
  return false;
}

export async function deleteQuestion(id: string): Promise<void> {
  const current = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS).filter(q => q.id !== id);
  saveLocal('questions', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'questions', id)));
    } catch (e) {
      console.warn('Firestore deleteQuestion error:', e);
    }
  }
}

// Sync all 52 DEMO questions to Firestore with visible isDemo: true flag
export async function syncSeedQuestionsToFirestore(): Promise<{ synced: number }> {
  const current = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  let synced = 0;
  
  // Ensure local has at least the seed questions
  saveLocal('questions', current);

  if (isFirebaseReady()) {
    for (const q of current) {
      try {
        await setDoc(doc(db, 'questions', q.id), q);
        synced++;
      } catch (e) {
        console.warn('Sync question error for id:', q.id, e);
      }
    }
  }
  return { synced };
}

export async function saveQuestionsBatch(questions: MCQQuestion[]): Promise<{ added: number; updated: number }> {
  const current = loadLocal<MCQQuestion[]>('questions', SEED_QUESTIONS);
  let added = 0;
  let updated = 0;

  for (const q of questions) {
    const idx = current.findIndex(item => item.id === q.id);
    if (idx >= 0) {
      current[idx] = q;
      updated++;
    } else {
      current.push(q);
      added++;
    }

    if (isFirebaseReady()) {
      try {
        await withTimeout(setDoc(doc(db, 'questions', q.id), q));
      } catch (e) {
        console.warn('Batch write item failed:', e);
      }
    }
  }

  saveLocal('questions', current);
  return { added, updated };
}

// ----------------- PRACTICE SESSIONS & RESULTS -----------------
export async function savePracticeSession(session: PracticeSession): Promise<void> {
  const sessions = loadLocal<PracticeSession[]>('practiceSessions', []);
  const idx = sessions.findIndex(s => s.id === session.id);
  if (idx >= 0) sessions[idx] = session;
  else sessions.push(session);
  saveLocal('practiceSessions', sessions);

  // Also save active session for quick recovery
  localStorage.setItem('active_exam_session', JSON.stringify(session));

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'practiceSessions', session.id), session));
    } catch (e) {
      console.warn('Firestore savePracticeSession error:', e);
    }
  }
}

export function getActiveSessionFromStorage(): PracticeSession | null {
  try {
    const raw = localStorage.getItem('active_exam_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearActiveSessionFromStorage(): void {
  localStorage.removeItem('active_exam_session');
}

export async function savePracticeResult(result: PracticeResult): Promise<void> {
  const results = loadLocal<PracticeResult[]>('practiceResults', []);
  results.unshift(result);
  saveLocal('practiceResults', results);
  clearActiveSessionFromStorage();

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'practiceResults', result.id), result));
    } catch (e) {
      console.warn('Firestore savePracticeResult error:', e);
    }
  }
}

export async function getUserResults(userId: string): Promise<PracticeResult[]> {
  const local = loadLocal<PracticeResult[]>('practiceResults', []).filter(r => r.userId === userId || (!userId && r.userId === 'guest'));
  if (isFirebaseReady()) {
    try {
      const q = query(collection(db, 'practiceResults'), where('userId', '==', userId));
      const snap = await withTimeout(getDocs(q));
      if (!snap.empty) {
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as PracticeResult));
      }
    } catch (e) {
      console.warn('Firestore getUserResults error:', e);
    }
  }
  return local;
}

// ----------------- BOOKMARKS -----------------
export async function getBookmarks(userId: string): Promise<BookmarkItem[]> {
  const all = loadLocal<BookmarkItem[]>('bookmarks', []);
  return all.filter(b => b.userId === userId);
}

export async function toggleBookmark(userId: string, questionId: string): Promise<boolean> {
  const all = loadLocal<BookmarkItem[]>('bookmarks', []);
  const existingIndex = all.findIndex(b => b.userId === userId && b.questionId === questionId);
  let isBookmarked = false;

  if (existingIndex >= 0) {
    all.splice(existingIndex, 1);
    isBookmarked = false;
  } else {
    all.push({
      id: `bm_${userId}_${questionId}`,
      userId,
      questionId,
      savedAt: new Date().toISOString()
    });
    isBookmarked = true;
  }
  saveLocal('bookmarks', all);

  if (isFirebaseReady()) {
    try {
      const bmId = `bm_${userId}_${questionId}`;
      if (isBookmarked) {
        await withTimeout(setDoc(doc(db, 'bookmarks', bmId), {
          userId, questionId, savedAt: new Date().toISOString()
        }));
      } else {
        await withTimeout(deleteDoc(doc(db, 'bookmarks', bmId)));
      }
    } catch (e) {
      console.warn('Firestore bookmark sync error:', e);
    }
  }

  return isBookmarked;
}

// ----------------- STUDY MATERIALS -----------------
export async function getStudyMaterials(): Promise<StudyMaterial[]> {
  purgeOldTopicsAndMaterialsFromLocal();
  const local = loadLocal<StudyMaterial[]>('materials', SEED_MATERIALS).filter(m => !OLD_MATERIAL_IDS.includes(m.id));
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'materials')));
      if (!snap.empty) {
        const list: StudyMaterial[] = [];
        for (const d of snap.docs) {
          const m = { id: d.id, ...d.data() } as StudyMaterial;
          if (OLD_MATERIAL_IDS.includes(m.id)) {
            deleteDoc(d.ref).catch(() => {});
          } else {
            list.push(m);
          }
        }
        const map = new Map<string, StudyMaterial>();
        for (const m of local) map.set(m.id, m);
        for (const m of list) map.set(m.id, m);
        const merged = Array.from(map.values());
        saveLocal('materials', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getStudyMaterials error:', e);
    }
  }
  return local;
}

export async function saveStudyMaterial(mat: StudyMaterial): Promise<void> {
  const current = loadLocal('materials', SEED_MATERIALS);
  const idx = current.findIndex(m => m.id === mat.id);
  if (idx >= 0) current[idx] = mat;
  else current.push(mat);
  saveLocal('materials', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'materials', mat.id), mat));
    } catch (e) {
      console.warn('Firestore saveStudyMaterial error:', e);
    }
  }
}

export async function deleteStudyMaterial(id: string): Promise<void> {
  const current = loadLocal('materials', SEED_MATERIALS).filter(m => m.id !== id);
  saveLocal('materials', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'materials', id)));
    } catch (e) {
      console.warn('Firestore deleteStudyMaterial error:', e);
    }
  }
}

// ----------------- PREVIOUS QUESTION PAPERS -----------------
export async function getPreviousPapers(): Promise<PreviousQuestionPaper[]> {
  const local = loadLocal('previousPapers', SEED_PREVIOUS_PAPERS);
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'previousQuestions')));
      if (!snap.empty) {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as PreviousQuestionPaper));
        const map = new Map<string, PreviousQuestionPaper>();
        for (const p of local) map.set(p.id, p);
        for (const p of list) map.set(p.id, p);
        const merged = Array.from(map.values());
        saveLocal('previousPapers', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getPreviousPapers error:', e);
    }
  }
  return local;
}

export async function savePreviousPaper(paper: PreviousQuestionPaper): Promise<void> {
  const current = loadLocal('previousPapers', SEED_PREVIOUS_PAPERS);
  const idx = current.findIndex(p => p.id === paper.id);
  if (idx >= 0) current[idx] = paper;
  else current.push(paper);
  saveLocal('previousPapers', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'previousQuestions', paper.id), paper));
    } catch (e) {
      console.warn('Firestore savePreviousPaper error:', e);
    }
  }
}

export async function deletePreviousPaper(id: string): Promise<void> {
  const current = loadLocal('previousPapers', SEED_PREVIOUS_PAPERS).filter(p => p.id !== id);
  saveLocal('previousPapers', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'previousQuestions', id)));
    } catch (e) {
      console.warn('Firestore deletePreviousPaper error:', e);
    }
  }
}

// ----------------- NOTICES -----------------
export async function getNotices(): Promise<Notice[]> {
  const local = loadLocal('notices', SEED_NOTICES);
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'notices')));
      if (!snap.empty) {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Notice));
        const map = new Map<string, Notice>();
        for (const n of local) map.set(n.id, n);
        for (const n of list) map.set(n.id, n);
        const merged = Array.from(map.values());
        saveLocal('notices', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getNotices error:', e);
    }
  }
  return local;
}

export async function saveNotice(notice: Notice): Promise<void> {
  const current = loadLocal('notices', SEED_NOTICES);
  const idx = current.findIndex(n => n.id === notice.id);
  if (idx >= 0) current[idx] = notice;
  else current.unshift(notice);
  saveLocal('notices', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'notices', notice.id), notice));
    } catch (e) {
      console.warn('Firestore saveNotice error:', e);
    }
  }
}

export async function deleteNotice(id: string): Promise<void> {
  const current = loadLocal('notices', SEED_NOTICES).filter(n => n.id !== id);
  saveLocal('notices', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'notices', id)));
    } catch (e) {
      console.warn('Firestore deleteNotice error:', e);
    }
  }
}

// ----------------- REORDER SUBJECTS & TOPICS -----------------
export async function reorderSubjects(orderedIds: string[]): Promise<void> {
  const current = loadLocal<Subject[]>('subjects', SEED_SUBJECTS);
  orderedIds.forEach((id, index) => {
    const item = current.find(s => s.id === id);
    if (item) {
      item.order = index + 1;
      item.updatedAt = new Date().toISOString();
      if (isFirebaseReady()) {
        withTimeout(setDoc(doc(db, 'subjects', id), item)).catch(() => {});
      }
    }
  });
  current.sort((a, b) => a.order - b.order);
  saveLocal('subjects', current);
}

export async function reorderTopics(orderedIds: string[]): Promise<void> {
  const current = loadLocal<Topic[]>('topics', SEED_TOPICS);
  orderedIds.forEach((id, index) => {
    const item = current.find(t => t.id === id);
    if (item) {
      item.order = index + 1;
      item.updatedAt = new Date().toISOString();
      if (isFirebaseReady()) {
        withTimeout(setDoc(doc(db, 'topics', id), item)).catch(() => {});
      }
    }
  });
  current.sort((a, b) => a.order - b.order);
  saveLocal('topics', current);
}

// ----------------- DEMO QUESTIONS PURGE & RESTORE -----------------
export async function deleteDemoQuestions(): Promise<{ deleted: number }> {
  const current = loadLocal<MCQQuestion[]>('questions', []);
  const demoIds = current.filter(q => isDemoQuestion(q)).map(q => q.id);
  const liveOnly = current.filter(q => !isDemoQuestion(q));
  
  saveLocal('questions', liveOnly);
  let totalDeleted = demoIds.length;

  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'questions')), 4000);
      if (!snap.empty) {
        for (const d of snap.docs) {
          const item = { id: d.id, ...(d.data() as any) };
          if (isDemoQuestion(item)) {
            try {
              await withTimeout(deleteDoc(doc(db, 'questions', d.id)), 1500);
              if (!demoIds.includes(d.id)) {
                totalDeleted++;
              }
            } catch (e) {
              console.warn('Error deleting demo question from firestore:', d.id, e);
            }
          }
        }
      }
    } catch (e) {
      console.warn('Error querying demo questions from firestore:', e);
    }
  }

  return { deleted: totalDeleted };
}

export const deleteAllDemoQuestions = deleteDemoQuestions;

// Delete all questions in the bank so admin can add manually from scratch
export async function deleteAllQuestions(): Promise<{ deleted: number }> {
  const current = loadLocal<MCQQuestion[]>('questions', []);
  const count = current.length;
  saveLocal('questions', []);

  let totalDeleted = count;
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'questions')), 5000);
      if (!snap.empty) {
        for (const d of snap.docs) {
          try {
            await withTimeout(deleteDoc(doc(db, 'questions', d.id)), 1500);
            totalDeleted++;
          } catch (e) {
            console.warn('Error deleting question from firestore:', d.id, e);
          }
        }
      }
    } catch (e) {
      console.warn('Error clearing questions from firestore:', e);
    }
  }

  return { deleted: totalDeleted };
}

// Delete all questions for a specific subject
export async function deleteQuestionsBySubject(subjectId: string): Promise<{ deleted: number }> {
  const current = loadLocal<MCQQuestion[]>('questions', []);
  const toDelete = current.filter(q => q.subjectId === subjectId);
  const remaining = current.filter(q => q.subjectId !== subjectId);
  saveLocal('questions', remaining);

  let totalDeleted = toDelete.length;
  if (isFirebaseReady()) {
    for (const q of toDelete) {
      try {
        await withTimeout(deleteDoc(doc(db, 'questions', q.id)), 1500);
      } catch (e) {
        console.warn('Error deleting subject question from firestore:', q.id, e);
      }
    }
  }
  return { deleted: totalDeleted };
}

export async function restoreDemoQuestions(): Promise<{ restored: number }> {
  return { restored: 0 };
}

// ----------------- USER QUESTION REPORTING -----------------
export async function getQuestionReports(): Promise<QuestionReport[]> {
  const local = loadLocal<QuestionReport[]>('question_reports', []);
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'questionReports')));
      if (!snap.empty) {
        const cloud = snap.docs.map(d => ({ id: d.id, ...d.data() } as QuestionReport));
        const map = new Map<string, QuestionReport>();
        for (const r of local) map.set(r.id, r);
        for (const r of cloud) map.set(r.id, r);
        const merged = Array.from(map.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        saveLocal('question_reports', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getQuestionReports error:', e);
    }
  }
  return local;
}

export async function saveQuestionReport(report: QuestionReport): Promise<void> {
  const current = loadLocal<QuestionReport[]>('question_reports', []);
  const idx = current.findIndex(r => r.id === report.id);
  if (idx >= 0) current[idx] = report;
  else current.unshift(report);
  saveLocal('question_reports', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'questionReports', report.id), report));
    } catch (e) {
      console.warn('Firestore saveQuestionReport error:', e);
    }
  }
}

export async function updateQuestionReportStatus(id: string, status: QuestionReport['status']): Promise<void> {
  const current = loadLocal<QuestionReport[]>('question_reports', []);
  const report = current.find(r => r.id === id);
  if (report) {
    report.status = status;
    report.updatedAt = new Date().toISOString();
    saveLocal('question_reports', current);

    if (isFirebaseReady()) {
      try {
        await withTimeout(updateDoc(doc(db, 'questionReports', id), {
          status,
          updatedAt: report.updatedAt
        }));
      } catch (e) {
        console.warn('Firestore updateQuestionReportStatus error:', e);
      }
    }
  }
}

export async function deleteQuestionReport(id: string): Promise<void> {
  const current = loadLocal<QuestionReport[]>('question_reports', []).filter(r => r.id !== id);
  saveLocal('question_reports', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'questionReports', id)));
    } catch (e) {
      console.warn('Firestore deleteQuestionReport error:', e);
    }
  }
}

// ----------------- USER FEEDBACK / CONTACT -----------------
export async function getFeedbacks(): Promise<UserFeedback[]> {
  const local = loadLocal<UserFeedback[]>('user_feedbacks', []);
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'feedbacks')));
      if (!snap.empty) {
        const cloud = snap.docs.map(d => ({ id: d.id, ...d.data() } as UserFeedback));
        const map = new Map<string, UserFeedback>();
        for (const f of local) map.set(f.id, f);
        for (const f of cloud) map.set(f.id, f);
        const merged = Array.from(map.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        saveLocal('user_feedbacks', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getFeedbacks error:', e);
    }
  }
  return local;
}

export async function saveFeedback(feedback: UserFeedback): Promise<void> {
  const current = loadLocal<UserFeedback[]>('user_feedbacks', []);
  const idx = current.findIndex(f => f.id === feedback.id);
  if (idx >= 0) current[idx] = feedback;
  else current.unshift(feedback);
  saveLocal('user_feedbacks', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'feedbacks', feedback.id), feedback));
    } catch (e) {
      console.warn('Firestore saveFeedback error:', e);
    }
  }
}

export async function updateFeedbackStatus(id: string, status: UserFeedback['status']): Promise<void> {
  const current = loadLocal<UserFeedback[]>('user_feedbacks', []);
  const feedback = current.find(f => f.id === id);
  if (feedback) {
    feedback.status = status;
    saveLocal('user_feedbacks', current);

    if (isFirebaseReady()) {
      try {
        await withTimeout(updateDoc(doc(db, 'feedbacks', id), { status }));
      } catch (e) {
        console.warn('Firestore updateFeedbackStatus error:', e);
      }
    }
  }
}

export async function deleteFeedback(id: string): Promise<void> {
  const current = loadLocal<UserFeedback[]>('user_feedbacks', []).filter(f => f.id !== id);
  saveLocal('user_feedbacks', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(deleteDoc(doc(db, 'feedbacks', id)));
    } catch (e) {
      console.warn('Firestore deleteFeedback error:', e);
    }
  }
}

// ----------------- ADMIN ACTIVITY LOG -----------------
export async function getAdminLogs(): Promise<AdminLog[]> {
  const local = loadLocal<AdminLog[]>('admin_logs', []);
  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'adminLogs')));
      if (!snap.empty) {
        const cloud = snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminLog));
        const map = new Map<string, AdminLog>();
        for (const l of local) map.set(l.id, l);
        for (const l of cloud) map.set(l.id, l);
        const merged = Array.from(map.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        saveLocal('admin_logs', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getAdminLogs error:', e);
    }
  }
  return local;
}

export async function logAdminAction(
  adminId: string,
  adminEmail: string,
  action: string,
  targetType: AdminLog['targetType'],
  details?: string
): Promise<void> {
  const newLog: AdminLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    adminId,
    adminEmail,
    action,
    targetType,
    details,
    createdAt: new Date().toISOString()
  };

  const current = loadLocal<AdminLog[]>('admin_logs', []);
  current.unshift(newLog);
  // Cap at 200 logs to prevent memory overflow
  if (current.length > 200) current.pop();
  saveLocal('admin_logs', current);

  if (isFirebaseReady()) {
    try {
      await withTimeout(setDoc(doc(db, 'adminLogs', newLog.id), newLog));
    } catch (e) {
      console.warn('Firestore logAdminAction error:', e);
    }
  }
}

// ----------------- USERS MANAGEMENT -----------------
export async function getUsersList(): Promise<UserProfile[]> {
  const local = loadLocal<UserProfile[]>('users_list', [
    {
      uid: 'admin_master_1',
      email: 'admin@agriloksewa.gov.np',
      displayName: 'System Administrator',
      role: 'admin',
      createdAt: '2026-01-01T00:00:00.000Z'
    }
  ]);

  if (isFirebaseReady()) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'users')));
      if (!snap.empty) {
        const cloud = snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile));
        const map = new Map<string, UserProfile>();
        for (const u of local) map.set(u.uid, u);
        for (const u of cloud) map.set(u.uid, u);
        const merged = Array.from(map.values());
        saveLocal('users_list', merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getUsersList error:', e);
    }
  }
  return local;
}

export async function updateUserRole(uid: string, newRole: UserRole): Promise<void> {
  const current = loadLocal<UserProfile[]>('users_list', []);
  const target = current.find(u => u.uid === uid);
  if (target) {
    target.role = newRole;
    saveLocal('users_list', current);
  }

  if (isFirebaseReady()) {
    try {
      await withTimeout(updateDoc(doc(db, 'users', uid), { role: newRole }));
    } catch (e) {
      console.warn('Firestore updateUserRole error:', e);
    }
  }
}

// ----------------- FIREBASE STORAGE UPLOAD HELPER -----------------
export async function uploadFileToFirebaseStorage(
  file: File, 
  folder: string = 'materials'
): Promise<string> {
  if (isRealFirebaseConfigured && storage) {
    try {
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${folder}/${Date.now()}_${cleanFileName}`;
      const storageReference = ref(storage, storagePath);
      const uploadResult = await uploadBytes(storageReference, file);
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      return downloadUrl;
    } catch (err) {
      console.warn('Firebase Storage upload failed, falling back to data URL:', err);
    }
  }

  // Mobile / offline / mock fallback: convert to base64 Data URL or Object URL
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export async function deleteFileFromFirebaseStorage(fileUrl: string): Promise<void> {
  if (!fileUrl) return;
  if (isRealFirebaseConfigured && storage && fileUrl.includes('firebasestorage.googleapis.com')) {
    try {
      const fileRef = ref(storage, fileUrl);
      await deleteObject(fileRef);
    } catch (err) {
      console.warn('Firebase Storage file delete failed:', err);
    }
  }
}

// Aliases for admin tabs
export const getUserFeedbacks = getFeedbacks;
export const updateUserFeedbackStatus = updateFeedbackStatus;
export const deleteUserFeedback = deleteFeedback;
export const getAllUsers = getUsersList;


