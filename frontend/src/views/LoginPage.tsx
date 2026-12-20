// src/pages/LoginPage.tsx — Claymorphism Auth Page for ExplainMyLesson SD

import LoginForm from "@/components/LoginForm";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Link, useSearchParams } from "react-router-dom";

export default function LoginPage() {
  useDocumentTitle("Masuk — ExplainMyLesson SD");
  const [searchParams] = useSearchParams();
  const authError = searchParams.get("auth_error");
  const redirect = searchParams.get("redirect");

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10 clay-canvas text-slate-900 selection:bg-amber-200 selection:text-slate-900">
      <div className="w-full max-w-md space-y-6">
        {/* Back Link & Puffy Clay Crest */}
        <div className="text-center space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-900 clay-btn clay-btn-cream px-4 py-2 cursor-pointer"
          >
            <span>&larr; Kembali ke Beranda</span>
          </Link>

          <div className="flex justify-center pt-2">
            <div className="w-16 h-16 bg-amber-300 border-2 border-amber-500 clay-icon flex items-center justify-center">
              <svg
                className="w-8 h-8 text-amber-950"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.3}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              ExplainMyLesson SD
            </h1>
            <p className="text-sm text-slate-600 font-semibold">
              Belajar PKn &amp; Bahasa Jawa Kelas 1–6
            </p>
          </div>
        </div>

        {/* Puffy Clay Form Card */}
        <div className="clay-card p-6 sm:p-7">
          {authError && (
            <div className="mb-4 text-xs text-amber-950 clay-card-honey p-3.5 flex items-start gap-2 font-bold">
              <span className="font-extrabold text-amber-900 shrink-0">Info:</span>
              <p className="leading-relaxed">
                Waktu belajarmu tadi sudah berakhir. Yuk masuk lagi untuk lanjut belajar.
              </p>
            </div>
          )}

          <LoginForm redirectTo={redirect} />
        </div>

        <p className="text-center text-xs text-slate-600 font-bold">
          SD Negeri 1 Madiun &middot; Kurikulum Merdeka
        </p>
      </div>
    </main>
  );
}
