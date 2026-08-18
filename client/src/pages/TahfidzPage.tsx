import { useAuth } from "@/_core/hooks/useAuth";
import { AddButton, EmptyState, Field, FormModal, inputClass, LoadingRows, PageLead, RowActions, TableFrame, TableHead } from "@/components/SchoolPrimitives";
import { studentsForClass } from "../lib/classSelection";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useMemo, useState, type FormEvent } from "react";
import { ModuleActions, ModuleDocumentPanel } from "@/components/ModuleOperations";
import { useAcademicYear } from "@/contexts/AcademicYearContext";
import { prioritizeAcademicYear } from "@shared/academicYearSelection";

type Predicate = "mumtaz" | "jayyid_jiddan" | "jayyid" | "perlu_bimbingan";
type TahfidzRow = { id:number; studentId:number; studentName:string; nis:string; classId:number; className:string; teacherId:number; teacherName:string; academicYearId:number; semester:"ganjil"|"genap"; surah:string; ayatRange:string; ayatCount:number; juz:number; kelancaran:string; fluencyPredicate:Predicate; notes:string|null; evaluatedAt:Date };
const day = (value?: Date) => value ? new Date(value).toISOString().slice(0, 10) : "";
const predicateLabel: Record<Predicate, string> = { mumtaz: "Mumtaz", jayyid_jiddan: "Jayyid Jiddan", jayyid: "Jayyid", perlu_bimbingan: "Perlu Bimbingan" };

