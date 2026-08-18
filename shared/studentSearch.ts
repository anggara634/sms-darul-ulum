export type SearchableStudent = { nis: string; nik?: string | null; fullName: string };

/** Menyaring siswa berdasarkan nama, NIS, atau NIK secara tidak peka huruf besar/kecil. */
export function filterStudentsByIdentity<T extends SearchableStudent>(students: T[], term: string): T[] {
  const query = term.trim().toLocaleLowerCase("id-ID");
  if (!query) return students;
  return students.filter(student => [student.fullName, student.nis, student.nik ?? ""].some(value => value.toLocaleLowerCase("id-ID").includes(query)));
}
