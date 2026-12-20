// frontend/src/views/UjianKelasPage.tsx
// Halaman Ujian Kelas Siswa SD (Ujian Mingguan, UTS, & UAS) — Plastisin 3D

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import {
  fetchExamResults,
  fetchExams,
  getExamTypeLabel,
  submitExamApi,
  type ExamItem,
  type ExamSubmission,
  type ExamType,
} from "@/lib/api/examsApi";
import { playClickSound, playCoinSound } from "@/lib/soundEffects";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function UjianKelasPage() {
  useDocumentTitle("Ujian Kelas — ExplainMyLesson SD");

  const [studentInfo, setStudentInfo] = useState<{
    id: string;
    name: string;
    grade: string;
  }>({ id: "student-ghandur", name: "Ghandur Fauzan", grade: "Kelas 4" });

  const [exams, setExams] = useState<ExamItem[]>([]);
  const [results, setResults] = useState<ExamSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"semua" | ExamType>("semua");

  // Active exam runner state
  const [activeExam, setActiveExam] = useState<ExamItem | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Result / review state
  const [viewResult, setViewResult] = useState<{
    exam: ExamItem;
    submission: ExamSubmission;
  } | null>(null);

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem("user_profile");
      const storedGrade = localStorage.getItem("student_active_grade");
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile);
        setStudentInfo({
          id: parsed?.id || parsed?.email || "student-ghandur",
          name: parsed?.name || "Siswa SD",
          grade: storedGrade || parsed?.kelas || "Kelas 4",
        });
      } else if (storedGrade) {
        setStudentInfo((prev) => ({ ...prev, grade: storedGrade }));
      }
    } catch {
      // gunakan nilai default
    }
  }, []);

  async function loadData(grade: string, studentId: string) {
    setLoading(true);
    setError(null);
    try {
      const [examList, resultList] = await Promise.all([
        fetchExams({ kelas: grade, status: "open" }),
        fetchExamResults({ studentId }),
      ]);
      setExams(examList);
      setResults(resultList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data ujian.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(studentInfo.grade, studentInfo.id);
  }, [studentInfo.grade, studentInfo.id]);

  // Countdown timer saat mengerjakan ujian
  useEffect(() => {
    if (!activeExam) return;
    if (secondsLeft <= 0) {
      handleFinishExam(true);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, secondsLeft]);

  const resultMap = useMemo(() => {
    const map = new Map<string, ExamSubmission>();
    for (const r of results) {
      map.set(r.examId, r);
    }
    return map;
  }, [results]);

  const filteredExams = useMemo(() => {
    if (filterType === "semua") return exams;
    return exams.filter((e) => e.type === filterType);
  }, [exams, filterType]);

  function handleStartExam(exam: ExamItem) {
    playClickSound();
    setViewResult(null);
    setAnswers({});
    setCurrentIdx(0);
    setSecondsLeft(exam.durationMinutes * 60);
    setStartedAt(Date.now());
    setActiveExam(exam);
  }

  async function handleFinishExam(autoSubmitted = false) {
    if (!activeExam || submitting) return;
    if (!autoSubmitted) {
      const answeredCount = Object.keys(answers).length;
      const total = activeExam.questions.length;
      const msg =
        answeredCount < total
          ? `Baru ${answeredCount} dari ${total} soal yang dijawab. Yakin ingin mengumpulkan sekarang?`
          : "Yakin ingin mengumpulkan seluruh jawaban ujian ini?";
      if (!window.confirm(msg)) return;
    }

    setSubmitting(true);
    try {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const submission = await submitExamApi(activeExam.id, {
        studentId: studentInfo.id,
        studentName: studentInfo.name,
        grade: studentInfo.grade,
        answers,
        timeSpentSeconds: elapsed,
      });
      if (submission.passed) playCoinSound();
      setResults((prev) => [submission, ...prev.filter((r) => r.examId !== submission.examId)]);
      setViewResult({ exam: activeExam, submission });
      setActiveExam(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal mengumpulkan jawaban.");
    } finally {
      setSubmitting(false);
    }
  }

  // --- MODE HASIL & PEMBAHASAN ---
  if (viewResult) {
    const { exam, submission } = viewResult;
    const optionLetters = ["A", "B", "C", "D"];
    return (
      <div className="space-y-6 clay-canvas min-h-screen p-4 rounded-3xl">
        <div
          className={`p-6 sm:p-8 text-center space-y-4 animate-clay-pop ${
            submission.passed ? "clay-card-mint" : "clay-card-honey"
          }`}
        >
          <span className="inline-block text-xs font-extrabold px-3.5 py-1 clay-pill bg-white border-2 border-slate-200 text-slate-800">
            Hasil Ujian {getExamTypeLabel(exam.type)} &middot; {exam.grade}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {exam.title}
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <div className="bg-white rounded-3xl border-2 border-slate-200 px-8 py-4 shadow-sm">
              <div className="text-xs font-extrabold text-slate-500">Nilai Akhir</div>
              <div
                className={`font-display text-5xl font-bold ${
                  submission.passed ? "text-emerald-600" : "text-amber-600"
                }`}
              >
                {submission.score}
              </div>
              <div className="text-xs font-bold text-slate-600">
                Benar {submission.correctCount} dari {submission.totalQuestions} soal
              </div>
            </div>
            <div className="space-y-2 text-left max-w-xs">
              <p className="font-display text-lg font-bold text-slate-900">
                {submission.passed
                  ? "Selamat! Kamu sudah tuntas."
                  : "Tetap semangat! Pelajari pembahasannya ya."}
              </p>
              <p className="text-xs font-bold text-slate-700">
                Waktu pengerjaan: {formatTimer(submission.timeSpentSeconds)} &middot; Dikumpulkan{" "}
                {submission.submittedAt}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setViewResult(null);
              }}
              className="clay-btn clay-btn-sky px-6 py-3 text-sm cursor-pointer"
            >
              Kembali ke Daftar Ujian
            </button>
            <Link to="/dashboard/pelajar" className="clay-btn clay-btn-cream px-6 py-3 text-sm">
              Kembali Belajar
            </Link>
          </div>
        </div>

        {/* Pembahasan Jawaban */}
        <div className="clay-card p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Pembahasan Soal</h2>
          <div className="space-y-3">
            {exam.questions.map((q, idx) => {
              const ans = submission.answers.find((a) => a.questionId === q.id);
              const isCorrect = ans?.isCorrect ?? false;
              const selected = ans?.selectedOption ?? -1;
              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-2xl border-2 space-y-2 ${
                    isCorrect
                      ? "bg-emerald-50 border-emerald-300"
                      : "bg-rose-50 border-rose-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-sm text-slate-900">
                      {idx + 1}. {q.question}
                    </p>
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0 ${
                        isCorrect
                          ? "bg-emerald-200 text-emerald-950"
                          : "bg-rose-200 text-rose-950"
                      }`}
                    >
                      {isCorrect ? "Benar" : "Salah"}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-700">
                    Jawabanmu:{" "}
                    <b>
                      {selected >= 0
                        ? `${optionLetters[selected]}. ${q.options[selected]}`
                        : "Tidak dijawab"}
                    </b>
                    {!isCorrect && (
                      <>
                        {" "}
                        &middot; Kunci benar:{" "}
                        <b className="text-emerald-800">
                          {optionLetters[q.correctOption]}. {q.options[q.correctOption]}
                        </b>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                    Penjelasan: {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- MODE MENGERJAKAN UJIAN ---
  if (activeExam) {
    const q = activeExam.questions[currentIdx];
    const total = activeExam.questions.length;
    const answeredCount = Object.keys(answers).length;
    const isLowTime = secondsLeft <= 60;
    const optionLetters = ["A", "B", "C", "D"];

    return (
      <div className="space-y-5 clay-canvas min-h-screen p-4 rounded-3xl">
        {/* Bar Atas Fokus: Judul & Timer */}
        <header className="clay-hero-sky p-4 sm:p-5 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-block text-[11px] font-extrabold bg-amber-300 text-amber-950 px-3 py-0.5 rounded-full">
              {getExamTypeLabel(activeExam.type)} &middot;{" "}
              {activeExam.subject === "bjawa" ? "Bahasa Jawa" : "PKn"}
            </span>
            <h1 className="font-display text-lg sm:text-xl font-bold">{activeExam.title}</h1>
          </div>

          <div
            className={`px-5 py-2.5 rounded-2xl border-2 text-center shrink-0 ${
              isLowTime
                ? "bg-rose-500 border-rose-200 text-white"
                : "bg-cream-50 border-sky-200 text-sky-950"
            }`}
          >
            <div className="text-[10px] font-extrabold uppercase tracking-wide">Sisa Waktu</div>
            <div className="font-display text-2xl font-bold leading-none">
              {formatTimer(secondsLeft)}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Panel Soal */}
          <main className="lg:col-span-8 clay-card p-6 sm:p-7 space-y-5 animate-clay-pop">
            <div className="flex items-center justify-between border-b-2 border-cream-300 pb-3">
              <span className="font-display font-bold text-base text-sky-900">
                Soal {currentIdx + 1} dari {total}
              </span>
              <span className="text-xs font-extrabold text-slate-600">
                Terjawab: {answeredCount}/{total}
              </span>
            </div>

            {q && (
              <>
                <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed">
                  {q.question}
                </p>

                <div className="space-y-3">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        }}
                        className={`w-full text-left p-4 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3.5 ${
                          selected
                            ? "bg-sky-100 border-sky-500 text-sky-950 shadow-[0_4px_0_#0284c7]"
                            : "bg-white border-cream-300 text-slate-800 hover:border-sky-400"
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 border-2 ${
                            selected
                              ? "bg-sky-600 border-sky-800 text-white"
                              : "bg-cream-100 border-cream-300 text-slate-700"
                          }`}
                        >
                          {optionLetters[optIdx]}
                        </span>
                        <span className="font-bold text-sm sm:text-base">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-cream-300">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="clay-btn clay-btn-cream px-5 py-2.5 text-sm disabled:opacity-45 cursor-pointer"
              >
                Sebelumnya
              </button>

              {currentIdx < total - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                  className="clay-btn clay-btn-sky px-6 py-2.5 text-sm cursor-pointer"
                >
                  Soal Berikutnya
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleFinishExam(false)}
                  className="clay-btn clay-btn-mint px-7 py-2.5 text-sm disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Mengirim..." : "Kumpulkan Jawaban"}
                </button>
              )}
            </div>
          </main>

          {/* Navigasi Nomor Soal */}
          <aside className="lg:col-span-4 clay-card p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-slate-900">Nomor Soal</h2>
            <div className="grid grid-cols-5 gap-2">
              {activeExam.questions.map((item, i) => {
                const isActive = i === currentIdx;
                const isDone = typeof answers[item.id] === "number";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(i)}
                    className={`h-10 rounded-xl font-display font-bold text-sm border-2 transition cursor-pointer ${
                      isActive
                        ? "bg-amber-300 border-amber-600 text-amber-950"
                        : isDone
                          ? "bg-emerald-200 border-emerald-500 text-emerald-950"
                          : "bg-white border-cream-300 text-slate-600 hover:border-sky-400"
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleFinishExam(false)}
              className="w-full clay-btn clay-btn-mint py-3 text-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Mengirim..." : "Selesai & Kumpulkan"}
            </button>
          </aside>
        </div>
      </div>
    );
  }

  // --- DAFTAR UJIAN KELAS ---
  return (
    <div className="space-y-6 clay-canvas min-h-screen p-4 rounded-3xl">
      <section className="clay-hero-sky p-6 sm:p-8 text-white animate-clay-pop flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold bg-amber-300 text-amber-950 px-3.5 py-1 clay-pill border-2 border-amber-500">
              {studentInfo.grade}
            </span>
            <span className="text-xs font-extrabold bg-cream-50 text-sky-950 px-3.5 py-1 clay-pill border-2 border-sky-200">
              Mingguan &middot; UTS &middot; UAS
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">Ujian Kelas</h1>
          <p className="text-sm text-sky-50 font-bold max-w-xl">
            Pilih ujian yang dibuka oleh Bapak/Ibu Guru. Khusus UTS dan UAS berlaku 1 kali percobaan.
          </p>
        </div>

        <Link
          to="/dashboard/pelajar"
          className="clay-btn clay-btn-cream px-5 py-3 text-sm shrink-0 text-center whitespace-nowrap"
        >
          &larr; Kembali Belajar
        </Link>
      </section>

      {/* Filter Jenis Ujian */}
      <div className="flex flex-wrap gap-2.5">
        {(
          [
            { value: "semua", label: "Semua Ujian" },
            { value: "mingguan", label: "Ujian Mingguan" },
            { value: "uts", label: "UTS" },
            { value: "uas", label: "UAS" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              playClickSound();
              setFilterType(tab.value);
            }}
            className={`px-4 py-2 text-xs cursor-pointer ${
              filterType === tab.value
                ? "clay-btn clay-btn-honey"
                : "clay-btn clay-btn-cream"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="clay-card p-8 text-center font-bold text-slate-600">
          Memuat daftar ujian kelas...
        </div>
      ) : error ? (
        <div className="clay-card-honey p-6 text-center font-bold text-amber-950">{error}</div>
      ) : filteredExams.length === 0 ? (
        <div className="clay-card p-8 text-center space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-800">
            Belum ada ujian yang dibuka
          </h2>
          <p className="text-sm font-semibold text-slate-600">
            Silakan kembali nanti setelah Bapak/Ibu Guru membuka ujian untuk {studentInfo.grade}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => {
            const sub = resultMap.get(exam.id);
            const locked = Boolean(sub) && !exam.allowRetake;
            const cardTone =
              exam.type === "uas"
                ? "clay-card-honey"
                : exam.type === "uts"
                  ? "clay-card-sky"
                  : "clay-card-mint";

            return (
              <div
                key={exam.id}
                className={`${cardTone} clay-card-hover p-5 sm:p-6 flex flex-col justify-between gap-4 animate-clay-pop`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold bg-white px-3 py-0.5 clay-pill border border-slate-300 text-slate-900">
                      {getExamTypeLabel(exam.type)}
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-700">
                      {exam.subject === "bjawa" ? "Bahasa Jawa" : "PKn"}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                    {exam.title}
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    {exam.questions.length} soal &middot; {exam.durationMinutes} menit &middot;{" "}
                    {exam.allowRetake ? "Boleh mengulang" : "1x percobaan"}
                  </p>

                  {sub && (
                    <div className="bg-white/90 rounded-2xl border-2 border-emerald-300 p-3 text-xs font-extrabold text-slate-800 flex items-center justify-between">
                      <span>Skor Terakhir:</span>
                      <span className="font-display text-lg text-emerald-700">
                        {sub.score}/100
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {sub && (
                    <button
                      type="button"
                      onClick={() => setViewResult({ exam, submission: sub })}
                      className="w-full clay-btn clay-btn-cream py-2.5 text-xs cursor-pointer"
                    >
                      Lihat Pembahasan
                    </button>
                  )}

                  {locked ? (
                    <div className="text-center text-xs font-extrabold text-amber-950 bg-amber-200/80 rounded-2xl py-2.5 border border-amber-400">
                      Sudah Dikumpulkan (Terkunci)
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartExam(exam)}
                      className="w-full clay-btn clay-btn-mint py-3 text-sm cursor-pointer"
                    >
                      {sub ? "Kerjakan Ulang" : "Mulai Ujian"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
