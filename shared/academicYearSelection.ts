export type AcademicYearOption = { id: number };

/** Memindahkan tahun ajaran aktif ke posisi awal tanpa mengubah daftar sumbernya. */
export function prioritizeAcademicYear<T extends AcademicYearOption>(years: T[] | undefined, activeAcademicYearId: number | null): T[] | undefined {
  if (!years || !activeAcademicYearId) return years;
  return [...years].sort((left, right) => Number(right.id === activeAcademicYearId) - Number(left.id === activeAcademicYearId));
}
