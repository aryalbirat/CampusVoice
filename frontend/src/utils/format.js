const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export const caseDate = (value) => value ? date.format(new Date(value)) : "—";
export const caseTime = (value) => value ? dateTime.format(new Date(value)) : "—";
export const statusName = (value) => value.replaceAll("_", " ").replace(/^./, (initial) => initial.toUpperCase());
export const isOpen = (status) => ["pending", "acknowledged", "in_progress"].includes(status);
