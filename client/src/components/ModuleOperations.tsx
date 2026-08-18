import { trpc } from "@/lib/trpc";
import * as XLSX from "xlsx";
import { Download, FileUp, Printer } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

export type DocumentModule = "students" | "classes" | "teachers" | "rpm" | "academic" | "tahfidz" | "ledger" | "reports";
type Column<T> = { label: string; value: (row: T) => string | number | null | undefined };
type DocumentRow = { id: number; title: string; fileName: string; fileUrl: string; createdAt: Date; uploaderName: string | null };

function toBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Berkas tidak dapat dibaca."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.readAsDataURL(file);
  });
}

export function ModuleActions<T>({ title, fileName, rows, columns }: { title: string; fileName: string; rows: T[]; columns: Column<T>[] }) {
  const exportExcel = () => {
    const sheet = XLSX.utils.aoa_to_sheet([[title], [], columns.map(column => column.label), ...rows.map(row => columns.map(column => column.value(row) ?? ""))]);
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Data");
    XLSX.writeFile(book, `${fileName}.xlsx`);
    toast.success("Berkas Excel sedang diunduh.");
  };
  return <div className="flex flex-wrap items-center gap-2 print:hidden"><button type="button" onClick={exportExcel} className="inline-flex items-center gap-2 border border-[#B6C9BA] bg-[#F7FAF5] px-3 py-2 text-xs font-semibold text-[#205538]"><Download size={14}/> Ekspor Excel</button><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 border border-[#CFC5B7] bg-[#FCFAF5] px-3 py-2 text-xs font-semibold text-[#3B4B42]"><Printer size={14}/> Cetak</button></div>;
}

export function ModuleDocumentPanel({ module, label }: { module: DocumentModule; label: string }) {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.documents.list.useQuery({ module });
  const upload = trpc.documents.upload.useMutation({ onSuccess: () => { utils.documents.list.invalidate({ module }); toast.success("Lampiran berhasil diunggah."); } });
  const [title, setTitle] = useState(""); const [file, setFile] = useState<File | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { toast.error("Pilih berkas yang akan diunggah."); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Ukuran lampiran maksimal 5 MB."); return; }
    try {
      await upload.mutateAsync({ module, title: title || file.name, file: { fileName: file.name, contentType: file.type as "application/pdf", base64: await toBase64(file) } });
      setTitle(""); setFile(null); event.currentTarget.reset();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Lampiran gagal diunggah."); }
  }
  return <details className="mt-6 border-t border-[#C9BEAF] pt-4 print:hidden"><summary className="cursor-pointer text-sm font-semibold text-[#203A31]">Lampiran {label}</summary><p className="mt-1 text-xs text-[#66736B]">Unggah PDF, Word, Excel, CSV, PNG, atau JPG hingga 5 MB. Dokumen ini hanya dikelola Administrator.</p><form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-3"><label className="grid gap-1 text-xs font-medium text-[#43554B]">Judul dokumen<input value={title} onChange={event => setTitle(event.target.value)} placeholder="Contoh: SK Penetapan" className="h-9 min-w-[220px] border border-[#CFC5B7] bg-[#FFFEFA] px-3 text-sm"/></label><label className="grid gap-1 text-xs font-medium text-[#43554B]">Berkas<input required type="file" accept=".pdf,.doc,.docx,.xlsx,.xls,.csv,.png,.jpg,.jpeg" onChange={event => setFile(event.target.files?.[0] || null)} className="h-9 max-w-[250px] text-xs"/></label><button disabled={upload.isPending} type="submit" className="inline-flex h-9 items-center gap-2 bg-[#17372F] px-3 text-xs font-semibold text-white disabled:opacity-60"><FileUp size={14}/>{upload.isPending ? "Mengunggah…" : "Unggah"}</button></form>{isLoading ? <p className="mt-3 text-xs text-[#66736B]">Memuat lampiran…</p> : data?.length ? <ul className="mt-3 space-y-1 text-xs">{(data as DocumentRow[]).slice(0, 5).map(item => <li key={item.id}><a href={item.fileUrl} target="_blank" rel="noreferrer" className="font-medium text-[#205538] underline">{item.title}</a><span className="text-[#66736B]"> · {item.fileName} · {new Date(item.createdAt).toLocaleDateString("id-ID")}</span></li>)}</ul> : <p className="mt-3 text-xs text-[#66736B]">Belum ada lampiran untuk modul ini.</p>}</details>;
}
