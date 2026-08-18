import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function AdminLoginPage() {
  const { user, loading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const adminSession = trpc.auth.adminSession.useQuery(undefined, { enabled: user?.role === "admin", retry: false });

  useEffect(() => {
    if (adminSession.data?.role === "admin") setLocation("/");
  }, [adminSession.data?.role, setLocation]);

  async function loginAsAdmin() {
    if (user) await logout();
    startLogin("/admin/login");
  }

  if (loading || adminSession.isLoading) return <div className="min-h-screen paper-grid flex items-center justify-center bg-[#F5F1E8]"><div className="h-9 w-9 animate-spin rounded-full border-2 border-[#17372F] border-t-transparent" /></div>;

  if (user && user.role !== "admin") return <main className="min-h-screen paper-grid flex items-center justify-center p-5 grain"><section className="w-full max-w-xl border border-[#D9C9AE] bg-[#FCFAF5] p-8 text-center shadow-[0_24px_80px_rgba(23,55,47,.12)] sm:p-14"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C68B43] text-[#A46C2B]"><AlertCircle size={25} /></div><p className="eyebrow mt-8 text-[#A46C2B]">Akses Ditolak</p><h1 className="font-display mt-3 text-4xl leading-[.98] text-[#17372F]">Bukan akun Administrator</h1><p className="mx-auto mt-5 max-w-md text-sm leading-6 text-[#667068]">Akun yang sedang masuk berperan sebagai Guru. Gunakan akun yang telah ditetapkan sebagai Administrator untuk membuka ruang administrasi sekolah.</p><button onClick={loginAsAdmin} className="mt-8 inline-flex w-full items-center justify-center gap-2 bg-[#17372F] px-5 py-3.5 text-xs font-semibold uppercase tracking-[.14em] text-[#FAF6ED] transition-transform duration-150 active:scale-[.98] hover:bg-[#21483E]"><ShieldCheck size={16} /> Ganti akun Administrator</button><button onClick={() => setLocation("/")} className="mt-4 text-xs font-semibold uppercase tracking-[.12em] text-[#657068] hover:text-[#17372F]">Kembali ke ruang Guru</button></section></main>;

  return <main className="min-h-screen paper-grid flex items-center justify-center p-5 grain"><section className="w-full max-w-xl border border-[#C8BCA9] bg-[#FCFAF5] p-8 text-center shadow-[0_24px_80px_rgba(23,55,47,.12)] sm:p-14"><img src="/manus-storage/logo-sdit-darul-ulum_2a49f4d7.png" alt="Logo SDIT Tahfidzhul Qur'an Darul Ulum" className="mx-auto h-20 w-20 rounded-full border border-[#C68B43] bg-[#FBF6E9] object-contain p-1 shadow-[0_6px_18px_rgba(23,55,47,.12)]" /><p className="eyebrow mt-8 text-[#A46C2B]">Ruang Terbatas</p><h1 className="font-display mt-3 text-4xl leading-[.98] text-[#17372F] sm:text-5xl">Masuk Administrator</h1><p className="mx-auto mt-5 max-w-md text-sm leading-6 text-[#667068]">Masuk menggunakan akun yang telah ditetapkan sebagai Administrator SDIT Tahfidzhul Qur'an Darul Ulum. Akses akan diverifikasi kembali oleh server.</p><button onClick={loginAsAdmin} className="mt-8 inline-flex w-full items-center justify-center gap-2 bg-[#17372F] px-5 py-3.5 text-xs font-semibold uppercase tracking-[.14em] text-[#FAF6ED] transition-transform duration-150 active:scale-[.98] hover:bg-[#21483E]"><ShieldCheck size={16} /> Masuk sebagai Administrator <ArrowRight size={16} /></button><button onClick={() => setLocation("/")} className="mt-4 text-xs font-semibold uppercase tracking-[.12em] text-[#657068] hover:text-[#17372F]">Kembali ke halaman utama</button></section></main>;
}
