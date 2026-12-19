// frontend/src/views/Game3DStandalonePage.tsx
// Halaman Fullscreen Game Edukasi 3D Petualangan (Desa Pancasila & Suku Nusantara)
// Dapat diakses langsung dari Browser maupun Embedded Mobile WebView

import React, { Suspense, lazy } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useUIStore } from "@/lib/store/useUIStore";

const AdaptiveEduGameModal = lazy(() => import("@/components/AdaptiveEduGameModal"));

export default function Game3DStandalonePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentStudent = useUIStore((s) => (s as any).currentStudent);

  const studentName = searchParams.get("student") || currentStudent?.name || "Ghandur Fauzan";
  const grade = searchParams.get("grade") || currentStudent?.kelas || "Kelas 4 SD";
  const chapter = searchParams.get("chapter") || "pkn-sila3";
  const chapterTitle = searchParams.get("title") || "Makna Sila ke-3 Pancasila";

  return (
    <div className="w-screen h-screen bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
      <Suspense
        fallback={
          <div className="flex flex-col items-center gap-3 text-white font-black text-sm">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
            <p>Memuat Arena Game Petualangan 3D Desa Pancasila... 🎮</p>
          </div>
        }
      >
        <AdaptiveEduGameModal
          isOpen={true}
          onClose={() => {
            if (window.history.length > 1) {
              navigate(-1);
            } else {
              navigate("/");
            }
          }}
          chapter={chapter}
          chapterTitle={chapterTitle}
          studentName={studentName}
          studentGrade={grade}
          forcedGameMode="adventure"
        />
      </Suspense>
    </div>
  );
}
