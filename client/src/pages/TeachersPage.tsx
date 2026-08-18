import { useAuth } from "@/_core/hooks/useAuth";
import {
  AddButton,
  EmptyState,
  Field,
  FormModal,
  inputClass,
  LoadingRows,
  PageLead,
  RestrictedState,
  RowActions,
  TableFrame,
  TableHead,
} from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useMemo, useState, type FormEvent } from "react";

type TeacherRow = {
  id: number;
  nip: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  isActive: boolean;
};
type SubjectAssignment = { id: number; teacherId: number; subjectId: number; subjectName: string };
type ClassAssignment = {
  id: number;
  teacherId: number;
  teacherName: string;
  classId: number;
  className: string;
  subjectId: number;
  subjectName: string;
  academicYearId: number;
  academicYearName: string;
};

export default function TeachersPage() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.teachers.list.useQuery();
  const { data: subjectAssignments } = trpc.teachers.subjectAssignments.useQuery(undefined, { enabled: admin });
  const { data: classAssignments } = trpc.teachers.assignments.useQuery(undefined, { enabled: admin });
  const { data: subjects } = trpc.reference.subjects.useQuery();
  const { data: classes } = trpc.reference.classes.useQuery();
  const { data: years } = trpc.reference.years.useQuery();
  const [open, setOpen] = useState(false);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);

  const notifyError = (error: { message: string }) => toast.error(error.message);
  const create = trpc.teachers.create.useMutation({
    onSuccess: () => {
      utils.teachers.list.invalidate();
      utils.dashboard.overview.invalidate();
      toast.success("Guru ditambahkan.");
      setOpen(false);
    },
    onError: notifyError,
  });
  const update = trpc.teachers.update.useMutation({
    onSuccess: () => {
      utils.teachers.list.invalidate();
      toast.success("Profil guru diperbarui.");
      setOpen(false);
    },
    onError: notifyError,
  });
  const remove = trpc.teachers.delete.useMutation({
    onSuccess: () => {
      utils.teachers.list.invalidate();
      utils.dashboard.overview.invalidate();
      toast.success("Guru dihapus.");
    },
    onError: notifyError,
  });
  const assignTeaching = trpc.teachers.assignTeaching.useMutation({
    onSuccess: () => {
      utils.teachers.subjectAssignments.invalidate();
      utils.teachers.assignments.invalidate();
      toast.success("Mata pelajaran dan kelas berhasil ditetapkan.");
      setAssignmentOpen(false);
    },
    onError: notifyError,
  });
  const unassignSubject = trpc.teachers.unassignSubject.useMutation({
    onSuccess: () => {
      utils.teachers.subjectAssignments.invalidate();
      toast.success("Mata pelajaran ajar dihapus.");
    },
    onError: notifyError,
  });
  const unassignClass = trpc.teachers.unassignClass.useMutation({
    onSuccess: () => {
      utils.teachers.assignments.invalidate();
      toast.success("Penugasan kelas dihapus.");
    },
    onError: notifyError,
  });

  const byTeacher = useMemo(() => {
    const map = new Map<number, string[]>();
    (subjectAssignments as SubjectAssignment[] | undefined)?.forEach(item => {
      map.set(item.teacherId, [...(map.get(item.teacherId) || []), item.subjectName]);
    });
    return map;
  }, [subjectAssignments]);

  if (!admin) return <RestrictedState />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      nip: String(form.get("nip")).trim(),
      fullName: String(form.get("fullName")).trim(),
      email: String(form.get("email") || "").trim() || null,
      phone: String(form.get("phone") || "").trim() || null,
      address: String(form.get("address") || "").trim() || null,
      isActive: String(form.get("isActive")) === "true",
    };
    if (editing) update.mutate({ id: editing.id, data: payload });
    else create.mutate(payload);
  }

  function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    assignTeaching.mutate({
      teacherId: Number(values.get("teacherId")),
      subjectId: Number(values.get("subjectId")),
      classId: Number(values.get("classId")),
      academicYearId: Number(values.get("academicYearId")),
    });
  }

  return (
    <div className="mx-auto max-w-[1320px] motion-enter">
      <PageLead
        label="Administrasi · 03"
        title="Guru"
        description="Profil pendidik, identitas NIP, kontak, mata pelajaran ajar, dan kelas penugasan."
        action={(
          <div className="flex gap-2">
            <AddButton onClick={() => setAssignmentOpen(true)}>Tetapkan Ajar</AddButton>
            <AddButton onClick={() => { setEditing(null); setOpen(true); }}>Tambah Guru</AddButton>
          </div>
        )}
      />

      {isLoading ? <LoadingRows /> : !data?.length ? (
        <EmptyState title="Belum ada guru" description="Tambahkan pendidik untuk melengkapi struktur pembelajaran." />
      ) : (
        <TableFrame>
          <TableHead>
            <tr>
              <th className="px-5 py-4">NIP</th><th className="px-5 py-4">Pendidik</th><th className="px-5 py-4">Mata Pelajaran Ajar</th><th className="px-5 py-4">Kontak</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Aksi</th>
            </tr>
          </TableHead>
          <tbody>
            {(data as TeacherRow[]).map(teacher => (
              <tr key={teacher.id} className="border-b border-[#E4DCD0] hover:bg-[#F8F4EC]">
                <td className="px-5 py-4 font-mono text-xs text-[#6D776F]">{teacher.nip}</td>
                <td className="px-5 py-4 font-medium text-[#203A31]">{teacher.fullName}</td>
                <td className="px-5 py-4 text-sm">{byTeacher.get(teacher.id)?.join(", ") || "Belum ditetapkan"}</td>
                <td className="px-5 py-4 text-sm text-[#53645C]"><p>{teacher.phone || "—"}</p><p className="mt-1 text-xs">{teacher.email || ""}</p></td>
                <td className="px-5 py-4"><span className={`border px-2 py-1 text-[9px] font-semibold uppercase tracking-[.1em] ${teacher.isActive ? "border-[#BFD0C3] bg-[#EAF1E9] text-[#276040]" : "border-[#E1C6BF] bg-[#F8EAE5] text-[#9B3A32]"}`}>{teacher.isActive ? "Aktif" : "Nonaktif"}</span></td>
                <td className="px-5 py-4"><RowActions onEdit={() => { setEditing(teacher); setOpen(true); }} onDelete={() => window.confirm(`Hapus guru ${teacher.fullName}?`) && remove.mutate({ id: teacher.id })} /></td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
      )}

      {subjectAssignments?.length ? (
        <div className="mt-7 border-t border-[#C9BEAF] pt-6">
          <p className="section-label">Mata pelajaran ajar</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(subjectAssignments as SubjectAssignment[]).map(item => <span className="inline-flex items-center gap-2 border border-[#D7C9A8] bg-[#F7F0DF] px-3 py-2 text-xs text-[#66522F]" key={item.id}>{item.subjectName}<button type="button" title="Hapus mata pelajaran" onClick={() => window.confirm(`Hapus ${item.subjectName} dari penugasan?`) && unassignSubject.mutate({ id: item.id })} className="text-[#9B3A32] hover:text-[#6E241D]">×</button></span>)}
          </div>
        </div>
      ) : null}
      {classAssignments?.length ? (
        <div className="mt-7 border-t border-[#C9BEAF] pt-6">
          <p className="section-label">Penugasan kelas aktif</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(classAssignments as ClassAssignment[]).map(item => <span className="inline-flex items-center gap-2 border border-[#CFC5B7] bg-[#FCFAF5] px-3 py-2 text-xs text-[#43554B]" key={item.id}>{item.teacherName} · {item.className} / {item.subjectName}<button type="button" title="Hapus penugasan kelas" onClick={() => window.confirm(`Hapus penugasan ${item.className}?`) && unassignClass.mutate({ id: item.id })} className="text-[#9B3A32] hover:text-[#6E241D]">×</button></span>)}
          </div>
        </div>
      ) : null}

      {open ? (
        <FormModal title={editing ? "Ubah Profil Guru" : "Tambah Guru"} onClose={() => setOpen(false)} onSubmit={submit} busy={create.isPending || update.isPending}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="NIP"><input required name="nip" defaultValue={editing?.nip} className={inputClass} /></Field>
            <Field label="Nama lengkap"><input required name="fullName" defaultValue={editing?.fullName} className={inputClass} /></Field>
            <Field label="Email"><input name="email" type="email" defaultValue={editing?.email || ""} className={inputClass} /></Field>
            <Field label="Nomor kontak"><input name="phone" defaultValue={editing?.phone || ""} className={inputClass} /></Field>
            <Field label="Status"><select name="isActive" defaultValue={String(editing?.isActive ?? true)} className={inputClass}><option value="true">Aktif</option><option value="false">Nonaktif</option></select></Field>
            <Field label="Alamat"><input name="address" defaultValue={editing?.address || ""} className={inputClass} /></Field>
          </div>
        </FormModal>
      ) : null}

      {assignmentOpen ? (
        <FormModal title="Tetapkan Mata Pelajaran & Kelas" onClose={() => setAssignmentOpen(false)} onSubmit={submitAssignment} busy={assignTeaching.isPending}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Guru *"><select required name="teacherId" defaultValue="" className={inputClass}><option value="" disabled>Pilih guru</option>{(data as TeacherRow[] | undefined)?.map(item => <option key={item.id} value={item.id}>{item.fullName}</option>)}</select></Field>
            <Field label="Mata pelajaran *"><select required name="subjectId" defaultValue="" className={inputClass}><option value="" disabled>Pilih mata pelajaran</option>{subjects?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
            <Field label="Kelas *"><select required name="classId" defaultValue="" className={inputClass}><option value="" disabled>Pilih kelas</option>{classes?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
            <Field label="Tahun ajaran *"><select required name="academicYearId" defaultValue="" className={inputClass}><option value="" disabled>Pilih tahun ajaran</option>{years?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          </div>
        </FormModal>
      ) : null}
    </div>
  );
}
