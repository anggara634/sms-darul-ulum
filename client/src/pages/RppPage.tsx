import { useAuth } from "@/_core/hooks/useAuth";
import { AddButton, EmptyState, Field, FormModal, inputClass, LoadingRows, PageLead, RowActions, TableFrame, TableHead } from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ModuleActions } from "@/components/ModuleOperations";
import { useAcademicYear } from "@/contexts/AcademicYearContext";

type RpmRow = { id: number; title: string; teacherId: number; teacherName: string; subjectId: number; subjectName: string; classId: number; className: string; academicYearId: number; academicYearName: string; semester: "ganjil" | "genap"; learningObjectives: string; content: string | null; mindfulElement: string | null; meaningfulElement: string | null; joyfulElement: string | null; documentUrl: string | null; status: "draft" | "published"; updatedAt: Date };
type RpmDocument = { fileName: string; contentType: "application/pdf" | "application/msword" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"; base64: string };

function asBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Berkas tidak dapat dibaca."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.readAsDataURL(file);
  });
}

export default function RppPage() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.lessonPlans.list.useQuery();
  const { data: classes } = trpc.reference.classes.useQuery();
  const { data: subjects } = trpc.reference.subjects.useQuery();
  const { data: years } = trpc.reference.years.useQuery();
  const { data: teachers } = trpc.reference.teachers.useQuery();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<RpmRow | null>(null);
  const { academicYearId: globalAcademicYearId } = useAcademicYear();

  const create = trpc.lessonPlans.create.useMutation({
    onSuccess: () => { utils.lessonPlans.list.invalidate(); toast.success("RPM disimpan."); setOpen(false); },
    onError: error => toast.error(error.message),
  });
  const update = trpc.lessonPlans.update.useMutation({
    onSuccess: () => { utils.lessonPlans.list.invalidate(); toast.success("RPM diperbarui."); setOpen(false); },
    onError: error => toast.error(error.message),
  });
  const remove = trpc.lessonPlans.delete.useMutation({
    onSuccess: () => { utils.lessonPlans.list.invalidate(); toast.success("RPM dihapus."); },
    onError: error => toast.error(error.message),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const upload = formData.get("documentFile");
    let documentFile: RpmDocument | undefined;
    if (upload instanceof File && upload.size > 0) {
      if (upload.size > 5 * 1024 * 1024) { toast.error("Ukuran dokumen maksimal 5 MB."); return; }
      const allowedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
      if (!allowedTypes.includes(upload.type)) { toast.error("Gunakan berkas PDF, DOC, atau DOCX."); return; }
      documentFile = { fileName: upload.name, contentType: upload.type as RpmDocument["contentType"], base64: await asBase64(upload) };
    } else if (!editing?.documentUrl) { toast.error("Dokumen RPM wajib diunggah."); return; }
    const values = {
      title: String(formData.get("title")).trim(), subjectId: Number(formData.get("subjectId")), classId: Number(formData.get("classId")),
      academicYearId: Number(formData.get("academicYearId")), semester: String(formData.get("semester")) as "ganjil" | "genap",
      learningObjectives: String(formData.get("learningObjectives")).trim(), content: String(formData.get("content")).trim(),
      mindfulElement: String(formData.get("mindfulElement")).trim(), meaningfulElement: String(formData.get("meaningfulElement")).trim(), joyfulElement: String(formData.get("joyfulElement")).trim(),
      status: String(formData.get("status")) as "draft" | "published", ...(documentFile ? { documentFile } : {}),
    };
    if (editing) update.mutate({ id: editing.id, data: values });
    else create.mutate(admin ? { ...values, teacherId: Number(formData.get("teacherId")) } : values);
  }

  return <div className="mx-auto max-w-[1320px] motion-enter">
    <PageLead label="Perencanaan Pembelajaran Mendalam" title="RPM" description="Rencana Pembelajaran Mendalam (RPM) terhubung dengan guru, mata pelajaran, kelas, dan semester." action={<div className="flex flex-wrap justify-end gap-2"><ModuleActions title="RPM" fileName="rencana-pembelajaran-mendalam" rows={(data as RpmRow[] | undefined) || []} columns={[{label:"Judul",value:item=>item.title},{label:"Guru",value:item=>item.teacherName},{label:"Mata Pelajaran",value:item=>item.subjectName},{label:"Kelas",value:item=>item.className},{label:"Tahun Ajaran",value:item=>item.academicYearName},{label:"Semester",value:item=>item.semester},{label:"Status",value:item=>item.status}]}/><AddButton onClick={() => { setEditing(null); setOpen(true); }}>Tambah RPM</AddButton></div>} />
    {isLoading ? <LoadingRows /> : !data?.length ? <EmptyState title="Belum ada RPM" description="Dokumen RPM yang Anda buat akan tersusun di sini." /> : <TableFrame><TableHead><tr><th className="px-5 py-4">Dokumen</th><th className="px-5 py-4">Guru / Mapel</th><th className="px-5 py-4">Kelas</th><th className="px-5 py-4">Semester</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Aksi</th></tr></TableHead><tbody>{(data as RpmRow[]).map(item => <tr key={item.id} className="border-b border-[#E4DCD0] hover:bg-[#F8F4EC]"><td className="px-5 py-4"><p className="font-medium text-[#203A31]">{item.title}</p><p className="mt-1 text-xs text-[#7D827B]">Diperbarui {new Date(item.updatedAt).toLocaleDateString("id-ID")}</p></td><td className="px-5 py-4 text-sm"><p>{item.teacherName}</p><p className="mt-1 text-xs text-[#7D827B]">{item.subjectName}</p></td><td className="px-5 py-4 text-sm">{item.className}</td><td className="px-5 py-4 text-sm capitalize">{item.semester}</td><td className="px-5 py-4"><span className={`border px-2 py-1 text-[9px] font-semibold uppercase tracking-[.1em] ${item.status === "published" ? "border-[#BFD0C3] bg-[#EAF1E9] text-[#276040]" : "border-[#D7C9A8] bg-[#F4ECD7] text-[#8F642A]"}`}>{item.status}</span></td><td className="px-5 py-4"><RowActions onEdit={() => { setEditing(item); setOpen(true); }} onDelete={() => window.confirm(`Hapus RPM ${item.title}?`) && remove.mutate({ id: item.id })} /></td></tr>)}</tbody></TableFrame>}
    {open && <FormModal title={editing ? "Ubah RPM" : "Tambah RPM"} submitLabel="Simpan RPM" busyLabel="Menyimpan RPM…" onClose={() => setOpen(false)} onSubmit={submit} busy={create.isPending || update.isPending}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Judul RPM"><input required name="title" minLength={3} defaultValue={editing?.title} placeholder="Contoh: Adab Menuntut Ilmu" className={inputClass} /></Field>
        {admin && <Field label="Guru penulis"><select required name="teacherId" defaultValue={editing?.teacherId || ""} className={inputClass}><option value="" disabled>Pilih guru</option>{teachers?.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}</select></Field>}
        <Field label="Mata pelajaran"><select required name="subjectId" defaultValue={editing?.subjectId || ""} className={inputClass}><option value="" disabled>Pilih mata pelajaran</option>{subjects?.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></Field>
        <Field label="Kelas"><select required name="classId" defaultValue={editing?.classId || ""} className={inputClass}><option value="" disabled>Pilih kelas</option>{classes?.map(schoolClass => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.name}</option>)}</select></Field>
        <Field label="Tahun ajaran"><select required name="academicYearId" defaultValue={editing?.academicYearId || globalAcademicYearId || years?.[0]?.id || ""} className={inputClass}><option value="" disabled>Pilih tahun ajaran</option>{years?.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}</select></Field>
        <Field label="Semester"><select required name="semester" defaultValue={editing?.semester || "ganjil"} className={inputClass}><option value="ganjil">Ganjil</option><option value="genap">Genap</option></select></Field>
        <Field label="Status"><select required name="status" defaultValue={editing?.status || "draft"} className={inputClass}><option value="draft">Draft</option><option value="published">Published</option></select></Field>
        <div className="sm:col-span-2"><Field label="File Upload RPM"><input required={!editing?.documentUrl} name="documentFile" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className={`${inputClass} cursor-pointer file:mr-4 file:border-0 file:bg-[#17372F] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#FAF6ED]`} /><p className="mt-2 text-xs text-[#7D827B]">Format PDF, DOC, atau DOCX. Maksimal 5 MB.{editing?.documentUrl ? " Unggah file baru untuk mengganti dokumen saat ini." : ""}</p></Field></div>
        <div className="sm:col-span-2"><Field label="Tujuan pembelajaran"><textarea required minLength={5} name="learningObjectives" defaultValue={editing?.learningObjectives} rows={3} placeholder="Tuliskan tujuan pembelajaran" className={inputClass} /></Field></div>
        <div className="sm:col-span-2"><Field label="Materi RPM"><textarea required minLength={5} name="content" defaultValue={editing?.content || ""} rows={5} placeholder="Tuliskan materi dan rangkaian kegiatan pembelajaran mendalam" className={inputClass} /></Field></div>
        <div className="sm:col-span-2 border-t border-[#D5CCBD] pt-5"><p className="eyebrow text-[#9B7A37]">Elemen Deep Learning</p><p className="mt-2 text-sm leading-6 text-[#69746C]">Jelaskan bagaimana pengalaman belajar dirancang agar penuh perhatian, bermakna, dan menyenangkan bagi peserta didik.</p></div>
        <div className="sm:col-span-2"><Field label="Elemen Mindful (Keterlibatan Pemikiran)"><textarea required minLength={5} name="mindfulElement" defaultValue={editing?.mindfulElement || ""} rows={3} placeholder="Jelaskan aktivitas yang melibatkan pemikiran sadar, refleksi, dan fokus peserta didik." className={inputClass} /></Field></div>
        <div className="sm:col-span-2"><Field label="Elemen Meaningful (Kebermaknaan)"><textarea required minLength={5} name="meaningfulElement" defaultValue={editing?.meaningfulElement || ""} rows={3} placeholder="Jelaskan keterkaitan materi dengan pengalaman nyata dan konteks kehidupan peserta didik." className={inputClass} /></Field></div>
        <div className="sm:col-span-2"><Field label="Elemen Joyful (Kesenangan Belajar)"><textarea required minLength={5} name="joyfulElement" defaultValue={editing?.joyfulElement || ""} rows={3} placeholder="Jelaskan strategi agar pembelajaran terasa aman, positif, aktif, dan menyenangkan." className={inputClass} /></Field></div>
      </div>
    </FormModal>}
  </div>;
}
