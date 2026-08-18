import { EmptyState, Field, inputClass, LoadingRows, PageLead } from "@/components/SchoolPrimitives";
import { trpc } from "@/lib/trpc";
import { Save, UserRound } from "lucide-react";
import { toast } from "sonner";
import type { FormEvent } from "react";

export default function TeacherProfilePage() {
  const utils = trpc.useUtils();
  const { data: profile, isLoading, error } = trpc.profile.get.useQuery();
  const update = trpc.profile.update.useMutation({
    onSuccess: () => { utils.profile.get.invalidate(); toast.success("Profil pribadi berhasil diperbarui."); },
    onError: mutationError => toast.error(mutationError.message),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update.mutate({
      email: String(form.get("email") || "").trim() || null,
      phone: String(form.get("phone") || "").trim() || null,
      address: String(form.get("address") || "").trim() || null,
    });
  }

  return <div className="mx-auto max-w-[1040px] motion-enter">
    <PageLead label="Akun Pengguna" title="Profil Saya" description="Tinjau identitas guru dan perbarui informasi kontak yang digunakan oleh administrasi sekolah." />
    {isLoading ? <LoadingRows /> : error || !profile ? <EmptyState title="Profil belum terhubung" description="Akun ini belum dihubungkan ke data Guru. Hubungi Administrator untuk menautkan akun dan identitas guru Anda." /> : <section className="grid gap-7 lg:grid-cols-[.84fr_1.16fr]">
      <aside className="border border-[#D5CCBD] bg-[#17372F] p-7 text-[#FAF6ED]">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#D6C083] bg-[#E8D6A6] text-[#17372F]"><UserRound size={25}/></div>
        <p className="eyebrow mt-8 text-[#D6C083]">Identitas Guru</p>
        <h2 className="font-display mt-2 text-3xl leading-tight">{profile.fullName}</h2>
        <dl className="mt-8 space-y-4 border-t border-[#5D766C] pt-5 text-sm"><div><dt className="text-[9px] font-semibold uppercase tracking-[.14em] text-[#B8C5AE]">NIP</dt><dd className="mt-1 font-mono text-[#FAF6ED]">{profile.nip}</dd></div><div><dt className="text-[9px] font-semibold uppercase tracking-[.14em] text-[#B8C5AE]">Status</dt><dd className="mt-1">{profile.isActive ? "Aktif" : "Tidak aktif"}</dd></div></dl>
        <p className="mt-8 border-t border-[#5D766C] pt-5 text-xs leading-5 text-[#B8C5AE]">NIP dan nama lengkap dikelola Administrator agar arsip penugasan sekolah tetap konsisten.</p>
      </aside>
      <form onSubmit={submit} className="border border-[#D5CCBD] bg-[#FCFAF5] p-6 sm:p-8">
        <div className="border-b border-[#DED5C8] pb-5"><p className="eyebrow text-[#9B7A37]">Informasi Kontak</p><p className="mt-2 text-sm leading-6 text-[#637069]">Perbarui informasi yang dapat dihubungi oleh sekolah. Perubahan disimpan pada profil Anda sendiri.</p></div>
        <div className="mt-7 grid gap-5"><Field label="Alamat email"><input name="email" type="email" defaultValue={profile.email || ""} placeholder="nama@contoh.id" className={inputClass}/></Field><Field label="Nomor telepon"><input name="phone" inputMode="tel" maxLength={30} defaultValue={profile.phone || ""} placeholder="08xxxxxxxxxx" className={inputClass}/></Field><Field label="Alamat"><textarea name="address" rows={5} maxLength={2000} defaultValue={profile.address || ""} placeholder="Masukkan alamat domisili" className={inputClass}/></Field></div>
        <div className="mt-8 flex justify-end border-t border-[#DED5C8] pt-5"><button disabled={update.isPending} className="inline-flex items-center gap-2 bg-[#17372F] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.13em] text-[#FAF6ED] transition-colors hover:bg-[#21483E] disabled:cursor-not-allowed disabled:opacity-60"><Save size={15}/>{update.isPending ? "Menyimpan…" : "Simpan Perubahan"}</button></div>
      </form>
    </section>}
  </div>;
}
