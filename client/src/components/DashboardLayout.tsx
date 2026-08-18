import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import {
  BookOpenCheck,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Settings2,
  TableProperties,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { canAccessSidebar, type SidebarSection } from "@shared/navigationAccess";
import { trpc } from "@/lib/trpc";
import { useAcademicYear } from "@/contexts/AcademicYearContext";

type NavItem = { label: string; path: string; icon: typeof LayoutDashboard; section: SidebarSection };

const navigation: NavItem[] = [
  { label: "Beranda", path: "/", icon: LayoutDashboard, section: "dashboard" },
  { label: "Data Siswa", path: "/siswa", icon: GraduationCap, section: "students" },
  { label: "Kelas", path: "/kelas", icon: TableProperties, section: "classes" },
  { label: "Guru", path: "/guru", icon: UsersRound, section: "teachers" },
  { label: "RPM", path: "/rpp", icon: FileText, section: "lessonPlans" },
  { label: "Nilai Akademis", path: "/nilai-akademis", icon: ChartNoAxesColumnIncreasing, section: "academicGrades" },
  { label: "Leger", path: "/leger", icon: TableProperties, section: "ledger" },
  { label: "Rapor Siswa", path: "/rapor", icon: FileText, section: "reports" },
  { label: "Nilai Tahfidz", path: "/nilai-tahfidz", icon: BookOpenCheck, section: "tahfidz" },
  { label: "Pengaturan Rapor", path: "/pengaturan-rapor", icon: Settings2, section: "reportSettings" },
  { label: "Profil Saya", path: "/profil", icon: UserRound, section: "profile" },
];

const pageTitles: Record<string, string> = Object.fromEntries(navigation.map(item => [item.path, item.label]));

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: years } = trpc.reference.years.useQuery();
  const { academicYearId, setAcademicYearId } = useAcademicYear();
  const visibleNav = useMemo(() => navigation.filter(item => canAccessSidebar(user?.role, item.section)), [user?.role]);
  useEffect(() => { if (!academicYearId && years?.[0]) setAcademicYearId(years[0].id); }, [academicYearId, setAcademicYearId, years]);

  if (loading) {
    return <div className="min-h-screen bg-[#F5F1E8] paper-grid flex items-center justify-center"><div className="h-9 w-9 rounded-full border-2 border-[#17372F] border-t-transparent animate-spin" /></div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen paper-grid flex items-center justify-center p-5 grain">
        <section className="max-w-xl w-full bg-[#FCFAF5] border border-[#C8BCA9] p-8 sm:p-14 text-center shadow-[0_24px_80px_rgba(23,55,47,.12)]">
          <img src="/manus-storage/logo-sdit-darul-ulum_2a49f4d7.png" alt="Logo SDIT Tahfidzhul Qur'an Darul Ulum" className="mx-auto h-16 w-16 rounded-full border border-[#C68B43] bg-[#FBF6E9] object-contain p-1 shadow-[0_6px_18px_rgba(23,55,47,.12)]" />
          <p className="eyebrow mt-8 text-[#A46C2B]">Sistem Informasi Akademik</p>
          <h1 className="font-display text-4xl sm:text-5xl leading-[.98] mt-3 text-[#17372F]">Darul Ulum</h1>
          <p className="mt-5 text-sm leading-6 text-[#667068]">Masuk untuk mengelola pembelajaran, pencapaian akademis, dan perjalanan Tahfidz peserta didik.</p>
          <button onClick={() => startLogin()} className="mt-8 w-full bg-[#17372F] px-5 py-3.5 text-xs font-semibold uppercase tracking-[.14em] text-[#FAF6ED] transition-transform duration-150 active:scale-[.98] hover:bg-[#21483E]">Masuk ke sistem</button>
          <button onClick={() => setLocation("/admin/login")} className="mt-4 text-xs font-semibold uppercase tracking-[.12em] text-[#657068] hover:text-[#17372F]">Masuk khusus Administrator</button>
        </section>
      </div>
    );
  }

  const displayName = user.name || "Pengguna Darul Ulum";
  const activeTitle = pageTitles[location] ?? "Sistem Akademik";
  const navContent = (
    <>
      <div className="border-b border-[#5D766C] px-6 py-7">
        <div className="flex items-center gap-3">
          <img src="/manus-storage/logo-sdit-darul-ulum_2a49f4d7.png" alt="Logo SDIT Tahfidzhul Qur'an Darul Ulum" className="h-11 w-11 rounded-full border border-[#B8C5AE] bg-[#FBF6E9] object-contain p-0.5" />
          <div><p className="font-display text-xl leading-none text-[#FBF6E9]">Darul Ulum</p><p className="eyebrow mt-1.5 text-[8px] text-[#B8C5AE]">Sistem Akademik</p></div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-6">
        <p className="eyebrow px-3 text-[8px] text-[#9EB4A8]">Ruang kerja</p>
        <div className="mt-3 space-y-1">
          {visibleNav.map(item => {
            const active = location === item.path;
            const Icon = item.icon;
            return <button key={item.path} onClick={() => { setLocation(item.path); setMobileOpen(false); }} className={`group flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors ${active ? "bg-[#E8D6A6] text-[#17372F]" : "text-[#E7EDE6] hover:bg-[#274B41]"}`}>
              <span className="flex items-center gap-3"><Icon size={17} strokeWidth={active ? 2 : 1.7} /><span className="text-sm">{item.label}</span></span><ChevronRight size={14} className={active ? "opacity-100" : "opacity-0 group-hover:opacity-100"} />
            </button>;
          })}
        </div>
      </nav>
      <div className="mx-3 border-t border-[#5D766C] pt-4">
        <label htmlFor="global-academic-year" className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[.13em] text-[#B8C5AE]"><CalendarDays size={13} /> Tahun ajaran aktif</label>
        <select id="global-academic-year" value={academicYearId ?? ""} onChange={event => setAcademicYearId(event.target.value ? Number(event.target.value) : null)} className="mt-2 w-full border border-[#5D766C] bg-[#21483E] px-2.5 py-2 text-xs text-[#FAF6ED] outline-none focus:border-[#E8D6A6]">
          <option value="">Pilih tahun ajaran</option>
          {years?.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}
        </select>
        <p className="mt-2 text-[10px] leading-4 text-[#B8C5AE]">Menjadi pilihan awal pada formulir dan laporan.</p>
      </div>
      <div className="m-3 border border-[#5D766C] p-3">
        <div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8D6A6] text-xs font-bold text-[#17372F]">{displayName.charAt(0).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{displayName}</p><p className="eyebrow mt-1 text-[8px] text-[#B8C5AE]">{user.role === "admin" ? "Administrator" : "Guru"}</p></div></div>
        <button onClick={logout} className="mt-3 flex w-full items-center gap-2 border-t border-[#5D766C] pt-3 text-[10px] font-medium uppercase tracking-[.13em] text-[#B8C5AE] hover:text-white"><LogOut size={13} /> Keluar</button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#18241F] grain">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[255px] flex-col bg-[#17372F] md:flex">{navContent}</aside>
      <div className={`fixed inset-0 z-50 bg-[#17372F] transition-transform duration-300 md:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}><div className="absolute right-4 top-5"><button aria-label="Tutup navigasi" onClick={() => setMobileOpen(false)} className="p-2 text-[#E8D6A6]"><X size={22}/></button></div>{navContent}</div>
      <div className="md:pl-[255px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#D5CCBD] bg-[#F5F1E8]/95 px-4 backdrop-blur md:px-9">
          <div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} className="p-2 text-[#17372F] md:hidden"><Menu size={20}/></button><div><p className="eyebrow text-[8px] text-[#8A8072]">SDIT Tahfidzhul Qur'an</p><h2 className="font-display text-xl leading-none text-[#17372F]">{activeTitle}</h2></div></div>
          <div className="hidden items-center gap-2 text-[#597066] sm:flex"><ShieldCheck size={16}/><span className="eyebrow text-[8px]">{user.role === "admin" ? "Akses Admin" : "Ruang Guru"}</span></div>
        </header>
        <main className="min-h-[calc(100vh-64px)] px-4 py-7 md:px-9 md:py-10">{children}</main>
      </div>
    </div>
  );
}
