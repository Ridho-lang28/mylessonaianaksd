import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXAMS_DB_PATH = path.join(__dirname, "exams_db.json");

export type ExamType = "mingguan" | "uts" | "uas";
export type ExamStatus = "draft" | "open" | "closed";

export interface ExamQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctOption: number; // 0..3
  explanation: string;
}

export interface ExamItem {
  id: string;
  title: string;
  type: ExamType;
  subject: "pkn" | "bjawa";
  grade: string; // "Kelas 1" .. "Kelas 6" or "Semua Kelas"
  durationMinutes: number;
  allowRetake: boolean; // mingguan = true by default, uts/uas = false (1x unless teacher resets)
  status: ExamStatus;
  topic: string;
  createdAt: string;
  questions: ExamQuestion[];
}

export interface ExamSubmissionAnswer {
  questionId: string;
  selectedOption: number; // -1 if unanswered
  correctOption: number;
  isCorrect: boolean;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  grade: string;
  score: number; // 0..100
  correctCount: number;
  totalQuestions: number;
  passed: boolean; // >= 70 KKTP
  submittedAt: string;
  timeSpentSeconds: number;
  answers: ExamSubmissionAnswer[];
}

interface ExamsDatabase {
  exams: ExamItem[];
  submissions: ExamSubmission[];
}

