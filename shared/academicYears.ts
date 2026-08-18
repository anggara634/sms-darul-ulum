export type AcademicYearSeed = {
  name: string;
  startDate: Date;
  endDate: Date;
};

/** Membentuk tahun ajaran Juli–Juni sejak 2024 untuk pilihan formulir sekolah. */
export function buildAcademicYearRange(lastStartYear: number, firstStartYear = 2024): AcademicYearSeed[] {
  const endYear = Math.max(firstStartYear, lastStartYear);
  return Array.from({ length: endYear - firstStartYear + 1 }, (_, index) => {
    const startYear = firstStartYear + index;
    return {
      name: `${startYear}/${startYear + 1}`,
      startDate: new Date(Date.UTC(startYear, 6, 1)),
      endDate: new Date(Date.UTC(startYear + 1, 5, 30)),
    };
  });
}

/** Memastikan pilihan selalu mencakup lima tahun ajaran sesudah tahun kalender berjalan. */
export function academicYearHorizon(now = new Date()) {
  return Math.max(2024, now.getUTCFullYear() + 5);
}