export default function TahfidzPage() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.tahfidz.list.useQuery();
  const { data: students } = trpc.students.list.useQuery();
  const { data: classes } = trpc.reference.classes.useQuery();
  const { data: teachers } = trpc.reference.teachers.useQuery();
  const { academicYearId: globalAcademicYearId } = useAcademicYear();
  const { data: rawYears } = trpc.reference.years.useQuery();
  const years = useMemo(() => prioritizeAcademicYear(rawYears, globalAcademicYearId), [globalAcademicYearId, rawYears]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TahfidzRow | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<number | "">("");
  const classStudents = useMemo(() => studentsForClass(students, selectedClassId), [students, selectedClassId]);
  const create = trpc.tahfidz.create.useMutation({ onSuccess: () => { utils.tahfidz.list.invalidate(); toast.success("Evaluasi Tahfidz dicatat."); setOpen(false); }, onError: error => toast.error(error.message) });
  const update = trpc.tahfidz.update.useMutation({ onSuccess: () => { utils.tahfidz.list.invalidate(); toast.success("Evaluasi Tahfidz diperbarui."); setOpen(false); }, onError: error => toast.error(error.message) });
  const remove = trpc.tahfidz.delete.useMutation({ onSuccess: () => { utils.tahfidz.list.invalidate(); toast.success("Evaluasi Tahfidz dihapus."); }, onError: error => toast.error(error.message) });

  function openCreate() { setEditing(null); setSelectedClassId(""); setOpen(true); }
  function openEdit(item: TahfidzRow) { setEditing(item); setSelectedClassId(item.classId); setOpen(true); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const base = {
      studentId: Number(values.get("studentId")), classId: Number(values.get("classId")), academicYearId: Number(values.get("academicYearId")), semester: String(values.get("semester")) as "ganjil" | "genap",
      surah: String(values.get("surah")).trim(), ayatRange: String(values.get("ayatRange")).trim(), ayatCount: Number(values.get("ayatCount")), juz: Number(values.get("juz")), kelancaran: Number(values.get("kelancaran")),
      fluencyPredicate: String(values.get("fluencyPredicate")) as Predicate, notes: String(values.get("notes") || "").trim() || null, evaluatedAt: String(values.get("evaluatedAt")),
    };
    if (editing) update.mutate({ id: editing.id, data: base });
    else create.mutate(admin ? { ...base, teacherId: Number(values.get("teacherId")) } : base);
  }

  return <div className="mx-auto max-w-[1320px] motion-enter">
    <PageLead label="Pembinaan Al-Qur'an" title="Nilai Tahfidz" description="Pantau hafalan melalui Surah, rentang dan jumlah Ayat, Juz, skor Kelancaran, serta predikat pembinaan." action={<div className="flex flex-wrap justify-end gap-2"><ModuleActions title="Nilai Tahfidz" fileName="nilai-tahfidz" rows={(data as TahfidzRow[] | undefined) || []} columns={[{label:"Siswa",value:item=>item.studentName},{label:"NIS",value:item=>item.nis},{label:"Kelas",value:item=>item.className},{label:"Surah",value:item=>item.surah},{label:"Ayat",value:item=>item.ayatRange},{label:"Juz",value:item=>item.juz},{label:"Kelancaran",value:item=>item.kelancaran},{label:"Predikat",value:item=>predicateLabel[item.fluencyPredicate]}]}/><AddButton onClick={openCreate}>Catat Hafalan</AddButton></div>} />
    {isLoading ? <LoadingRows /> : !data?.length ? <EmptyState title="Belum ada evaluasi" description="Catat perkembangan hafalan pertama untuk mulai pembinaan Tahfidz." /> : <TableFrame><TableHead><tr><th className="px-5 py-4">Siswa</th><th className="px-5 py-4">Surah / Ayat</th><th className="px-5 py-4">Juz</th><th className="px-5 py-4">Kelancaran</th><th className="px-5 py-4">Penilai</th><th className="px-5 py-4 text-right">Aksi</th></tr></TableHead><tbody>{(data as TahfidzRow[]).map(item => <tr key={item.id} className="border-b border-[#E4DCD0] hover:bg-[#F8F4EC]"><td className="px-5 py-4"><p className="font-medium text-[#203A31]">{item.studentName}</p><p className="mt-1 font-mono text-[10px] text-[#7D827B]">{item.nis} · {item.className}</p></td><td className="px-5 py-4"><p className="font-display text-lg text-[#17372F]">{item.surah}</p><p className="mt-1 text-xs text-[#7D827B]">Ayat {item.ayatRange} · {item.ayatCount} ayat</p></td><td className="px-5 py-4 text-sm">{item.juz}</td><td className="px-5 py-4"><span className="font-display text-2xl text-[#C07D2D]">{item.kelancaran}</span><span className="ml-1 text-xs text-[#7D827B]">/ 100</span><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.08em] text-[#62766A]">{predicateLabel[item.fluencyPredicate]}</p></td><td className="px-5 py-4 text-sm">{item.teacherName}</td><td className="px-5 py-4"><RowActions onEdit={() => openEdit(item)} onDelete={() => window.confirm(`Hapus evaluasi ${item.surah}?`) && remove.mutate({ id: item.id })} /></td></tr>)}</tbody></TableFrame>}
    {admin && <ModuleDocumentPanel module="tahfidz" label="Nilai Tahfidz" />}
    {open && <FormModal title={editing ? "Ubah Evaluasi Tahfidz" : "Catat Nilai Tahfidz"} onClose={() => setOpen(false)} onSubmit={submit} busy={create.isPending || update.isPending}><p className="mb-5 border-l-2 border-[#C68B43] bg-[#F7F0E3] px-3 py-2 text-xs leading-5 text-[#5C655E]">Pilih kelas terlebih dahulu agar daftar siswa yang tersedia selalu sesuai dengan kelas yang akan dinilai.</p><div className="grid gap-5 sm:grid-cols-2"><Field label="Kelas *"><select required name="classId" value={selectedClassId} onChange={event => setSelectedClassId(Number(event.target.value))} className={inputClass}><option value="" disabled>Pilih kelas</option>{classes?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Siswa *"><select key={`student-${selectedClassId}`} required disabled={selectedClassId === ""} name="studentId" defaultValue={editing?.studentId || ""} className={inputClass}><option value="" disabled>{selectedClassId === "" ? "Pilih kelas terlebih dahulu" : "Pilih siswa"}</option>{classStudents.map(student => <option key={student.id} value={student.id}>{student.fullName} · {student.className || "tanpa kelas"}</option>)}</select></Field>{admin && <Field label="Guru penilai *"><select required name="teacherId" defaultValue={editing?.teacherId || ""} className={inputClass}><option value="" disabled>Pilih guru penilai</option>{teachers?.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}</select></Field>}<Field label="Tahun ajaran *"><select required name="academicYearId" defaultValue={editing?.academicYearId || years?.[0]?.id || ""} className={inputClass}><option value="" disabled>Pilih tahun ajaran</option>{years?.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}</select></Field><Field label="Semester *"><select required name="semester" defaultValue={editing?.semester || "ganjil"} className={inputClass}><option value="ganjil">Ganjil</option><option value="genap">Genap</option></select></Field><Field label="Nama Surah *"><input required minLength={2} name="surah" defaultValue={editing?.surah} placeholder="Contoh: Al-Baqarah" className={inputClass} /></Field><Field label="Rentang Ayat *"><input required name="ayatRange" defaultValue={editing?.ayatRange} placeholder="Contoh: 1–5" className={inputClass} /></Field><Field label="Jumlah Ayat *"><input required type="number" name="ayatCount" min="1" max="286" defaultValue={editing?.ayatCount} placeholder="Contoh: 5" className={inputClass} /></Field><Field label="Juz *"><input required type="number" name="juz" min="1" max="30" defaultValue={editing?.juz || 1} className={inputClass} /></Field><Field label="Skor Kelancaran 0–100 *"><input required type="number" name="kelancaran" min="0" max="100" step="0.01" defaultValue={editing?.kelancaran} className={inputClass} /></Field><Field label="Predikat Kelancaran *"><select required name="fluencyPredicate" defaultValue={editing?.fluencyPredicate || ""} className={inputClass}><option value="" disabled>Pilih predikat</option><option value="mumtaz">Mumtaz</option><option value="jayyid_jiddan">Jayyid Jiddan</option><option value="jayyid">Jayyid</option><option value="perlu_bimbingan">Perlu Bimbingan</option></select></Field><Field label="Tanggal evaluasi *"><input required type="date" name="evaluatedAt" defaultValue={day(editing?.evaluatedAt) || new Date().toISOString().slice(0, 10)} className={inputClass} /></Field><div className="sm:col-span-2"><Field label="Catatan pembimbing"><textarea name="notes" defaultValue={editing?.notes || ""} rows={3} placeholder="Catatan tajwid, murojaah, atau tindak lanjut (opsional)" className={inputClass} /></Field></div></div></FormModal>}
  </div>;
}