function nowLabel() {
  return new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function buildFallbackExamQuestions(params: {
  type: ExamType;
  subject: "pkn" | "bjawa";
  grade: string;
  topic: string;
  count: number;
}): ExamQuestion[] {
  const { subject, topic, count } = params;
  const pknPool: Omit<ExamQuestion, "id">[] = [
    {
      question: "Semboyan bangsa Indonesia yang mengajarkan hidup rukun dalam keberagaman adalah...",
      options: ["Tut Wuri Handayani", "Bhinneka Tunggal Ika", "Ing Ngarsa Sung Tuladha", "Sumpah Pemuda"],
      correctOption: 1,
      explanation: "Bhinneka Tunggal Ika artinya berbeda-beda tetapi tetap satu jua.",
    },
    {
      question: "Sikap yang sesuai dengan sila ke-3 Pancasila (Persatuan Indonesia) di sekolah adalah...",
      options: ["Mengejek teman yang berbeda daerah", "Bekerja bakti membersihkan kelas bersama", "Memilih teman dari satu suku saja", "Berbicara sendiri saat upacara"],
      correctOption: 1,
      explanation: "Bekerja bakti bersama menumbuhkan persatuan dan gotong royong di kelas.",
    },
    {
      question: "Lambang sila ke-1 Pancasila pada perisai Garuda Pancasila adalah...",
      options: ["Bintang emas", "Rantai emas", "Pohon beringin", "Padi dan kapas"],
      correctOption: 0,
      explanation: "Bintang emas melambangkan Ketuhanan Yang Maha Esa (Sila ke-1).",
    },
    {
      question: "Ketika ada teman yang sedang beribadah, sikap kita sebaiknya...",
      options: ["Mengajak bermain keras di dekatnya", "Menghormati dan tidak mengganggu", "Menertawakan cara ibadahnya", "Berbicara dengan suara nyaring"],
      correctOption: 1,
      explanation: "Menghormati teman yang beribadah adalah wujud toleransi sesuai Sila ke-1.",
    },
    {
      question: "Cara mengambil keputusan bersama yang baik di kelas disebut...",
      options: ["Memaksa teman", "Musyawarah mufakat", "Memilih sendiri", "Bertengkar dahulu"],
      correctOption: 1,
      explanation: "Musyawarah mufakat adalah penerapan Sila ke-4 Pancasila.",
    },
    {
      question: "Contoh kegiatan gotong royong di lingkungan rumah adalah...",
      options: ["Membiarkan sampah menumpuk", "Membantu orang tua menyapu halaman", "Bermain gim sampai lupa waktu", "Menonton TV saat semua bekerja"],
      correctOption: 1,
      explanation: "Membantu membersihkan rumah meringankan pekerjaan bersama.",
    },
    {
      question: "Padi dan kapas adalah lambang Pancasila untuk sila ke...",
      options: ["Sila ke-2", "Sila ke-3", "Sila ke-4", "Sila ke-5"],
      correctOption: 3,
      explanation: "Padi dan kapas melambangkan keadilan sosial bagi seluruh rakyat Indonesia (Sila ke-5).",
    },
    {
      question: "Saat berjalan di dekat orang yang lebih tua, sebaiknya kita bersikap...",
      options: ["Berlari tanpa permisi", "Berbicara santun dan memberi salam", "Mendorong agar cepat lewat", "Diam sambil membuang muka"],
      correctOption: 1,
      explanation: "Bersikap sopan dan memberi salam mencerminkan nilai kemanusiaan dan tata krama.",
    },
    {
      question: "Jika aturan kelas sudah disepakati bersama, maka setiap siswa wajib...",
      options: ["Mematuhinya dengan tanggung jawab", "Mengikutinya saat diawasi guru saja", "Melanggarnya diam-diam", "Membiarkan teman lain yang patuh"],
      correctOption: 0,
      explanation: "Aturan bersama dibuat agar suasana belajar tertib dan nyaman bagi semua.",
    },
    {
      question: "Contoh hak siswa di lingkungan sekolah adalah...",
      options: ["Membuang sampah sembarangan", "Mendapat pelajaran dan bimbingan dari guru", "Mencoret-coret meja kelas", "Datang terlambat setiap hari"],
      correctOption: 1,
      explanation: "Mendapat pengajaran adalah hak siswa, sedangkan menjaga kebersihan adalah kewajiban.",
    },
  ];

  const bjawaPool: Omit<ExamQuestion, "id">[] = [
    {
      question: "Tembung krama aluse saka tembung 'mangan' yaiku...",
      options: ["Tilem", "Dhahar", "Tindak", "Sare"],
      correctOption: 1,
      explanation: "Mangan (ngoko) = nedha (krama lugu) = dhahar (krama alus).",
    },
    {
      question: "Anak kewan sapi ing Basa Jawa arane...",
      options: ["Meri", "Cemeng", "Pedhet", "Kuthuk"],
      correctOption: 2,
      explanation: "Anak sapi = pedhet; anak bebek = meri; anak kucing = cemeng; anak pitik = kuthuk.",
    },
    {
      question: "Yen matur marang Bapak utawa Ibu Guru, kita becike migunakake basa...",
      options: ["Ngoko kasar", "Krama alus", "Basa gaul", "Basa srawung kasar"],
      correctOption: 1,
      explanation: "Basa krama alus digunakake kanggo ngurmati wong sing luwih tuwa utawa guru.",
    },
    {
      question: "Jumlah aksara Jawa legena (carakan) kang wutuh yaiku...",
      options: ["15 aksara", "18 aksara", "20 aksara", "24 aksara"],
      correctOption: 2,
      explanation: "Aksara Jawa legena (ha na ca ra ka nganti nga) ana 20 cacahe.",
    },
    {
      question: "Tembung krama aluse saka 'turu' yaiku...",
      options: ["Sare", "Mlampah", "Mirsani", "Mundhut"],
      correctOption: 0,
      explanation: "Turu (ngoko) yen dikramakake alus dadi sare.",
    },
    {
      question: "Sandhangan swara kanggo ngowahi swara vokal dadi 'i' arane...",
      options: ["Suku", "Wulu", "Pepet", "Taling"],
      correctOption: 1,
      explanation: "Wulu ngowahi vokal dadi 'i', suku dadi 'u', pepet dadi 'e', taling dadi 'é'.",
    },
    {
      question: "Tokoh Punokawan kang dadi bapake Gareng, Petruk, lan Bagong yaiku...",
      options: ["Arjuna", "Semar", "Werkudara", "Nakula"],
      correctOption: 1,
      explanation: "Semar iku pepundhen lan bapake Gareng, Petruk, sarta Bagong.",
    },
    {
      question: "Anak kewan pitik ing Basa Jawa diarani...",
      options: ["Cempe", "Belo", "Kuthuk", "Bledug"],
      correctOption: 2,
      explanation: "Anak pitik = kuthuk; anak wedhus = cempe; anak jaran = belo; anak gajah = bledug.",
    },
    {
      question: "Ukara 'Nyuwun sewu, Bu, kula badhe..." + ".' nuduhake sikap...",
      options: ["Ngece kanca", "Sopan santun", "Kesusu lan kasar", "Nesu"],
      correctOption: 1,
      explanation: "Ukara 'nyuwun sewu' iku pratandha unggah-ungguh lan sopan santun.",
    },
    {
      question: "Tembung krama aluse saka tembung 'lunga' yaiku...",
      options: ["Tindak", "Rawuh", "Dalem", "Asma"],
      correctOption: 0,
      explanation: "Lunga (ngoko) = kesah (krama lugu) = tindak (krama alus).",
    },
  ];

  const pool = subject === "bjawa" ? bjawaPool : pknPool;
  const target = Math.max(1, Math.min(count, 30));
  const result: ExamQuestion[] = [];
  for (let i = 0; i < target; i++) {
    const base = pool[i % pool.length]!;
    result.push({
      id: `q-${Date.now()}-${i + 1}`,
      question: i >= pool.length ? `[${topic}] ${base.question}` : base.question,
      options: [...base.options] as [string, string, string, string],
      correctOption: base.correctOption,
      explanation: base.explanation,
    });
  }
  return result;
}

function seedDatabase(): ExamsDatabase {
  const now = nowLabel();
  return {
    exams: [
      {
        id: "exam-mingguan-pkn-1",
        title: "Ujian Mingguan: Gotong Royong & Hidup Rukun",
        type: "mingguan",
        subject: "pkn",
        grade: "Semua Kelas",
        durationMinutes: 15,
        allowRetake: true,
        status: "open",
        topic: "Gotong Royong & Persatuan",
        createdAt: now,
        questions: buildFallbackExamQuestions({
          type: "mingguan",
          subject: "pkn",
          grade: "Semua Kelas",
          topic: "Gotong Royong & Persatuan",
          count: 5,
        }),
      },
      {
        id: "exam-uts-bjawa-1",
        title: "UTS Semester Ganjil: Basa Krama & Anak Kewan",
        type: "uts",
        subject: "bjawa",
        grade: "Semua Kelas",
        durationMinutes: 25,
        allowRetake: false,
        status: "open",
        topic: "Basa Krama, Aksara Jawa & Anak Kewan",
        createdAt: now,
        questions: buildFallbackExamQuestions({
          type: "uts",
          subject: "bjawa",
          grade: "Semua Kelas",
          topic: "Basa Krama & Anak Kewan",
          count: 8,
        }),
      },
      {
        id: "exam-uas-pkn-1",
        title: "UAS Semester Ganjil: Pancasila & Aturan Sekolah",
        type: "uas",
        subject: "pkn",
        grade: "Semua Kelas",
        durationMinutes: 40,
        allowRetake: false,
        status: "open",
        topic: "Seluruh Materi Semester Ganjil PKn",
        createdAt: now,
        questions: buildFallbackExamQuestions({
          type: "uas",
          subject: "pkn",
          grade: "Semua Kelas",
          topic: "Pancasila & Aturan Sekolah",
          count: 10,
        }),
      },
    ],
    submissions: [],
  };
}

function readDb(): ExamsDatabase {
  try {
    if (!fs.existsSync(EXAMS_DB_PATH)) {
      const seeded = seedDatabase();
      fs.writeFileSync(EXAMS_DB_PATH, JSON.stringify(seeded, null, 2), "utf8");
      return seeded;
    }
    const raw = fs.readFileSync(EXAMS_DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<ExamsDatabase>;
    return {
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    };
  } catch {
    return seedDatabase();
  }
}

function writeDb(db: ExamsDatabase) {
  fs.writeFileSync(EXAMS_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function matchesGrade(examGrade: string, targetGrade?: string): boolean {
  if (!targetGrade || targetGrade === "Semua Kelas") return true;
  if (!examGrade || examGrade === "Semua Kelas") return true;
  return examGrade.trim().toLowerCase() === targetGrade.trim().toLowerCase();
}

export function listExams(filters?: { kelas?: string; status?: string; type?: string }): ExamItem[] {
  const db = readDb();
  return db.exams.filter((exam) => {
    if (filters?.status && exam.status !== filters.status) return false;
    if (filters?.type && exam.type !== filters.type) return false;
    if (filters?.kelas && !matchesGrade(exam.grade, filters.kelas)) return false;
    return true;
  });
}

export function getExamById(id: string): ExamItem | undefined {
  return readDb().exams.find((e) => e.id === id);
}

export function createExam(input: {
  title: string;
  type: ExamType;
  subject: "pkn" | "bjawa";
  grade: string;
  durationMinutes: number;
  allowRetake?: boolean;
  status?: ExamStatus;
  topic: string;
  questions: ExamQuestion[];
}): ExamItem {
  const db = readDb();
  const exam: ExamItem = {
    id: `exam-${input.type}-${Date.now()}`,
    title: input.title.trim(),
    type: input.type,
    subject: input.subject,
    grade: input.grade || "Semua Kelas",
    durationMinutes: Math.max(5, Math.min(Number(input.durationMinutes) || 15, 120)),
    allowRetake: input.allowRetake ?? input.type === "mingguan",
    status: input.status ?? "open",
    topic: input.topic.trim() || input.title.trim(),
    createdAt: nowLabel(),
    questions: input.questions.map((q, idx) => ({
      id: q.id || `q-${Date.now()}-${idx + 1}`,
      question: q.question,
      options: q.options,
      correctOption: Math.max(0, Math.min(3, Number(q.correctOption) || 0)),
      explanation: q.explanation || "Periksa kembali materi terkait pada papan belajar.",
    })),
  };
  db.exams.unshift(exam);
  writeDb(db);
  return exam;
}

export function updateExamStatus(id: string, status: ExamStatus): ExamItem | null {
  const db = readDb();
  const idx = db.exams.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  db.exams[idx]!.status = status;
  writeDb(db);
  return db.exams[idx]!;
}

export function deleteExam(id: string): boolean {
  const db = readDb();
  const before = db.exams.length;
  db.exams = db.exams.filter((e) => e.id !== id);
  db.submissions = db.submissions.filter((s) => s.examId !== id);
  if (db.exams.length === before) return false;
  writeDb(db);
  return true;
}

export function getExamResults(filters?: { examId?: string; studentId?: string }): ExamSubmission[] {
  const db = readDb();
  return db.submissions.filter((sub) => {
    if (filters?.examId && sub.examId !== filters.examId) return false;
    if (filters?.studentId && sub.studentId !== filters.studentId) return false;
    return true;
  });
}

export function submitExamAttempt(params: {
  examId: string;
  studentId: string;
  studentName: string;
  grade: string;
  answers: Record<string, number>; // questionId -> option index
  timeSpentSeconds?: number;
}): { ok: true; submission: ExamSubmission } | { ok: false; error: string; status: number } {
  const db = readDb();
  const exam = db.exams.find((e) => e.id === params.examId);
  if (!exam) return { ok: false, error: "Ujian tidak ditemukan.", status: 404 };
  if (exam.status !== "open") {
    return { ok: false, error: "Ujian ini sedang ditutup oleh guru.", status: 403 };
  }

  const existingIdx = db.submissions.findIndex(
    (s) => s.examId === params.examId && s.studentId === params.studentId
  );
  if (existingIdx !== -1 && !exam.allowRetake) {
    return {
      ok: false,
      error: "Kamu sudah mengerjakan ujian ini (maksimal 1x percobaan). Minta guru untuk membuka ulang jika perlu.",
      status: 409,
    };
  }

  let correctCount = 0;
  const gradedAnswers: ExamSubmissionAnswer[] = exam.questions.map((q) => {
    const selected =
      typeof params.answers[q.id] === "number" ? params.answers[q.id]! : -1;
    const isCorrect = selected === q.correctOption;
    if (isCorrect) correctCount++;
    return {
      questionId: q.id,
      selectedOption: selected,
      correctOption: q.correctOption,
      isCorrect,
    };
  });

  const totalQuestions = exam.questions.length || 1;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const submission: ExamSubmission = {
    id: `sub-${Date.now()}`,
    examId: exam.id,
    studentId: params.studentId,
    studentName: params.studentName || "Siswa SD",
    grade: params.grade || "Kelas 4",
    score,
    correctCount,
    totalQuestions: exam.questions.length,
    passed: score >= 70,
    submittedAt: new Date().toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    timeSpentSeconds: Math.max(0, Number(params.timeSpentSeconds) || 0),
    answers: gradedAnswers,
  };

  if (existingIdx !== -1) {
    db.submissions[existingIdx] = submission;
  } else {
    db.submissions.unshift(submission);
  }
  writeDb(db);
  return { ok: true, submission };
}

export function resetStudentExamAttempt(examId: string, studentId: string): boolean {
  const db = readDb();
  const before = db.submissions.length;
  db.submissions = db.submissions.filter(
    (s) => !(s.examId === examId && s.studentId === studentId)
  );
  if (db.submissions.length === before) return false;
  writeDb(db);
  return true;
}
