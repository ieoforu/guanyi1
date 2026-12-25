const validIds = value => Array.isArray(value) &&
  value.every(id => Number.isInteger(id) && id >= 1 && id <= 64);
const plainObject = value => value && typeof value === 'object' && !Array.isArray(value);

function validRecord(record) {
  return plainObject(record) && Number.isFinite(record.id) &&
    Array.isArray(record.values) && record.values.length === 6 &&
    record.values.every(value => [6, 7, 8, 9].includes(value)) &&
    typeof record.date === 'string' && typeof record.question === 'string' &&
    record.method !== 'liuyao';
}

export function mergeStudyBackup(current, backup) {
  if (!plainObject(backup) || backup.version !== 1 || !validIds(backup.saved) ||
      !validIds(backup.learned) || !plainObject(backup.notes) || !Array.isArray(backup.records)) {
    throw new Error('备份格式不正确');
  }
  const notes = {...current.notes};
  const times = {...current.times};
  // Dates are optional in v1. An undated older backup should never appear
  // as a new reading on the day it was imported.
  function restoreDate(key, replace = false) {
    const value = backup.times?.[key];
    if (Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000) {
      if (replace || !times[key] || value > times[key]) times[key] = value;
    } else if (replace) delete times[key];
  }
  for (const kind of ['saved', 'learned']) {
    for (const id of new Set(backup[kind])) restoreDate(kind + '.' + id);
  }
  for (const [key, value] of Object.entries(backup.notes)) {
    if (!/^(?:[1-9]|[1-5]\d|6[0-4])$/.test(key) || typeof value !== 'string') continue;
    if (value.trim()) restoreDate('notes.' + key, value !== notes[key]);
    else delete times['notes.' + key];
    notes[key] = value;
  }
  const records = new Map();
  for (const record of current.records) {
    if (record && !records.has(record.id)) records.set(record.id, record);
  }
  for (const record of backup.records) {
    if (validRecord(record) && !records.has(record.id)) records.set(record.id, record);
  }
  return {
    saved: [...new Set([...current.saved, ...backup.saved])],
    learned: [...new Set([...current.learned, ...backup.learned])],
    notes,
    times,
    records: [...records.values()].sort((a,b) => b.id - a.id).slice(0,200),
  };
}
