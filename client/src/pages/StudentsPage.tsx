import { useAuth } from "@/_core/hooks/useAuth";
import { AddButton, EmptyState, Field, FormModal, inputClass, LoadingRows, PageLead, RowActions, TableFrame, TableHead } from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { Download, FileUp, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ModuleActions, ModuleDocumentPanel } from "@/components/ModuleOperations";
import { filterStudentsByIdentity } from "@shared/studentSearch";

type StudentRow = { id: number; nis: string; nisn: string | null; nik: string | null; fullName: string; gender: "male" | "female"; placeOfBirth: string | null; dateOfBirth: Date; classId: number | null; className: string | null; guardianName: string; guardianRelation: string | null; guardianPhone: string | null; guardianAddress: string | null; photoUrl: string | null; enrollmentStatus: "active" | "pending" | "graduated" | "transferred" | "inactive"; enrollmentDate: Date };
type ExcelLibrary = typeof import("xlsx");
const dateValue = (value?: Date | null) => value ? new Date(value).toISOString().slice(0, 10) : "";
const nullable = (value: FormDataEntryValue | null) => String(value || "").trim() || null;
const normalizeKey = (value: string) => value.toLocaleLowerCase("id-ID").replace(/[^a-z0-9]/g, "");
const readFileAsBase64 = (file: File) => new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(new Error("Berkas tidak dapat dibaca.")); reader.onload = () => resolve(String(reader.result).split(",")[1] || ""); reader.readAsDataURL(file); });

