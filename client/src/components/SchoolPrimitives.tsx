import { AlertCircle, Plus, X } from "lucide-react";
import { type FormEvent, type ReactNode } from "react";

export function PageLead({ label, title, description, action }: { label: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 border-b border-[#C9BEAF] pb-6 sm:flex-row sm:items-end"><div><p className="eyebrow text-[#A46C2B]">{label}</p><h1 className="font-display mt-2 text-4xl leading-none text-[#17372F] sm:text-5xl">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#667068]">{description}</p></div>{action}</div>;
}

export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="inline-flex shrink-0 items-center justify-center gap-2 bg-[#17372F] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#FAF6ED] transition duration-150 hover:bg-[#21483E] active:scale-[.98]"><Plus size={15}/>{children}</button>;
}

export function LoadingRows() { return <div className="py-14 text-center text-sm text-[#6D776F]">Memuat data…</div>; }
export function EmptyState({ title, description }: { title: string; description: string }) { return <div className="py-14 text-center"><p className="font-display text-2xl text-[#17372F]">{title}</p><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#6D776F]">{description}</p></div>; }

export function RestrictedState() { return <div className="border border-[#D3C7B5] bg-[#FCFAF5] px-6 py-14 text-center"><AlertCircle className="mx-auto text-[#A46C2B]" size={28}/><h2 className="font-display mt-4 text-3xl text-[#17372F]">Akses dibatasi</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#6D776F]">Modul ini dikelola oleh Administrator. Akun guru hanya dapat menggunakan ruang RPM, Nilai Akademis, dan Nilai Tahfidz pada kelas penugasannya.</p></div>; }

export function FormModal({ title, children, onClose, onSubmit, busy = false, submitLabel = "Simpan", busyLabel = "Menyimpan…" }: { title: string; children: ReactNode; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; busy?: boolean; submitLabel?: string; busyLabel?: string }) {
  return <div className="fixed inset-0 z-[80] flex items-end bg-[#10261F]/45 p-0 sm:items-center sm:justify-center sm:p-6"><form onSubmit={onSubmit} className="max-h-[92vh] w-full overflow-y-auto bg-[#FCFAF5] shadow-2xl sm:max-w-2xl"><div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D5CCBD] bg-[#FCFAF5] px-6 py-5"><h2 className="font-display text-2xl text-[#17372F]">{title}</h2><button type="button" onClick={onClose} className="p-1 text-[#6B746D] hover:text-[#17372F]" aria-label="Tutup formulir"><X size={21}/></button></div><div className="p-6">{children}</div><div className="sticky bottom-0 flex justify-end gap-3 border-t border-[#D5CCBD] bg-[#FCFAF5] px-6 py-4"><button type="button" onClick={onClose} className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[.13em] text-[#657068]">Batal</button><button disabled={busy} className="bg-[#17372F] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.13em] text-[#FAF6ED] disabled:opacity-60">{busy ? busyLabel : submitLabel}</button></div></form></div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block"><span className="eyebrow mb-2 block text-[8px] text-[#68736B]">{label}</span>{children}</label>; }
export const inputClass = "w-full border border-[#CFC5B7] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#263B33] outline-none transition focus:border-[#C68B43] focus:ring-1 focus:ring-[#C68B43]";

export function TableFrame({ children }: { children: ReactNode }) { return <div className="overflow-x-auto border border-[#D5CCBD] bg-[#FCFAF5] shadow-[0_8px_25px_rgba(43,46,35,.04)]"><table className="w-full min-w-[700px] text-left">{children}</table></div>; }
export function TableHead({ children }: { children: ReactNode }) { return <thead className="border-b border-[#D5CCBD] bg-[#EDE7DC] text-[9px] uppercase tracking-[.13em] text-[#6C7169]">{children}</thead>; }
export function RowActions({ onEdit, onDelete }: { onEdit?: () => void; onDelete?: () => void }) { return <div className="flex justify-end gap-3 text-[10px] font-semibold uppercase tracking-[.1em]">{onEdit && <button onClick={onEdit} className="text-[#17372F] hover:text-[#A46C2B]">Ubah</button>}{onDelete && <button onClick={onDelete} className="text-[#A53D35] hover:underline">Hapus</button>}</div>; }
