type LearningRecord = {
  id: string;
  data: { status: string; start: string };
};

const active = (record: LearningRecord) => ["watching", "in-progress"].includes(record.data.status);

/** Keep recent ongoing work first and tuck older notes into one disclosure. */
export function groupLearningRecords<T extends LearningRecord>(records: readonly T[]) {
  const items = [...records].sort(
    (a, b) =>
      Number(active(b)) - Number(active(a)) ||
      b.data.start.localeCompare(a.data.start) ||
      a.id.localeCompare(b.id),
  );
  return { items, latest: items.slice(0, 5), older: items.slice(5) };
}
