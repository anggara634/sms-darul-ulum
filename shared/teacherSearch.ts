export type SearchableTeacher = { fullName: string; nip: string };

export function matchesTeacherSearch(teacher: SearchableTeacher, query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  return !normalizedQuery || teacher.fullName.toLowerCase().includes(normalizedQuery) || teacher.nip.toLowerCase().includes(normalizedQuery);
}
