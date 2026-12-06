const profileKey = (userId) => `campusvoice-study:${userId}`;

export function readStudyFields(fields) {
  return {
    programme: fields.get("programme") || null,
    semester: fields.get("semester") ? Number(fields.get("semester")) : null,
    academic_year: fields.get("academic_year") ? Number(fields.get("academic_year")) : null,
  };
}

export function readTabProfile(userId) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(profileKey(userId)));
    if (saved && Object.values(saved).some(Boolean)) {
      return { programme: saved.programme, semester: saved.semester, academic_year: saved.year };
    }
  } catch {
    return null;
  }
  return null;
}

export function clearTabProfile(userId) {
  try {
    sessionStorage.removeItem(profileKey(userId));
  } catch { /* The server profile is already saved. */ }
}
