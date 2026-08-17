import { trpc } from "@/lib/trpc";
import { BookOpenCheck, Building2, GraduationCap, Sparkles, UsersRound } from "lucide-react";

const cards = [
  { key: "totalStudents", label: "Peserta Didik", icon: GraduationCap, accent: "bg-[#17372F] text-[#FAF6ED]" },
  { key: "totalClasses", label: "Ruang Kelas", icon: Building2, accent: "bg-[#E8D6A6] text-[#17372F]" },
  { key: "totalTeachers", label: "Pendidik", icon: UsersRound, accent: "bg-[#E4E8DC] text-[#17372F]" },
] as const;

export default function DashboardPage() {
  const { data, isLoading } = trpc.dashboard.overview.useQuery();
  return <div className="mx-auto max-w-[1320px] motion-enter">
    <section className="relative overflow-hidden border border-[#C9BEAF] bg-[#FCFAF5] px-6 py-10 md:px-11 md:py-14">
      <div className="absolute right-0 top-0 h-36 w-36 border-b border-l border-[#D9D0C2]" />
      <div className="max-w-3xl"><p className="eyebrow text-[#A46C2B]">Semester Ganjil · 2026/2027</p><h1 className="font-display mt-4 text-5xl leading-[.93] text-[#17372F] sm:text-6xl lg:text-7xl">Merawat ilmu,<br/><em className="font-medium">menumbuhkan adab.</em></h1><p className="mt-6 max-w-xl text-sm leading-7 text-[#617068]">Ruang kendali akademik untuk mendampingi pendidikan Qur'ani, satu capaian pembelajaran pada satu waktu.</p></div>
      <div className="absolute bottom-5 right-6 hidden items-center gap-2 text-[#A46C2B] md:flex"><Sparkles size={16}/><span className="eyebrow text-[8px]">Darul Ulum · 2026</span></div>
    </section>
    <section className="mt-7 grid gap-4 sm:grid-cols-3">{cards.map((card, index) => { const Icon = card.icon; const value = data?.[card.key] ?? 0; return <article key={card.key} className={`${card.accent} min-h-[160px] p-5 shadow-[0_8px_20px_rgba(43,46,35,.04)]`}><div className="flex items-start justify-between"><p className="eyebrow text-[9px] opacity-75">0{index + 1} · {card.label}</p><Icon size={20} strokeWidth={1.6}/></div><p className="font-display mt-7 text-5xl">{isLoading ? "—" : value}</p><p className="mt-2 text-xs opacity-70">Terdaftar dalam sistem</p></article>; })}</section>
    <section className="mt-10 grid gap-7 lg:grid-cols-[1.15fr_.85fr]">
      <div className="soft-card p-6 md:p-8"><div className="flex items-end justify-between border-b border-[#D5CCBD] pb-4"><div><p className="section-label">Catatan terkini</p><h2 className="font-display mt-2 text-3xl text-[#17372F]">Aktivitas akademik</h2></div><span className="eyebrow text-[8px] text-[#8A8072]">Pembaruan terakhir</span></div>{isLoading ? <div className="py-10 text-sm text-[#768078]">Memuat aktivitas…</div> : data?.activities.length ? <div className="divide-y divide-[#E0D8CB]">{data.activities.map(activity => <div className="flex gap-4 py-4" key={activity.id}><div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#C68B43]"/><div><p className="text-sm font-medium text-[#253D35]">{activity.description}</p><p className="mt-1 eyebrow text-[8px] text-[#8A8072]">{activity.module} · {new Date(activity.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</p></div></div>)}</div> : <div className="py-10 text-sm leading-6 text-[#6D776F]">Aktivitas baru akan tercatat otomatis saat data sekolah diperbarui.</div>}</div>
      <aside className="border border-[#C9BEAF] bg-[#17372F] p-6 text-[#FAF6ED] md:p-8"><BookOpenCheck size={25} className="text-[#E8D6A6]"/><p className="eyebrow mt-8 text-[#B8C5AE]">Fokus Tahfidz</p><h2 className="font-display mt-3 text-4xl leading-[.95]">Hafalan adalah perjalanan.</h2><p className="mt-5 text-sm leading-6 text-[#CDD9D1]">Dokumentasikan Surah, rentang Ayat, Juz, dan Kelancaran secara terstruktur dalam modul Nilai Tahfidz.</p><div className="mt-8 border-t border-[#5D766C] pt-4 text-[10px] uppercase tracking-[.15em] text-[#B8C5AE]">Ketelitian · Konsistensi · Amanah</div></aside>
    </section>
  </div>;
}
