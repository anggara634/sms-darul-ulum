import { useAuth } from "@/_core/hooks/useAuth";
import { EmptyState, Field, inputClass, PageLead } from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { buildStudentReportExcelMatrix, type LedgerData } from "@shared/reportExport";
import { FileSpreadsheet, Printer, Send, Sparkles } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAcademicYear } from "@/contexts/AcademicYearContext";
import { buildReportWhatsAppUrl } from "@shared/reportSharing";

const score = (value: number | null) => value === null ? "—" : value.toFixed(1);

export default function StudentReportPage() {
  const { data: classes } = trpc.reference.classes.useQuery();
  const { data: years } = trpc.reference.years.useQuery();
  const { academicYearId: globalAcademicYearId, setAcademicYearId } = useAcademicYear();
  const [filters, setFilters] = useState({ classId: 0, academicYearId: 0, semester: "ganjil" as "ganjil" | "genap" });
  const [studentId, setStudentId] = useState(0);
  const enabled = Boolean(filters.classId && filters.academicYearId);
  const { data, isLoading, refetch } = trpc.ledger.get.useQuery(filters, { enabled });
  const ledger = data as LedgerData | undefined;
  const signatures = data?.signatures;
  useEffect(() => { if (globalAcademicYearId && filters.academicYearId !== globalAcademicYearId) setFilters(current => ({ ...current, academicYearId: globalAcademicYearId })); }, [filters.academicYearId, globalAcademicYearId]);
  useEffect(() => { if (ledger?.rows.length && !ledger.rows.some(row => row.studentId === studentId)) setStudentId(ledger.rows[0].studentId); }, [ledger, studentId]);
  const student = useMemo(() => ledger?.rows.find(row => row.studentId === studentId), [ledger, studentId]);
  const className = classes?.find(item => item.id === filters.classId)?.name ?? "—";
  const yearName = years?.find(item => item.id === filters.academicYearId)?.name ?? "—";
  async function exportExcel() {
    if (!student) return;
    const XLSX = await import("xlsx");
    const worksheet = XLSX.utils.aoa_to_sheet(buildStudentReportExcelMatrix(student, { className, academicYearName: yearName, semester: filters.semester }));
    worksheet["!cols"] = [{ wch: 25 }, { wch: 34 }, { wch: 16 }, { wch: 18 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Rapor");
    XLSX.writeFile(workbook, `Rapor-${student.nis}-${filters.semester}.xlsx`);
    toast.success("Berkas Excel Rapor berhasil dibuat.");
  }
  function generateReport() {
    if (!enabled) { toast.error("Pilih kelas dan tahun ajaran terlebih dahulu."); return; }
    void refetch();
    toast.success("Data rapor sedang disegarkan.");
  }
  function sendToGuardian() {
    if (!student) return;
    const url = buildReportWhatsAppUrl({ phone: student.guardianPhone || "", studentName: student.studentName, className, academicYearName: yearName, semester: filters.semester });
    if (!url) { toast.error("Nomor HP wali siswa belum tersedia atau tidak valid."); return; }
    window.open(url, "_blank", "noopener,noreferrer");
    toast.info("Cetak atau simpan rapor sebagai PDF, lalu lampirkan berkas PDF tersebut pada chat WhatsApp yang dibuka.");
  }
  return <div className="mx-auto max-w-[1120px] motion-enter">
    <div className="no-print"><PageLead label="Pelaporan Siswa" title="Rapor Siswa" description="Pilih kelas, periode, dan siswa untuk menyiapkan rapor akademis serta Tahfidz." /></div>
    <section className="no-print mb-7 grid gap-4 border border-[#D5CCBD] bg-[#FCFAF5] p-5 md:grid-cols-5"><Field label="Kelas"><select className={inputClass} value={filters.classId} onChange={event => { setFilters({ ...filters, classId: Number(event.target.value) }); setStudentId(0); }}><option value="0">Pilih kelas</option>{classes?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Tahun ajaran"><select className={inputClass} value={filters.academicYearId} onChange={event => { const academicYearId = Number(event.target.value); setFilters({ ...filters, academicYearId }); setAcademicYearId(academicYearId || null); }}><option value="0">Pilih tahun ajaran</option>{years?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Semester"><select className={inputClass} value={filters.semester} onChange={event => setFilters({ ...filters, semester: event.target.value as "ganjil" | "genap" })}><option value="ganjil">Ganjil</option><option value="genap">Genap</option></select></Field><Field label="Siswa"><select className={inputClass} value={studentId} disabled={!ledger?.rows.length} onChange={event => setStudentId(Number(event.target.value))}><option value="0">Pilih siswa</option>{ledger?.rows.map(row => <option key={row.studentId} value={row.studentId}>{row.studentName} · {row.nis}</option>)}</select></Field><div className="flex items-end"><button disabled={!enabled || isLoading} onClick={generateReport} className="inline-flex h-10 w-full items-center justify-center gap-2 bg-[#17372F] px-3 text-[10px] font-semibold uppercase tracking-[.11em] text-[#FAF6ED] hover:bg-[#21483E] disabled:cursor-not-allowed disabled:opacity-50"><Sparkles size={14}/>Generate Rapor</button></div></section>
    {!enabled ? <EmptyState title="Pilih periode Rapor" description="Pilih kelas dan tahun ajaran untuk memuat daftar siswa." /> : isLoading ? <div className="py-12 text-center text-sm text-[#6D776F]">Menyiapkan data rapor…</div> : !student ? <EmptyState title="Pilih siswa" description="Pilih siswa untuk menghasilkan rapor dan dokumen cetaknya." /> : <section className="rapor-print bg-[#FCFAF5] p-6 shadow-[0_12px_35px_rgba(23,55,47,.08)] sm:p-10">
      <div className="no-print mb-7 flex flex-wrap justify-end gap-2"><button onClick={exportExcel} className="inline-flex items-center gap-2 bg-[#17372F] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#FAF6ED] hover:bg-[#21483E]"><FileSpreadsheet size={15}/>Ekspor Excel</button><button onClick={() => window.print()} className="inline-flex items-center gap-2 border border-[#B9AC9A] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#17372F] hover:bg-[#EDE7DC]"><Printer size={15}/>Cetak / Simpan PDF</button><button onClick={sendToGuardian} className="inline-flex items-center gap-2 border border-[#B9AC9A] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#17372F] hover:bg-[#EDE7DC]"><Send size={15}/>Kirim ke Wali</button></div>
      <header className="rapor-header border-b-2 border-[#17372F] pb-5 text-center"><img src="/manus-storage/logo-sdit-darul-ulum_2a49f4d7.png" alt="Logo SDIT Tahfidzhul Qur'an Darul Ulum" className="mx-auto mb-3 h-20 w-20 object-contain print:h-16 print:w-16" /><p className="eyebrow text-[#9B7A37]">SDIT Tahfidzhul Qur'an Darul Ulum</p><h1 className="font-display mt-2 text-4xl text-[#17372F]">Laporan Hasil Belajar</h1><p className="mt-2 text-xs text-[#627067]">Semester {filters.semester === "ganjil" ? "Ganjil" : "Genap"} · Tahun Ajaran {yearName}</p></header>
      <div className="rapor-identity mt-6 grid gap-2 border-y border-[#D5CCBD] py-4 text-sm sm:grid-cols-2"><p><span className="inline-block w-28 text-[#6D776F]">Nama Siswa</span>: <strong>{student.studentName}</strong></p><p><span className="inline-block w-28 text-[#6D776F]">NIS</span>: <strong>{student.nis}</strong></p><p><span className="inline-block w-28 text-[#6D776F]">Kelas</span>: <strong>{className}</strong></p><p><span className="inline-block w-28 text-[#6D776F]">Semester</span>: <strong className="capitalize">{filters.semester}</strong></p></div>
      <div className="mt-7"><p className="section-label">A. Nilai Akademis</p><table className="rapor-table mt-3 w-full border-collapse text-sm"><thead><tr><th>No.</th><th>Mata Pelajaran</th><th>Nilai</th><th>Predikat</th></tr></thead><tbody>{student.subjects.map((subject, index) => <tr key={subject.id}><td>{index + 1}</td><td>{subject.name}</td><td>{score(subject.score)}</td><td>{subject.predicate ?? "—"}</td></tr>)}<tr className="font-semibold"><td colSpan={2}>Rata-rata Akademis</td><td>{score(student.academicAverage)}</td><td>{student.academicPredicate ?? "—"}</td></tr></tbody></table></div>
      <div className="mt-7"><p className="section-label">B. Evaluasi Tahfidz</p><table className="rapor-table mt-3 w-full border-collapse text-sm"><thead><tr><th>Surah</th><th>Jumlah Ayat</th><th>Kelancaran</th><th>Predikat</th></tr></thead><tbody><tr><td>{student.tahfidzSurahs.join(", ") || "Belum ada setoran"}</td><td>{student.tahfidzTotalAyat}</td><td>{score(student.tahfidzAverage)}</td><td>{student.tahfidzPredicate ?? "—"}</td></tr></tbody></table></div>
      <div className="mt-7 grid gap-5 border-t border-[#D5CCBD] pt-5 sm:grid-cols-2"><div><p className="section-label">Capaian Akhir</p><p className="font-display mt-2 text-3xl text-[#17372F]">{score(student.finalAverage)}</p><p className="mt-1 text-xs uppercase tracking-[.16em] text-[#9B7A37]">Predikat {student.finalPredicate ?? "—"}</p></div><p className="self-end text-sm leading-6 text-[#536159]">Ananda menunjukkan perkembangan yang perlu terus didampingi melalui pembiasaan belajar, adab, dan murajaah yang terarah.</p></div>
      <footer className="rapor-signature mt-14 grid grid-cols-3 gap-6 text-center text-sm"><div><p>Wali Kelas</p>{signatures?.homeroom?.signatureUrl ? <img src={signatures.homeroom.signatureUrl} alt="Tanda tangan Wali Kelas" className="mx-auto mt-3 h-16 w-32 object-contain"/> : <div className="mt-16"/>}<div className="border-t border-[#18241F] pt-2">{signatures?.homeroom?.name ? `(${signatures.homeroom.name})` : "( Wali Kelas )"}{signatures?.homeroom?.nip ? <p className="mt-1 text-[10px]">NIP. {signatures.homeroom.nip}</p> : null}</div></div><div><p>Kepala Sekolah</p>{signatures?.principal?.signatureUrl ? <img src={signatures.principal.signatureUrl} alt="Tanda tangan Kepala Sekolah" className="mx-auto mt-3 h-16 w-32 object-contain"/> : <div className="mt-16"/>}<div className="border-t border-[#18241F] pt-2">{signatures?.principal?.name ? `(${signatures.principal.name})` : "( Kepala Sekolah )"}{signatures?.principal?.nip ? <p className="mt-1 text-[10px]">NIP. {signatures.principal.nip}</p> : null}</div></div><div><p>Orang Tua / Wali</p><div className="mt-16 border-t border-[#18241F] pt-2">( ................................ )</div></div></footer>
    </section>}
  </div>;
}
