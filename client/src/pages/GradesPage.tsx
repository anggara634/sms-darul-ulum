import { useAuth } from "@/_core/hooks/useAuth";
import { AddButton, EmptyState, Field, FormModal, inputClass, LoadingRows, PageLead, RowActions, TableFrame, TableHead } from "@/components/SchoolPrimitives";
import { studentsForClass } from "../lib/classSelection";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useMemo, useState, type FormEvent } from "react";
import { ModuleActions, ModuleDocumentPanel } from "@/components/ModuleOperations";
import { useAcademicYear } from "@/contexts/AcademicYearContext";
import { prioritizeAcademicYear } from "@shared/academicYearSelection";

type GradeRow = { id:number; studentId:number; studentName:string; nis:string; classId:number; className:string; teacherId:number; teacherName:string; subjectId:number; subjectName:string; academicYearId:number; semester:"ganjil"|"genap"; assessmentType:"tugas"|"ulangan"|"uts"|"uas"|"proyek"|"praktik"|"lainnya"; componentName:string; score:string; assessmentDate:Date; notes:string|null };
const day = (value?: Date) => value ? new Date(value).toISOString().slice(0, 10) : "";

export default function GradesPage() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.academicGrades.list.useQuery();
  const { data: students } = trpc.students.list.useQuery();
  const { data: classes } = trpc.reference.classes.useQuery();
  const { data: subjects } = trpc.reference.subjects.useQuery();
  const { academicYearId: globalAcademicYearId } = useAcademicYear();
  const { data: rawYears } = trpc.reference.years.useQuery();
  const years = useMemo(() => prioritizeAcademicYear(rawYears, globalAcademicYearId), [globalAcademicYearId, rawYears]);
  const { data: teachers } = trpc.reference.teachers.useQuery();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<GradeRow | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<number | "">("");
  const classStudents = useMemo(() => studentsForClass(students, selectedClassId), [students, selectedClassId]);
  const create = trpc.academicGrades.create.useMutation({ onSuccess: () => { utils.academicGrades.list.invalidate(); toast.success("Nilai berhasil dicatat."); setOpen(false); }, onError: error => toast.error(error.message) });
  const update = trpc.academicGrades.update.useMutation({ onSuccess: () => { utils.academicGrades.list.invalidate(); toast.success("Nilai diperbarui."); setOpen(false); }, onError: error => toast.error(error.message) });
  const remove = trpc.academicGrades.delete.useMutation({ onSuccess: () => { utils.academicGrades.list.invalidate(); toast.success("Nilai dihapus."); }, onError: error => toast.error(error.message) });

  function openCreate() { setEditing(null); setSelectedClassId(""); setOpen(true); }
  function openEdit(item: GradeRow) { setEditing(item); setSelectedClassId(item.classId); setOpen(true); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const base = {
      studentId: Number(values.get("studentId")), classId: Number(values.get("classId")), subjectId: Number(values.get("subjectId")), academicYearId: Number(values.get("academicYearId")),
      semester: String(values.get("semester")) as "ganjil" | "genap", assessmentType: String(values.get("assessmentType")) as GradeRow["assessmentType"],
      componentName: String(values.get("componentName")).trim(), score: Number(values.get("score")), assessmentDate: String(values.get("assessmentDate")), notes: String(values.get("notes") || "").trim() || null,
    };
    if (editing) update.mutate({ id: editing.id, data: base });
    else create.mutate(admin ? { ...base, teacherId: Number(values.get("teacherId")) } : base);
  }

  return <div className="mx-auto max-w-[1320px] motion-enter">
    <PageLead label="Evaluasi Pembelajaran" title="Nilai Akademis" description="Catat nilai per mata pelajaran. Sistem membentuk nilai akhir mapel dari rata-rata Tugas, UTS, dan UAS; ulangan, proyek, praktik, dan komponen lain dihitung sebagai kelompok Tugas." action={<div className="flex flex-wrap justify-end gap-2"><ModuleActions title="Nilai Akademis" fileName="nilai-akademis" rows={(data as GradeRow[] | undefined) || []} columns={[{label:"Siswa",value:item=>item.studentName},{label:"NIS",value:item=>item.nis},{label:"Kelas",value:item=>item.className},{label:"Mata Pelajaran",value:item=>item.subjectName},{label:"Komponen",value:item=>item.componentName},{label:"Nilai",value:item=>item.score}]}/><AddButton onClick={openCreate}>Input Nilai</AddButton></div>} />
    {isLoading ? <LoadingRows /> : !data?.length ? <EmptyState title="Belum ada nilai" description="Masukkan komponen tugas, ulangan, UTS, UAS, proyek, atau praktik." /> : <TableFrame><TableHead><tr><th className="px-5 py-4">Siswa</th><th className="px-5 py-4">Mapel / Komponen</th><th className="px-5 py-4">Kelas</th><th className="px-5 py-4">Penilai</th><th className="px-5 py-4">Skor</th><th className="px-5 py-4 text-right">Aksi</th></tr></TableHead><tbody>{(data as GradeRow[]).map(item => <tr key={item.id} className="border-b border-[#E4DCD0] hover:bg-[#F8F4EC]"><td className="px-5 py-4"><p className="font-medium text-[#203A31]">{item.studentName}</p><p className="mt-1 font-mono text-[10px] text-[#7D827B]">{item.nis}</p></td><td className="px-5 py-4 text-sm"><p>{item.subjectName}</p><p className="mt-1 text-xs capitalize text-[#7D827B]">{item.assessmentType} · {item.componentName}</p></td><td className="px-5 py-4 text-sm">{item.className}</td><td className="px-5 py-4 text-sm">{item.teacherName}</td><td className="px-5 py-4"><span className="font-display text-2xl text-[#17372F]">{item.score}</span></td><td className="px-5 py-4"><RowActions onEdit={() => openEdit(item)} onDelete={() => window.confirm(`Hapus nilai ${item.studentName}?`) && remove.mutate({ id: item.id })} /></td></tr>)}</tbody></TableFrame>}
    {admin && <ModuleDocumentPanel module="academic" label="Nilai Akademis" />}
    {open && <FormModal title={editing ? "Ubah Nilai Akademis" : "Input Nilai Akademis"} onClose={() => setOpen(false)} onSubmit={submit} busy={create.isPending || update.isPending}><p className="mb-5 border-l-2 border-[#C68B43] bg-[#F7F0E3] px-3 py-2 text-xs leading-5 text-[#5C655E]">Pilih kelas terlebih dahulu; daftar siswa akan menampilkan peserta didik dari kelas tersebut. Nilai akhir mapel dihitung dari rata-rata Tugas, UTS, dan UAS.</p><div className="grid gap-5 sm:grid-cols-2"><Field label="Kelas *"><select required name="classId" value={selectedClassId} onChange={event => setSelectedClassId(Number(event.target.value))} className={inputClass}><option value="" disabled>Pilih kelas</option>{classes?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Siswa *"><select key={`student-${selectedClassId}`} required disabled={selectedClassId === ""} name="studentId" defaultValue={editing?.studentId || ""} className={inputClass}><option value="" disabled>{selectedClassId === "" ? "Pilih kelas terlebih dahulu" : "Pilih siswa"}</option>{classStudents.map(student => <option key={student.id} value={student.id}>{student.fullName} · {student.className || "tanpa kelas"}</option>)}</select></Field>{admin && <Field label="Guru penilai *"><select required name="teacherId" defaultValue={editing?.teacherId || ""} className={inputClass}><option value="" disabled>Pilih guru penilai</option>{teachers?.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}</select></Field>}<Field label="Mata pelajaran *"><select required name="subjectId" defaultValue={editing?.subjectId || ""} className={inputClass}><option value="" disabled>Pilih mata pelajaran</option>{subjects?.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></Field><Field label="Tahun ajaran *"><select required name="academicYearId" defaultValue={editing?.academicYearId || years?.[0]?.id || ""} className={inputClass}><option value="" disabled>Pilih tahun ajaran</option>{years?.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}</select></Field><Field label="Semester *"><select required name="semester" defaultValue={editing?.semester || "ganjil"} className={inputClass}><option value="ganjil">Ganjil</option><option value="genap">Genap</option></select></Field><Field label="Jenis komponen *"><select required name="assessmentType" defaultValue={editing?.assessmentType || "tugas"} className={inputClass}><option value="tugas">Tugas</option><option value="ulangan">Ulangan</option><option value="uts">UTS</option><option value="uas">UAS</option><option value="proyek">Proyek</option><option value="praktik">Praktik</option><option value="lainnya">Lainnya</option></select></Field><Field label="Nama komponen *"><input required minLength={2} name="componentName" defaultValue={editing?.componentName} placeholder="Contoh: Tugas Bab 1" className={inputClass} /></Field><Field label="Skor 0–100 *"><input required name="score" min="0" max="100" step="0.01" type="number" defaultValue={editing?.score} className={inputClass} /></Field><Field label="Tanggal penilaian *"><input required type="date" name="assessmentDate" defaultValue={day(editing?.assessmentDate) || new Date().toISOString().slice(0, 10)} className={inputClass} /></Field><div className="sm:col-span-2"><Field label="Catatan"><textarea name="notes" defaultValue={editing?.notes || ""} rows={3} placeholder="Catatan untuk penilaian ini (opsional)" className={inputClass} /></Field></div></div></FormModal>}
  </div>;
}
