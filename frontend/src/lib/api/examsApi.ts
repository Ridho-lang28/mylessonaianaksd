// frontend/src/lib/api/examsApi.ts
// Client API untuk Fitur Ujian Kelas (Mingguan, UTS, & UAS)

export type ExamType = "mingguan" | "uts" | "uas";
export type ExamStatus = "draft" | "open" | "closed";

export interface ExamQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctOption: number;
  explanation: string;
}

export interface ExamItem {
  id: string;
  title: string;
  type: ExamType;
  subject: "pkn" | "bjawa";
  grade: string;
  durationMinutes: number;
  allowRetake: boolean;
  status: ExamStatus;
  topic: string;
  createdAt: string;
  questions: ExamQuestion[];
}

export interface ExamSubmissionAnswer {
  questionId: string;
  selectedOption: number;
  correctOption: number;
  isCorrect: boolean;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  grade: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  submittedAt: string;
  timeSpentSeconds: number;
  answers: ExamSubmissionAnswer[];
}

export async function fetchExams(params?: {
  kelas?: string;
  status?: string;
  type?: string;
}): Promise<ExamItem[]> {
  const qs = new URLSearchParams();
  if (params?.kelas) qs.set("kelas", params.kelas);
  if (params?.status) qs.set("status", params.status);
  if (params?.type) qs.set("type", params.type);
  const res = await fetch(`/api/v1/exams${qs.toString() ? `?${qs.toString()}` : ""}`);
  if (!res.ok) throw new Error("Gagal memuat daftar ujian.");
  const data = (await res.json()) as { exams?: ExamItem[] };
  return data.exams ?? [];
}

export async function fetchExamResults(params?: {
  examId?: string;
  studentId?: string;
}): Promise<ExamSubmission[]> {
  const qs = new URLSearchParams();
  if (params?.examId) qs.set("examId", params.examId);
  if (params?.studentId) qs.set("studentId", params.studentId);
  const res = await fetch(`/api/v1/exams/results${qs.toString() ? `?${qs.toString()}` : ""}`);
  if (!res.ok) throw new Error("Gagal memuat hasil ujian.");
  const data = (await res.json()) as { results?: ExamSubmission[] };
  return data.results ?? [];
}

export async function generateExamQuestions(input: {
  type: ExamType;
  subject: "pkn" | "bjawa";
  grade: string;
  topic: string;
  count: number;
}): Promise<{ source: string; questions: ExamQuestion[] }> {
  const res = await fetch("/api/v1/exams/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    success?: boolean;
    message?: string;
    source?: string;
    questions?: ExamQuestion[];
  };
  if (!res.ok || !data.questions) {
    throw new Error(data.message || "Gagal membuat soal ujian.");
  }
  return { source: data.source || "fallback", questions: data.questions };
}

export async function createExamApi(input: {
  title: string;
  type: ExamType;
  subject: "pkn" | "bjawa";
  grade: string;
  durationMinutes: number;
  allowRetake: boolean;
  status: ExamStatus;
  topic: string;
  questions: ExamQuestion[];
}): Promise<ExamItem> {
  const res = await fetch("/api/v1/exams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as { success?: boolean; message?: string; exam?: ExamItem };
  if (!res.ok || !data.exam) throw new Error(data.message || "Gagal menyimpan ujian.");
  return data.exam;
}

export async function updateExamStatusApi(id: string, status: ExamStatus): Promise<ExamItem> {
  const res = await fetch(`/api/v1/exams/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const data = (await res.json()) as { success?: boolean; message?: string; exam?: ExamItem };
  if (!res.ok || !data.exam) throw new Error(data.message || "Gagal mengubah status ujian.");
  return data.exam;
}

export async function deleteExamApi(id: string): Promise<void> {
  const res = await fetch(`/api/v1/exams/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Gagal menghapus ujian.");
}

export async function submitExamApi(
  examId: string,
  payload: {
    studentId: string;
    studentName: string;
    grade: string;
    answers: Record<string, number>;
    timeSpentSeconds: number;
  }
): Promise<ExamSubmission> {
  const res = await fetch(`/api/v1/exams/${encodeURIComponent(examId)}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    success?: boolean;
    message?: string;
    submission?: ExamSubmission;
  };
  if (!res.ok || !data.submission) {
    throw new Error(data.message || "Gagal mengumpulkan ujian.");
  }
  return data.submission;
}

export async function resetExamAttemptApi(examId: string, studentId: string): Promise<void> {
  const res = await fetch(
    `/api/v1/exams/${encodeURIComponent(examId)}/results/${encodeURIComponent(studentId)}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error("Gagal mereset percobaan siswa.");
}

export function getExamTypeLabel(type: ExamType): string {
  switch (type) {
    case "uts":
      return "UTS";
    case "uas":
      return "UAS";
    default:
      return "Mingguan";
  }
}
