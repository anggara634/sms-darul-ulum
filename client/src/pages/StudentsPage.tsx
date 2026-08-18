import { useAuth } from "@/_core/hooks/useAuth";
import { AddButton, EmptyState, Field, FormModal, inputClass, LoadingRows, PageLead, RowActions, TableFrame, TableHead } from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState, type FormEvent } from "react";
import { ModuleActions, ModuleDocumentPanel } from "@/components/ModuleOperations";
import { filterStudentsByIdentity } from "@shared/studentSearch";

type StudentRow = { id: number; nis: string; nik: string | null; fullName: string; gender: "male" | "female"; placeOfBirth: string | null; dateOfBirth: Date; classId: number | null; className: string | null; guardianName: string; guardianRelation: string | null; guardianPhone: string | null; guardianAddress: string | null; enrollmentStatus: "active" | "pending" | "graduated" | "transferred" | "inactive"; enrollmentDate: Date };
const dateValue = (value?: Date | null) => value ? new Date(value).toISOString().slice(0, 10) : "";

export default function StudentsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.students.list.useQuery();
  const { data: classes } = trpc.reference.classes.useQuery();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const create = trpc.students.create.useMutation({ onSuccess: () => { utils.students.list.invalidate(); utils.dashboard.overview.invalidate(); toast.success("Data siswa ditambahkan."); setOpen(false); } });
  const update = trpc.students.update.useMutation({ onSuccess: () => { utils.students.list.invalidate(); toast.success("Profil siswa diperbarui."); setOpen(false); } });
  const remove = trpc.students.delete.useMutation({ onSuccess: () => { utils.students.list.invalidate(); utils.dashboard.overview.invalidate(); toast.success("Data siswa dihapus."); } });
  const admin = user?.role === "admin";
  const students = (data as StudentRow[] | undefined) ?? [];
  const filteredStudents = filterStudentsByIdentity(students, searchTerm);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const classValue = String(form.get("classId") || "");
    const payload = {
      nis: String(form.get("nis")), nik: String(form.get("nik") || "") || null, fullName: String(form.get("fullName")), gender: String(form.get("gender")) as "male" | "female",
      placeOfBirth: String(form.get("placeOfBirth") || "") || null, dateOfBirth: String(form.get("dateOfBirth")), classId: classValue ? Number(classValue) : null,
      guardianName: String(form.get("guardianName")), guardianRelation: String(form.get("guardianRelation") || "") || null, guardianPhone: String(form.get("guardianPhone") || "") || null,
      guardianAddress: String(form.get("guardianAddress") || "") || null, enrollmentStatus: String(form.get("enrollmentStatus")) as "active" | "pending" | "graduated" | "transferred" | "inactive", enrollmentDate: String(form.get("enrollmentDate")),
    };
    if (editing) update.mutate({ id: editing.id, data: payload }); else create.mutate(payload);
  }

  return <div className="mx-auto max-w-[1320px] motion-enter">
    <PageLead label="Administrasi · 01" title="Data Siswa" description={admin ? "Arsip induk peserta didik, kelas aktif, dan informasi wali dalam satu catatan yang tertib." : "Daftar peserta didik pada kelas penugasan Anda. Pengelolaan identitas siswa dilakukan oleh Administrator."} action={<div className="flex flex-wrap items-center justify-end gap-2"><ModuleActions title="Data Siswa" fileName="data-siswa" rows={filteredStudents} columns={[{ label: "NIS", value: item => item.nis }, { label: "NIK", value: item => item.nik || "—" }, { label: "Nama", value: item => item.fullName }, { label: "Kelas", value: item => item.className || "—" }, { label: "Wali", value: item => item.guardianName }, { label: "Status", value: item => item.enrollmentStatus }]}/>{admin ? <AddButton onClick={() => { setEditing(null); setOpen(true); }}>Tambah Siswa</AddButton> : null}</div>} />
    {!isLoading && students.length ? <div className="mb-5 flex flex-col gap-2 border-y border-[#DED5C8] py-4 sm:flex-row sm:items-center sm:justify-between"><label className="sr-only" htmlFor="student-search">Cari siswa</label><input id="student-search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Cari nama, NIS, atau NIK…" className={`${inputClass} max-w-md`} /><p className="text-xs text-[#6D776F]">{filteredStudents.length} dari {students.length} siswa ditampilkan</p></div> : null}
    {isLoading ? <LoadingRows /> : !students.length ? <EmptyState title="Belum ada siswa" description="Belum ada peserta didik pada kelas yang dapat Anda akses." /> : !filteredStudents.length ? <EmptyState title="Siswa tidak ditemukan" description="Periksa kembali NIS, NIK, atau nama yang Anda masukkan." /> : <TableFrame><TableHead><tr><th className="px-5 py-4">NIS / NIK</th><th className="px-5 py-4">Nama Peserta Didik</th><th className="px-5 py-4">Kelas</th><th className="px-5 py-4">Wali</th><th className="px-5 py-4">Status</th>{admin ? <th className="px-5 py-4 text-right">Aksi</th> : null}</tr></TableHead><tbody>{filteredStudents.map(student => <tr key={student.id} className="border-b border-[#E4DCD0] last:border-b-0 hover:bg-[#F8F4EC]"><td className="px-5 py-4 font-mono text-xs text-[#6D776F]"><p>{student.nis}</p><p className="mt-1 text-[#8A7661]">{student.nik || "NIK belum diisi"}</p></td><td className="px-5 py-4"><p className="font-medium text-[#203A31]">{student.fullName}</p><p className="mt-1 text-xs text-[#7D827B]">{student.gender === "male" ? "Laki-laki" : "Perempuan"} · {dateValue(student.dateOfBirth)}</p></td><td className="px-5 py-4 text-sm">{student.className || "—"}</td><td className="px-5 py-4"><p className="text-sm">{student.guardianName}</p><p className="mt-1 text-xs text-[#7D827B]">{student.guardianPhone || "Tanpa kontak"}</p></td><td className="px-5 py-4"><span className="border border-[#BFD0C3] bg-[#EAF1E9] px-2 py-1 text-[9px] font-semibold uppercase tracking-[.1em] text-[#276040]">{student.enrollmentStatus}</span></td>{admin ? <td className="px-5 py-4"><RowActions onEdit={() => { setEditing(student); setOpen(true); }} onDelete={() => window.confirm(`Hapus ${student.fullName}?`) && remove.mutate({ id: student.id })}/></td> : null}</tr>)}</tbody></TableFrame>}
    {admin ? <ModuleDocumentPanel module="students" label="Data Siswa" /> : null}
    {admin && open ? <FormModal title={editing ? "Ubah Data Siswa" : "Tambah Siswa"} onClose={() => setOpen(false)} onSubmit={submit} busy={create.isPending || update.isPending}><div className="grid gap-5 sm:grid-cols-2"><Field label="NIS"><input required name="nis" defaultValue={editing?.nis} className={inputClass}/></Field><Field label="NIK"><input name="nik" inputMode="numeric" minLength={8} maxLength={32} defaultValue={editing?.nik || ""} className={inputClass}/></Field><Field label="Nama lengkap"><input required name="fullName" defaultValue={editing?.fullName} className={inputClass}/></Field><Field label="Jenis kelamin"><select required name="gender" defaultValue={editing?.gender || "male"} className={inputClass}><option value="male">Laki-laki</option><option value="female">Perempuan</option></select></Field><Field label="Tempat lahir"><input name="placeOfBirth" defaultValue={editing?.placeOfBirth || ""} className={inputClass}/></Field><Field label="Tanggal lahir"><input required type="date" name="dateOfBirth" defaultValue={dateValue(editing?.dateOfBirth)} className={inputClass}/></Field><Field label="Kelas aktif"><select name="classId" defaultValue={editing?.classId || ""} className={inputClass}><option value="">Belum ditempatkan</option>{classes?.map(item => <option key={item.id} value={item.id}>{item.name} · {item.academicYearName}</option>)}</select></Field><Field label="Nama wali"><input required name="guardianName" defaultValue={editing?.guardianName} className={inputClass}/></Field><Field label="Hubungan wali"><input name="guardianRelation" defaultValue={editing?.guardianRelation || ""} placeholder="Contoh: Ayah" className={inputClass}/></Field><Field label="Nomor wali"><input name="guardianPhone" defaultValue={editing?.guardianPhone || ""} className={inputClass}/></Field><Field label="Status pendaftaran"><select name="enrollmentStatus" defaultValue={editing?.enrollmentStatus || "active"} className={inputClass}><option value="active">Aktif</option><option value="pending">Menunggu</option><option value="graduated">Lulus</option><option value="transferred">Pindah</option><option value="inactive">Tidak aktif</option></select></Field><Field label="Tanggal masuk"><input required type="date" name="enrollmentDate" defaultValue={dateValue(editing?.enrollmentDate) || new Date().toISOString().slice(0, 10)} className={inputClass}/></Field><Field label="Alamat wali"><input name="guardianAddress" defaultValue={editing?.guardianAddress || ""} className={inputClass}/></Field></div></FormModal> : null}
  </div>;
}
