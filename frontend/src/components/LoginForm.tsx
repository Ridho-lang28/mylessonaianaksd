// src/components/LoginForm.tsx
//
// Implementasi Autentikasi Multi-Role & Registrasi (FR-01, FR-02, FR-03).
// Mendukung pemisahan hak akses Pelajar & Pengajar, validasi email institusi,
// serta tombol Masuk Cepat untuk kemudahan demonstrasi pengujian praktikum.

import { SESSION_QUERY_KEY } from "@/hooks/useSession";
import { login, register } from "@/lib/api/sessionApi";
import { playClickSound } from "@/lib/soundEffects";
import { type Role, isInstitutionalEmail } from "@shared/schema";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function LoginForm({ redirectTo }: { redirectTo: string | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const initialRole = (searchParams.get("role") as Role) || "pelajar";
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";

  const [role, setRole] = useState<Role>(initialRole);
  const [isRegister, setIsRegister] = useState<boolean>(initialMode === "register");
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<Role | "manual" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Pastikan kolom formulir selalu kosong saat halaman dibuka atau saat beralih peran
  useEffect(() => {
    setEmail("");
    setPassword("");
    setName("");

    // Paksa bersihkan jika Google Chrome Password Manager mencoba auto-fill paksa ke input
    const timer = setTimeout(() => {
      const emailEl = document.getElementById("login-email") as HTMLInputElement | null;
      const passEl = document.getElementById("login-password") as HTMLInputElement | null;
      if (emailEl && (emailEl.value === "darmawan@gmail.com" || email === "")) {
        emailEl.value = "";
        setEmail("");
      }
      if (passEl && password === "") {
        passEl.value = "";
        setPassword("");
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [role, isRegister]);

  async function handleDemoAuthenticate(targetRole: Role) {
    setLoading(targetRole);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await login({ role: targetRole });
      try {
        localStorage.removeItem("user_profile");
      } catch {}
      queryClient.removeQueries({ queryKey: ["profile"] });
      if (res.user) {
        queryClient.setQueryData(["profile", targetRole], res.user);
      }
      queryClient.setQueryData(SESSION_QUERY_KEY, {
        authenticated: true,
        role: targetRole,
        user: res.user,
      });
      // Strict redirect based on role
      navigate(`/dashboard/${targetRole}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat otentikasi demo.");
      setLoading(null);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (isRegister && !name.trim()) {
      setError("Silakan masukkan nama lengkap Anda.");
      return;
    }
    if (!email.trim() || !password.trim()) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!isValidEmail) {
      setError("Format email tidak valid (contoh: user@example.com).");
      return;
    }

    // Pendaftaran umum dikunci hanya untuk Siswa SD
    const activeRole = isRegister ? "pelajar" : role;
    setLoading(activeRole);

    if (isRegister) {
      if (password.length < 6) {
        setError("Kata sandi minimal 6 karakter.");
        setLoading(null);
        return;
      }
      try {
        const regRes = await register({ name, email, password, role: "pelajar" });
        try {
          localStorage.removeItem("user_profile");
        } catch {}
        queryClient.removeQueries({ queryKey: ["profile"] });
        if (regRes.user) {
          queryClient.setQueryData(["profile", "pelajar"], regRes.user);
        }
        queryClient.setQueryData(SESSION_QUERY_KEY, {
          authenticated: true,
          role: "pelajar",
          user: regRes.user,
        });
        setSuccessMessage("Akun Siswa berhasil didaftarkan! Mengalihkan ke Ruang Siswa...");
        navigate("/dashboard/pelajar");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal mendaftarkan akun.");
        setLoading(null);
      }
    } else {
      try {
        const res = await login({ email, password, role: activeRole });
        const userRole = res.role || activeRole;
        try {
          localStorage.removeItem("user_profile");
        } catch {}
        queryClient.removeQueries({ queryKey: ["profile"] });
        if (res.user) {
          queryClient.setQueryData(["profile", userRole], res.user);
        }
        queryClient.setQueryData(SESSION_QUERY_KEY, {
          authenticated: true,
          role: userRole,
          user: res.user,
        });
        // Strict redirection: Pelajar ke /dashboard/pelajar, Guru ke /dashboard/pengajar
        navigate(`/dashboard/${userRole}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Email atau kata sandi tidak valid.");
        setLoading(null);
      }
    }
  }

  return (
    <div className="space-y-4 text-slate-800">
      {/* ROLE SWITCHER TABS ATAU INFO REGISTRASI */}
      {!isRegister ? (
        <div className="grid grid-cols-2 gap-2.5 p-1.5 bg-cream-200 rounded-2xl border-2 border-cream-300">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setRole("pelajar");
              setError(null);
            }}
            className={`py-2.5 px-3 text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              role === "pelajar"
                ? "clay-btn clay-btn-honey"
                : "text-slate-700 font-extrabold hover:bg-cream-50/70"
            }`}
          >
            <span>Siswa SD</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setRole("pengajar");
              setError(null);
            }}
            className={`py-2.5 px-3 text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              role === "pengajar"
                ? "clay-btn clay-btn-sky"
                : "text-slate-700 font-extrabold hover:bg-cream-50/70"
            }`}
          >
            <span>Guru SD</span>
          </button>
        </div>
      ) : (
        <div className="p-3.5 clay-card-sky text-xs text-sky-950">
          <p className="font-display font-semibold text-sm">Daftar Akun Siswa Baru</p>
          <p className="text-[11px] text-sky-800 font-semibold mt-0.5 leading-snug">
            Akun Guru ditambahkan melalui menu <b>Undang Guru</b> di Meja Guru.
          </p>
        </div>
      )}

      {error && (
        <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2">
          <svg
            className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {successMessage && (
        <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2">
          <svg
            className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <p className="leading-relaxed">{successMessage}</p>
        </div>
      )}

      {/* FORM INPUT MANUAL (FR-01 & FR-02) */}
      <form onSubmit={handleFormSubmit} autoComplete="off" className="space-y-3 pt-1">
        {isRegister && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              name="user_fullname"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                role === "pelajar" ? "Masukkan nama lengkap siswa..." : "Masukkan nama lengkap guru..."
              }
              autoComplete="off"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-2xs"
            />
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700">
              Alamat Email ({role === "pelajar" ? "Pelajar" : "Pengajar"})
            </label>
            {email.includes("@") && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 bg-emerald-100 text-emerald-800 border border-emerald-200">
                ✓ Email Umum
              </span>
            )}
          </div>
          <input
            type="text"
            inputMode="email"
            id="login-email"
            name="app_user_email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={
              role === "pelajar"
                ? "Masukkan email kamu (contoh: siswa@sekolah.id)"
                : "Masukkan email guru (contoh: guru@sekolah.id)"
            }
            autoComplete="off"
            readOnly
            onFocus={(e) => {
              e.currentTarget.readOnly = false;
            }}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-2xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Kata Sandi</label>
          <input
            type="password"
            id="login-password"
            name="app_user_password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi..."
            autoComplete="new-password"
            readOnly
            onFocus={(e) => {
              e.currentTarget.readOnly = false;
            }}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-2xs"
          />
        </div>

        <button
          type="submit"
          disabled={loading !== null}
          className="w-full clay-btn clay-btn-mint disabled:opacity-60 py-3 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading === "manual" ? (
            <span>Memproses...</span>
          ) : isRegister ? (
            <span>Daftar Akun Baru</span>
          ) : (
            <span>Mulai Belajar</span>
          )}
        </button>
      </form>

      {/* TOGGLE ANTARA LOGIN & REGISTRASI */}
      <div className="text-center text-xs text-slate-600 font-bold pt-1">
        <span>{isRegister ? "Sudah punya akun?" : "Belum punya akun?"}</span>{" "}
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setIsRegister(!isRegister);
            setError(null);
          }}
          className="font-extrabold text-sky-700 hover:underline cursor-pointer"
        >
          {isRegister ? "Masuk di Sini" : "Daftar Akun Baru"}
        </button>
      </div>

      {/* 1-CLICK DEMO LOGIN UNTUK PENGUJIAN */}
      <div className="border-t-2 border-dashed border-cream-300 pt-4 mt-4 space-y-2.5">
        <p className="text-xs font-bold text-slate-600 text-center">
          Masuk cepat untuk uji coba
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleDemoAuthenticate("pelajar")}
            disabled={loading !== null}
            className="w-full clay-btn clay-btn-honey disabled:opacity-60 py-2.5 px-3 text-xs flex items-center justify-center cursor-pointer"
          >
            <span>Coba Siswa</span>
          </button>
          <button
            type="button"
            onClick={() => handleDemoAuthenticate("pengajar")}
            disabled={loading !== null}
            className="w-full clay-btn clay-btn-cream disabled:opacity-60 py-2.5 px-3 text-xs flex items-center justify-center cursor-pointer"
          >
            <span>Coba Guru</span>
          </button>
        </div>

        {/* Akun Uji Coba */}
        <div className="bg-cream-50 p-3 rounded-2xl border-2 border-cream-300 text-[11px] space-y-2 text-left">
          <p className="font-bold text-slate-700">
            {role === "pengajar" ? "Contoh akun guru:" : "Contoh akun siswa:"}
          </p>
          {role === "pengajar" ? (
            <div className="space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setEmail("guru@gmail.com");
                  setPassword("guru123");
                  setRole("pengajar");
                }}
                className="w-full text-left p-2 rounded-xl bg-white border-2 border-cream-300 hover:border-sky-400 text-slate-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate font-semibold">guru@gmail.com</span>
                <span className="text-[11px] text-sky-700 font-extrabold shrink-0">Isi Otomatis</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setEmail("ghandur@gmail.com");
                  setPassword("secret123");
                  setRole("pelajar");
                }}
                className="w-full text-left p-2 rounded-xl bg-white border-2 border-cream-300 hover:border-amber-400 text-slate-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate font-semibold">ghandur@gmail.com</span>
                <span className="text-[11px] text-amber-800 font-extrabold shrink-0">Isi Otomatis</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