function excelDate(value: unknown, xlsx: ExcelLibrary) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return dateValue(value);
  if (typeof value === "number") { const parsed = xlsx.SSF.parse_date_code(value); if (parsed) return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`; }
  const text = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parts = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  return parts ? `${parts[3]}-${parts[2].padStart(2, "0")}-${parts[1].padStart(2, "0")}` : text;
}

export default function StudentsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.students.list.useQuery();
  const { data: classes } = trpc.reference.classes.useQuery();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const create = trpc.students.create.useMutation({ onSuccess: () => { utils.students.list.invalidate(); utils.dashboard.overview.invalidate(); toast.success("Data siswa ditambahkan."); setOpen(false); } });
  const update = trpc.students.update.useMutation({ onSuccess: () => { utils.students.list.invalidate(); toast.success("Profil siswa diperbarui."); setOpen(false); } });
  const remove = trpc.students.delete.useMutation({ onSuccess: () => { utils.students.list.invalidate(); utils.dashboard.overview.invalidate(); toast.success("Data siswa dihapus."); } });
  const importStudents = trpc.students.import.useMutation({ onSuccess: result => { utils.students.list.invalidate(); utils.dashboard.overview.invalidate(); toast.success(`${result?.total ?? 0} data siswa berhasil diimpor.`); } });
  const uploadPhoto = trpc.students.uploadPhoto.useMutation({ onSuccess: () => { utils.students.list.invalidate(); toast.success("Foto siswa diperbarui."); } });
  const admin = user?.role === "admin";
  const students = (data as StudentRow[] | undefined) ?? [];
  const filteredStudents = filterStudentsByIdentity(students, searchTerm);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const classValue = String(form.get("classId") || "");
    const payload = {
      nis: String(form.get("nis")).trim(), nisn: nullable(form.get("nisn")), nik: nullable(form.get("nik")), fullName: String(form.get("fullName")).trim(), gender: String(form.get("gender")) as "male" | "female",
      placeOfBirth: nullable(form.get("placeOfBirth")), dateOfBirth: String(form.get("dateOfBirth")), classId: classValue ? Number(classValue) : null,
      guardianName: String(form.get("guardianName")).trim(), guardianRelation: nullable(form.get("guardianRelation")), guardianPhone: nullable(form.get("guardianPhone")),
      guardianAddress: nullable(form.get("guardianAddress")), enrollmentStatus: String(form.get("enrollmentStatus")) as StudentRow["enrollmentStatus"], enrollmentDate: String(form.get("enrollmentDate")),
    };
    const photo = form.get("photo");
    try {
      let studentId = editing?.id;
      if (editing) await update.mutateAsync({ id: editing.id, data: payload });
      else {
        const created = await create.mutateAsync(payload);
        if (!created) throw new Error("Data siswa belum dapat disimpan.");
        studentId = created.id;
      }
      if (photo instanceof File && photo.size && studentId) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(photo.type) || photo.size > 3 * 1024 * 1024) throw new Error("Foto harus PNG/JPG/WEBP dengan ukuran maksimal 3 MB.");
        await uploadPhoto.mutateAsync({ id: studentId, file: { fileName: photo.name, contentType: photo.type as "image/png" | "image/jpeg" | "image/webp", base64: await readFileAsBase64(photo) } });
      }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Data siswa belum dapat disimpan."); }
  }

  async function downloadTemplate() {
    const XLSX = await import("xlsx");
    const headers = ["NIS", "NISN", "NIK", "Nama", "Jenis Kelamin", "Tempat Lahir", "Tanggal Lahir", "Kelas", "Nama Orang Tua", "Hubungan", "Alamat", "Nomor HP", "Status", "Tanggal Masuk"];
    const example = ["S-001", "0123456789", "", "Nama Siswa", "Laki-laki", "", "2018-07-01", "", "Nama Orang Tua", "Ayah", "", "08xxxxxxxxxx", "Aktif", "2026-07-01"];
    const sheet = XLSX.utils.aoa_to_sheet([headers, example]);
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Data Siswa"); XLSX.writeFile(book, "template-import-data-siswa.xlsx");
  }

  async function importExcel(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    try {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const sourceRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
      if (!sourceRows.length) throw new Error("Lembar Excel belum berisi data siswa.");
      const classByName = new Map((classes ?? []).map(item => [item.name.toLocaleLowerCase("id-ID"), item.id]));
      const rows = sourceRows.map((source, index) => {
        const row = Object.fromEntries(Object.entries(source).map(([key, value]) => [normalizeKey(key), value]));
        const cell = (...keys: string[]) => keys.map(key => row[normalizeKey(key)]).find(value => String(value ?? "").trim() !== "") ?? "";
        const genderText = String(cell("Jenis Kelamin", "JK", "Gender")).toLocaleLowerCase("id-ID");
        const gender: StudentRow["gender"] | null = ["l", "laki-laki", "lakilaki", "male"].includes(genderText) ? "male" : ["p", "perempuan", "female"].includes(genderText) ? "female" : null;
        const className = String(cell("Kelas")).trim();
        const classId = className ? classByName.get(className.toLocaleLowerCase("id-ID")) : null;
        const nis = String(cell("NIS")).trim(), fullName = String(cell("Nama", "Nama Lengkap")).trim(), guardianName = String(cell("Nama Orang Tua", "Nama Wali", "Wali")).trim();
        const dateOfBirth = excelDate(cell("Tanggal Lahir", "TanggalLahir"), XLSX), enrollmentDate = excelDate(cell("Tanggal Masuk", "TanggalMasuk"), XLSX) || new Date().toISOString().slice(0, 10);
        if (!nis || !fullName || !guardianName || !gender || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) throw new Error(`Baris ${index + 2}: NIS, Nama, Jenis Kelamin, Tanggal Lahir, dan Nama Orang Tua wajib valid.`);
        if (className && !classId) throw new Error(`Baris ${index + 2}: kelas “${className}” tidak ditemukan.`);
        const statusText = String(cell("Status")).toLocaleLowerCase("id-ID");
        const enrollmentStatus: StudentRow["enrollmentStatus"] = statusText === "lulus" ? "graduated" : statusText === "pindah" ? "transferred" : statusText === "tidak aktif" ? "inactive" : statusText === "menunggu" ? "pending" : "active";
        return { nis, nisn: String(cell("NISN")).trim() || null, nik: String(cell("NIK")).trim() || null, fullName, gender, placeOfBirth: String(cell("Tempat Lahir", "TempatLahir")).trim() || null, dateOfBirth, classId, guardianName, guardianRelation: String(cell("Hubungan", "Hubungan Wali")).trim() || null, guardianPhone: String(cell("Nomor HP", "No HP", "Telepon")).trim() || null, guardianAddress: String(cell("Alamat")).trim() || null, enrollmentStatus, enrollmentDate };
      });
      if (!window.confirm(`Impor ${rows.length} data siswa dari ${file.name}?`)) return;
      await importStudents.mutateAsync({ rows });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Excel tidak dapat diimpor."); }
  }

  return <div className="mx-auto max-w-[1320px] motion-enter">
    <PageLead label="Administrasi · 01" title="Data Siswa" description={admin ? "Arsip induk peserta didik, kelas aktif, informasi wali, dan identitas sekolah dalam satu catatan yang tertib." : "Daftar peserta didik pada kelas penugasan Anda. Pengelolaan identitas siswa dilakukan oleh Administrator."} action={<div className="flex flex-wrap items-center justify-end gap-2"><ModuleActions title="Data Siswa" fileName="data-siswa" rows={filteredStudents} columns={[{ label: "NIS", value: item => item.nis }, { label: "NISN", value: item => item.nisn || "—" }, { label: "NIK", value: item => item.nik || "—" }, { label: "Nama", value: item => item.fullName }, { label: "Kelas", value: item => item.className || "—" }, { label: "Orang Tua", value: item => item.guardianName }, { label: "Alamat", value: item => item.guardianAddress || "—" }, { label: "Nomor HP", value: item => item.guardianPhone || "—" }, { label: "Status", value: item => item.enrollmentStatus }]}/>{admin ? <><input ref={importRef} type="file" accept=".xlsx,.xls" className="sr-only" onChange={importExcel}/><button onClick={downloadTemplate} className="inline-flex items-center gap-2 border border-[#B9AC9A] px-3 py-2 text-[10px] font-semibold uppercase tracking-[.11em] text-[#17372F] hover:bg-[#EDE7DC]"><Download size={14}/>Template</button><button onClick={() => importRef.current?.click()} disabled={importStudents.isPending} className="inline-flex items-center gap-2 border border-[#B9AC9A] px-3 py-2 text-[10px] font-semibold uppercase tracking-[.11em] text-[#17372F] hover:bg-[#EDE7DC] disabled:opacity-60"><FileUp size={14}/>{importStudents.isPending ? "Mengimpor…" : "Impor Excel"}</button><AddButton onClick={() => { setEditing(null); setOpen(true); }}>Tambah Siswa</AddButton></> : null}</div>} />
    {!isLoading && students.length ? <div className="mb-5 flex flex-col gap-2 border-y border-[#DED5C8] py-4 sm:flex-row sm:items-center sm:justify-between"><label className="sr-only" htmlFor="student-search">Cari siswa</label><input id="student-search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Cari nama, NIS, NISN, atau NIK…" className={`${inputClass} max-w-md`} /><p className="text-xs text-[#6D776F]">{filteredStudents.length} dari {students.length} siswa ditampilkan</p></div> : null}
    {isLoading ? <LoadingRows /> : !students.length ? <EmptyState title="Belum ada siswa" description="Tambahkan secara manual atau gunakan Impor Excel untuk memasukkan data peserta didik." /> : !filteredStudents.length ? <EmptyState title="Siswa tidak ditemukan" description="Periksa kembali nama, NIS, NISN, atau NIK yang Anda masukkan." /> : <TableFrame><TableHead><tr><th className="px-5 py-4">NIS / NISN</th><th className="px-5 py-4">Peserta Didik</th><th className="px-5 py-4">Kelas</th><th className="px-5 py-4">Orang Tua / HP</th><th className="px-5 py-4">Status</th>{admin ? <th className="px-5 py-4 text-right">Aksi</th> : null}</tr></TableHead><tbody>{filteredStudents.map(student => <tr key={student.id} className="border-b border-[#E4DCD0] last:border-b-0 hover:bg-[#F8F4EC]"><td className="px-5 py-4 font-mono text-xs text-[#6D776F]"><p>{student.nis}</p><p className="mt-1 text-[#8A7661]">NISN {student.nisn || "—"}</p></td><td className="px-5 py-4"><div className="flex items-center gap-3">{student.photoUrl ? <img src={student.photoUrl} alt={`Foto ${student.fullName}`} className="h-10 w-10 rounded-full border border-[#D5CCBD] object-cover"/> : <span className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[#C8B99F] text-[9px] font-semibold text-[#8A7661]">FOTO</span>}<div><p className="font-medium text-[#203A31]">{student.fullName}</p><p className="mt-1 text-xs text-[#7D827B]">{student.gender === "male" ? "Laki-laki" : "Perempuan"} · {student.placeOfBirth || "—"}, {dateValue(student.dateOfBirth)}</p></div></div></td><td className="px-5 py-4 text-sm">{student.className || "—"}</td><td className="px-5 py-4"><p className="text-sm">{student.guardianName}</p><p className="mt-1 text-xs text-[#7D827B]">{student.guardianPhone || "Tanpa kontak"}</p></td><td className="px-5 py-4"><span className="border border-[#BFD0C3] bg-[#EAF1E9] px-2 py-1 text-[9px] font-semibold uppercase tracking-[.1em] text-[#276040]">{student.enrollmentStatus === "active" ? "Aktif" : student.enrollmentStatus}</span></td>{admin ? <td className="px-5 py-4"><RowActions onEdit={() => { setEditing(student); setOpen(true); }} onDelete={() => window.confirm(`Hapus ${student.fullName}?`) && remove.mutate({ id: student.id })}/></td> : null}</tr>)}</tbody></TableFrame>}
    {admin ? <ModuleDocumentPanel module="students" label="Data Siswa" /> : null}
    {admin && open ? <FormModal title={editing ? "Ubah Data Siswa" : "Tambah Siswa"} onClose={() => setOpen(false)} onSubmit={submit} busy={create.isPending || update.isPending || uploadPhoto.isPending}><div className="grid gap-5 sm:grid-cols-2"><Field label="NIS"><input required name="nis" defaultValue={editing?.nis} className={inputClass}/></Field><Field label="NISN"><input name="nisn" inputMode="numeric" minLength={8} maxLength={40} defaultValue={editing?.nisn || ""} className={inputClass}/></Field><Field label="NIK"><input name="nik" inputMode="numeric" minLength={8} maxLength={32} defaultValue={editing?.nik || ""} className={inputClass}/></Field><Field label="Foto siswa"><div className="flex items-center gap-3">{editing?.photoUrl ? <img src={editing.photoUrl} alt="Foto siswa" className="h-11 w-11 rounded-full object-cover"/> : <ImagePlus size={18} className="text-[#8A7661]"/>}<input name="photo" type="file" accept="image/png,image/jpeg,image/webp" className={inputClass}/></div><p className="mt-1 text-xs text-[#7D827B]">PNG/JPG/WEBP, maksimal 3 MB.</p></Field><Field label="Nama lengkap"><input required name="fullName" defaultValue={editing?.fullName} className={inputClass}/></Field><Field label="Jenis kelamin"><select required name="gender" defaultValue={editing?.gender || "male"} className={inputClass}><option value="male">Laki-laki</option><option value="female">Perempuan</option></select></Field><Field label="Tempat lahir"><input name="placeOfBirth" defaultValue={editing?.placeOfBirth || ""} className={inputClass}/></Field><Field label="Tanggal lahir"><input required type="date" name="dateOfBirth" defaultValue={dateValue(editing?.dateOfBirth)} className={inputClass}/></Field><Field label="Kelas aktif"><select name="classId" defaultValue={editing?.classId || ""} className={inputClass}><option value="">Belum ditempatkan</option>{classes?.map(item => <option key={item.id} value={item.id}>{item.name} · {item.academicYearName}</option>)}</select></Field><Field label="Nama orang tua / wali"><input required name="guardianName" defaultValue={editing?.guardianName} className={inputClass}/></Field><Field label="Hubungan orang tua / wali"><input name="guardianRelation" defaultValue={editing?.guardianRelation || ""} placeholder="Contoh: Ayah" className={inputClass}/></Field><Field label="Nomor HP orang tua / wali"><input name="guardianPhone" inputMode="tel" defaultValue={editing?.guardianPhone || ""} className={inputClass}/></Field><Field label="Status aktif"><select name="enrollmentStatus" defaultValue={editing?.enrollmentStatus || "active"} className={inputClass}><option value="active">Aktif</option><option value="pending">Menunggu</option><option value="graduated">Lulus</option><option value="transferred">Pindah</option><option value="inactive">Tidak aktif</option></select></Field><Field label="Tanggal masuk"><input required type="date" name="enrollmentDate" defaultValue={dateValue(editing?.enrollmentDate) || new Date().toISOString().slice(0, 10)} className={inputClass}/></Field><div className="sm:col-span-2"><Field label="Alamat"><textarea name="guardianAddress" rows={3} defaultValue={editing?.guardianAddress || ""} className={inputClass}/></Field></div></div></FormModal> : null}
  </div>;
}
