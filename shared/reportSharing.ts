export function normalizeIndonesianWhatsAppNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return null;
}

export function buildReportWhatsAppUrl(input: { phone: string; studentName: string; className: string; academicYearName: string; semester: "ganjil" | "genap" }) {
  const phone = normalizeIndonesianWhatsAppNumber(input.phone);
  if (!phone) return null;
  const message = `Assalamu'alaikum, Bapak/Ibu. Rapor ${input.studentName} kelas ${input.className} untuk Semester ${input.semester === "ganjil" ? "Ganjil" : "Genap"} Tahun Ajaran ${input.academicYearName} telah disiapkan oleh SDIT Tahfizhul Qur'an Darul Ulum. Mohon lihat lampiran rapor PDF yang akan dikirimkan.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
