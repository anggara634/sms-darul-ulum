export type StudentWithClass = { classId: number | null };

/** Mengembalikan siswa dalam satu kelas; tanpa kelas terpilih tidak ada opsi siswa yang ditampilkan. */
export function studentsForClass<T extends StudentWithClass>(students: T[] | undefined, classId: number | "") {
  if (classId === "") return [];
  return (students ?? []).filter(student => student.classId === classId);
}
