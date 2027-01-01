// Dữ liệu cũ có thể chỉ có ngày nộp bài hoặc chưa từng được ghi thời gian.
// Với bản ghi thiếu thông tin, dùng thời điểm nhập dữ liệu, không dùng năm lịch sử.
export function withTimestamps(row, importedAt) {
  const valid = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
  const createdAt = [row.createdAt, row.submittedAt, row.updatedAt, importedAt].find(valid);
  const updatedAt = valid(row.updatedAt) && Date.parse(row.updatedAt) >= Date.parse(createdAt)
    ? row.updatedAt : createdAt;
  return { ...row, createdAt, updatedAt };
}

export function stampCollections(data, importedAt = new Date().toISOString()) {
  for (const rows of Object.values(data)) {
    if (Array.isArray(rows)) for (let i = 0; i < rows.length; i++)
      rows[i] = withTimestamps(rows[i], importedAt);
  }
  return data;
}
