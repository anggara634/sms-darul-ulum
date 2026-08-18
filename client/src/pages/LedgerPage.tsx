import { useAuth } from "@/_core/hooks/useAuth";
import { EmptyState, Field, inputClass, PageLead, TableFrame, TableHead } from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { buildLedgerExcelMatrix, type LedgerData, type LedgerRow } from "@shared/reportExport";
import { Download, FileSpreadsheet } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import { useAcademicYear } from "@/contexts/AcademicYearContext";

type Score = number | null;
const score = (value: Score) => value === null ? "—" : value.toFixed(1);

export default function LedgerPage(){
  const { data: classes } = trpc.reference.classes.useQuery();
  const { data: years } = trpc.reference.years.useQuery();
  const { academicYearId: globalAcademicYearId, setAcademicYearId } = useAcademicYear();
  const [filters, setFilters] = useState({ classId: 0, academicYearId: 0, semester: "ganjil" as "ganjil" | "genap" });
  React.useEffect(() => { if (globalAcademicYearId && filters.academicYearId !== globalAcademicYearId) setFilters(current => ({ ...current, academicYearId: globalAcademicYearId })); }, [filters.academicYearId, globalAcademicYearId]);
  const enabled = Boolean(filters.classId && filters.academicYearId);
  const { data, isLoading } = trpc.ledger.get.useQuery(filters, { enabled });
  const exportQuery = trpc.ledger.exportCsv.useQuery(filters, { enabled: false });
  const ledger = data as LedgerData | undefined;
  async function download(){ const result = await exportQuery.refetch(); if(!result.data){ toast.error("Belum ada data Leger untuk diekspor."); return; } const blob = new Blob([result.data.csv], { type:"text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = result.data.fileName; anchor.click(); URL.revokeObjectURL(url); toast.success("Leger gabungan diekspor."); }
  async function downloadExcel(){
    if (!ledger) return;
    const XLSX = await import("xlsx");
    const selectedClass = classes?.find(item => item.id === filters.classId)?.name ?? `Kelas ${filters.classId}`;
    const selectedYear = years?.find(item => item.id === filters.academicYearId)?.name ?? String(filters.academicYearId);
    const worksheet = XLSX.utils.aoa_to_sheet(buildLedgerExcelMatrix(ledger, { className: selectedClass, academicYearName: selectedYear, semester: filters.semester }));
    worksheet["!cols"] = [{ wch: 14 }, { wch: 28 }, ...ledger.subjectColumns.flatMap(() => [{ wch: 14 }, { wch: 14 }]), { wch: 18 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 36 }, { wch: 15 }, { wch: 16 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Leger");
    XLSX.writeFile(workbook, `Leger-${selectedClass.replace(/\s+/g, "-")}-${filters.semester}.xlsx`);
    toast.success("Berkas Excel Leger berhasil dibuat.");
  }
  return <div className="mx-auto max-w-[1320px] motion-enter">
    <PageLead label="Pelaporan Akademik" title="Leger" description="Rekap seluruh nilai mata pelajaran dan Tahfidz per peserta didik dalam satu kelas." action={enabled ? <div className="flex flex-wrap gap-2"><button onClick={downloadExcel} className="inline-flex items-center gap-2 bg-[#17372F] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#FAF6ED] hover:bg-[#21483E]"><FileSpreadsheet size={15}/>Ekspor Excel</button><button onClick={download} className="inline-flex items-center gap-2 border border-[#B9AC9A] bg-[#FCFAF5] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#17372F] hover:bg-[#EDE7DC]"><Download size={15}/>CSV</button></div> : undefined}/>
    <section className="mb-7 grid gap-4 border border-[#D5CCBD] bg-[#FCFAF5] p-5 md:grid-cols-3"><Field label="Kelas"><select className={inputClass} value={filters.classId} onChange={event=>setFilters({...filters,classId:Number(event.target.value)})}><option value="0">Pilih kelas</option>{classes?.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Tahun ajaran"><select className={inputClass} value={filters.academicYearId} onChange={event=>{ const academicYearId = Number(event.target.value); setFilters({...filters, academicYearId}); setAcademicYearId(academicYearId || null); }}><option value="0">Pilih tahun ajaran</option>{years?.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Semester"><select className={inputClass} value={filters.semester} onChange={event=>setFilters({...filters,semester:event.target.value as "ganjil"|"genap"})}><option value="ganjil">Ganjil</option><option value="genap">Genap</option></select></Field></section>
    {!enabled ? <EmptyState title="Pilih periode Leger" description="Pilih kelas dan tahun ajaran untuk membentuk rekap nilai."/> : isLoading ? <div className="py-12 text-center text-sm text-[#6D776F]">Menyiapkan rekap gabungan…</div> : !ledger?.rows.length ? <EmptyState title="Belum ada siswa" description="Belum terdapat peserta didik pada kelas yang dipilih."/> : <TableFrame><TableHead><tr><th className="sticky left-0 bg-[#EDE7DC] px-5 py-4">NIS / Nama</th>{ledger.subjectColumns.map(subject=><th key={subject.id} className="px-5 py-4 text-center">{subject.name}</th>)}<th className="px-5 py-4 text-center">Tahfidz</th><th className="px-5 py-4 text-center">Nilai Akhir</th></tr></TableHead><tbody>{ledger.rows.map(row=><tr key={row.studentId} className="border-b border-[#E4DCD0] hover:bg-[#F8F4EC]"><td className="sticky left-0 bg-[#FCFAF5] px-5 py-4"><p className="font-medium text-[#203A31]">{row.studentName}</p><p className="mt-1 font-mono text-[10px] text-[#7D827B]">{row.nis}</p></td>{ledger.subjectColumns.map(subject=>{const value=row.subjects.find(item=>item.id===subject.id);return <td key={subject.id} className="px-5 py-4 text-center"><span className="font-display text-xl text-[#17372F]">{score(value?.score ?? null)}</span><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#9B7A37]">{value?.predicate ?? "—"}</p></td>})}<td className="px-5 py-4 text-center"><span className="font-display text-xl text-[#17372F]">{score(row.tahfidzAverage)}</span><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#9B7A37]">{row.tahfidzPredicate ?? "—"} · {row.tahfidzTotalAyat} ayat</p><p className="mt-1 max-w-36 truncate text-[10px] text-[#6D776F]">{row.tahfidzSurahs.join(", ") || "Belum ada setoran"}</p></td><td className="px-5 py-4 text-center"><span className="font-display text-xl text-[#17372F]">{score(row.finalAverage)}</span><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#9B7A37]">Predikat {row.finalPredicate ?? "—"}</p></td></tr>)}</tbody></TableFrame>}
  </div>;
}
