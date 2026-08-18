export type SearchableStudent = { nis: string; nisn?: string | null; nik?: string | null; fullName: string };

/** Menyaring siswa berdasarkan nama, NIS, NISN, atau NIK secara tidak peka huruf besar/kecil. */
export function filterStudentsByIdentity<T extends SearchableStudent>(students: T[], term: string): T[] {
  const query = term.trim().toLocaleLowerCase("id-ID");
  if (!query) return students;
  return students.filter(student => [student.fullName, student.nis, student.nisn ?? "", student.nik ?? ""].some(value => value.toLocaleLowerCase("id-ID").includes(query)));
}
