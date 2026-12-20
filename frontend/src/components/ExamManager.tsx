// frontend/src/components/ExamManager.tsx
// Panel Kelola Ujian Kelas (Mingguan, UTS, & UAS) di Meja Guru — Plastisin 3D

import {
  createExamApi,
  deleteExamApi,
  fetchExamResults,
  fetchExams,
  generateExamQuestions,
  getExamTypeLabel,
  resetExamAttemptApi,
  updateExamStatusApi,
  type ExamItem,
  type ExamQuestion,
  type ExamStatus,
  type ExamSubmission,
  type ExamType,
} from "@/lib/api/examsApi";
import { playClickSound } from "@/lib/soundEffects";
import { useEffect, useState } from "react";

export default function ExamManager() {
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ExamType>("mingguan");
  const [subject, setSubject] = useState<"pkn" | "bjawa">("pkn");
  const [grade, setGrade] = useState("Semua Kelas");
  const [topic, setTopic] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [questionCount, setQuestionCount] = useState(5);
  const [allowRetake, setAllowRetake] = useState(true);
  const [draftQuestions, setDraftQuestions] = useState<ExamQuestion[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Results viewer state
  const [selectedExamForResults, setSelectedExamForResults] = useState<ExamItem | null>(null);
  const [results, setResults] = useState<ExamSubmission[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);

  async function loadExams() {
    setLoading(true);
    try {
      const list = await fetchExams();
      setExams(list);
    } catch {
      setFeedback("Gagal memuat daftar ujian.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExams();
  }, []);

  function handleChangeType(nextType: ExamType) {
    setType(nextType);
    if (nextType === "mingguan") {
      setDurationMinutes(15);
      setQuestionCount(5);
      setAllowRetake(true);
    } else if (nextType === "uts") {
      setDurationMinutes(25);
      setQuestionCount(8);
      setAllowRetake(false);
    } else {
      setDurationMinutes(40);
      setQuestionCount(10);
      setAllowRetake(false);
    }
  }

  async function handleGenerateQuestions() {
    playClickSound();
    setGenerating(true);
    setFeedback(null);
    try {
      const res = await generateExamQuestions({
        type,
        subject,
        grade: grade === "Semua Kelas" ? "Kelas 4" : grade,
        topic: topic.trim() || title.trim() || "Gotong Royong dan Nilai Pancasila",
        count: questionCount,
      });
      setDraftQuestions(res.questions);
      setFeedback(
        res.source === "fallback"
          ? `Berhasil menyiapkan ${res.questions.length} soal cadangan lokal. Silakan periksa sebelum diterbitkan.`
          : `Berhasil membuat ${res.questions.length} soal menggunakan Gemini (${res.source}). Silakan periksa sebelum diterbitkan.`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal membuat soal.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveExam() {
    if (!title.trim()) {
      setFeedback("Judul ujian wajib diisi.");
      return;
    }
    if (draftQuestions.length === 0) {
      setFeedback("Klik 'Buat Soal Otomatis' terlebih dahulu.");
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await createExamApi({
        title: title.trim(),
        type,
        subject,
        grade,
        durationMinutes,
        allowRetake,
        status: "open",
        topic: topic.trim() || title.trim(),
        questions: draftQuestions,
      });
      setTitle("");
      setTopic("");
      setDraftQuestions([]);
      setShowCreateForm(false);
      setFeedback("Ujian baru berhasil diterbitkan dan langsung terlihat oleh siswa.");
      await loadExams();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Gagal menyimpan ujian.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(exam: ExamItem, nextStatus: ExamStatus) {
    playClickSound();
    try {
      await updateExamStatusApi(exam.id, nextStatus);
      await loadExams();
    } catch {
      setFeedback("Gagal mengubah status ujian.");
    }
  }

  async function handleDelete(exam: ExamItem) {
    if (!window.confirm(`Hapus ujian "${exam.title}" beserta seluruh hasil siswanya?`)) return;
    try {
      await deleteExamApi(exam.id);
      if (selectedExamForResults?.id === exam.id) setSelectedExamForResults(null);
      await loadExams();
    } catch {
      setFeedback("Gagal menghapus ujian.");
    }
  }

  async function handleOpenResults(exam: ExamItem) {
    playClickSound();
    setSelectedExamForResults(exam);
    setLoadingResults(true);
    try {
      const list = await fetchExamResults({ examId: exam.id });
      setResults(list);
    } catch {
      setResults([]);
    } finally {
      setLoadingResults(false);
    }
  }

  async function handleResetAttempt(examId: string, studentId: string) {
    if (!window.confirm("Izinkan siswa ini mengerjakan ulang ujian?")) return;
    try {
      await resetExamAttemptApi(examId, studentId);
      setResults((prev) => prev.filter((r) => !(r.examId === examId && r.studentId === studentId)));
    } catch {
      setFeedback("Gagal mereset percobaan siswa.");
    }
  }

  return (
    <section className="clay-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-cream-300 pb-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Kelola Ujian Kelas (Mingguan, UTS, &amp; UAS)
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Buat paket soal otomatis dengan Gemini, atur buka/tutup ujian, dan pantau nilai siswa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setShowCreateForm((v) => !v);
          }}
          className={`px-5 py-2.5 text-sm shrink-0 cursor-pointer ${
            showCreateForm ? "clay-btn clay-btn-cream" : "clay-btn clay-btn-mint"
          }`}
        >
          {showCreateForm ? "Tutup Form" : "+ Buat Ujian Baru"}
        </button>
      </div>

      {feedback && (
        <div className="clay-card-honey p-3 text-xs font-bold text-amber-950">{feedback}</div>
      )}

      {/* FORM BUAT UJIAN BARU */}
      {showCreateForm && (
        <div className="bg-cream-50 border-2 border-cream-300 rounded-3xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Jenis Ujian
              </label>
              <select
                value={type}
                onChange={(e) => handleChangeType(e.target.value as ExamType)}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              >
                <option value="mingguan">Ujian Mingguan</option>
                <option value="uts">UTS (Tengah Semester)</option>
                <option value="uas">UAS (Akhir Semester)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Mata Pelajaran
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as "pkn" | "bjawa")}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              >
                <option value="pkn">Pendidikan Pancasila (PKn)</option>
                <option value="bjawa">Bahasa Jawa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">Kelas</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              >
                <option value="Semua Kelas">Semua Kelas (1–6)</option>
                <option value="Kelas 1">Kelas 1</option>
                <option value="Kelas 2">Kelas 2</option>
                <option value="Kelas 3">Kelas 3</option>
                <option value="Kelas 4">Kelas 4</option>
                <option value="Kelas 5">Kelas 5</option>
                <option value="Kelas 6">Kelas 6</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Judul Ujian
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: UTS PKn Kelas 4 Semester Ganjil"
                className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Topik Materi
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Gotong Royong & Musyawarah"
                className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Durasi (Menit)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Jumlah Soal
              </label>
              <input
                type="number"
                min={3}
                max={25}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value) || 5)}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border-2 border-cream-300 bg-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-extrabold text-slate-700 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={allowRetake}
                onChange={(e) => setAllowRetake(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>Izinkan siswa mengulang</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateQuestions}
              className="clay-btn clay-btn-sky px-5 py-2.5 text-xs disabled:opacity-60 cursor-pointer"
            >
              {generating ? "Menyiapkan Soal..." : "Buat Soal Otomatis (Gemini)"}
            </button>
            <button
              type="button"
              disabled={saving || draftQuestions.length === 0}
              onClick={handleSaveExam}
              className="clay-btn clay-btn-mint px-6 py-2.5 text-xs disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Menerbitkan..." : "Terbitkan ke Siswa"}
            </button>
          </div>

          {/* Pratinjau Soal Draft */}
          {draftQuestions.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t-2 border-cream-300">
              <p className="text-xs font-extrabold text-slate-800">
                Pratinjau Soal ({draftQuestions.length} soal siap diterbitkan):
              </p>
              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {draftQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="bg-white border border-cream-300 rounded-xl p-3 text-xs flex items-start justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <p className="font-extrabold text-slate-900">
                        {idx + 1}. {q.question}
                      </p>
                      <p className="text-slate-600 font-semibold">
                        Kunci: {["A", "B", "C", "D"][q.correctOption]} — {q.options[q.correctOption]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftQuestions((prev) => prev.filter((item) => item.id !== q.id))
                      }
                      className="text-[11px] font-bold text-rose-600 hover:underline shrink-0 cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DAFTAR UJIAN */}
      {loading ? (
        <p className="text-xs font-bold text-slate-600">Memuat daftar ujian...</p>
      ) : exams.length === 0 ? (
        <p className="text-xs font-bold text-slate-600">Belum ada ujian yang dibuat.</p>
      ) : (
        <div className="space-y-3">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="bg-white border-2 border-cream-300 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 clay-pill bg-clay-honey border border-amber-300 text-amber-950">
                    {getExamTypeLabel(exam.type)}
                  </span>
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 clay-pill bg-clay-sky border border-sky-300 text-sky-950">
                    {exam.grade}
                  </span>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                      exam.status === "open"
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {exam.status === "open" ? "Dibuka" : "Ditutup"}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-slate-900">{exam.title}</h3>
                <p className="text-xs font-semibold text-slate-600">
                  {exam.subject === "bjawa" ? "Bahasa Jawa" : "PKn"} &middot;{" "}
                  {exam.questions.length} soal &middot; {exam.durationMinutes} menit &middot;{" "}
                  {exam.allowRetake ? "Boleh ulang" : "1x percobaan"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenResults(exam)}
                  className="clay-btn clay-btn-cream px-3.5 py-2 text-xs cursor-pointer"
                >
                  Hasil Siswa
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleToggleStatus(exam, exam.status === "open" ? "closed" : "open")
                  }
                  className={`px-3.5 py-2 text-xs cursor-pointer ${
                    exam.status === "open"
                      ? "clay-btn clay-btn-honey"
                      : "clay-btn clay-btn-mint"
                  }`}
                >
                  {exam.status === "open" ? "Tutup Ujian" : "Buka Ujian"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(exam)}
                  className="text-xs font-extrabold text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl border border-rose-200 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REKAP HASIL SISWA */}
      {selectedExamForResults && (
        <div className="bg-cream-50 border-2 border-sky-300 rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Hasil Siswa: {selectedExamForResults.title}
              </h3>
              <p className="text-xs font-semibold text-slate-600">
                Batas tuntas (KKTP): 70. Klik Reset untuk mengizinkan siswa mengulang.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedExamForResults(null)}
              className="text-xs font-extrabold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Tutup
            </button>
          </div>

          {loadingResults ? (
            <p className="text-xs font-bold text-slate-600">Memuat nilai siswa...</p>
          ) : results.length === 0 ? (
            <p className="text-xs font-bold text-slate-600">
              Belum ada siswa yang mengumpulkan ujian ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse bg-white rounded-xl overflow-hidden border border-cream-300">
                <thead>
                  <tr className="bg-sky-50 border-b border-cream-300 text-slate-700">
                    <th className="p-3">Nama Siswa</th>
                    <th className="p-3">Kelas</th>
                    <th className="p-3">Nilai</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Waktu</th>
                    <th className="p-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-extrabold text-slate-900">{r.studentName}</td>
                      <td className="p-3 font-semibold text-slate-700">{r.grade}</td>
                      <td className="p-3 font-display font-bold text-base text-slate-900">
                        {r.score}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${
                            r.passed
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {r.passed ? "Tuntas" : "Perlu Bimbingan"}
                        </span>
                      </td>
                      <td className="p-3 text-slate-600 font-semibold">{r.submittedAt}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => handleResetAttempt(r.examId, r.studentId)}
                          className="text-xs font-extrabold text-sky-700 hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
