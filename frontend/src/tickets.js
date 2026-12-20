export const STATUS_LABELS = {
  open: 'פתוחה',
  in_progress: 'בטיפול',
  closed: 'סגורה'
}

export const PRIORITY_LABELS = {
  low: 'נמוכה',
  medium: 'רגילה',
  high: 'דחופה'
}

export const MAX_REQUEST_LENGTH = 2000

export function validateRequest(text) {
  const length = text.trim().length
  if (length < 10) return 'יש לתאר את הבעיה בלפחות 10 תווים'
  if (length > MAX_REQUEST_LENGTH) return `הטקסט ארוך מדי. אפשר עד ${MAX_REQUEST_LENGTH} תווים`
  return ''
}

export function validateIssue({ title, description, company_id }) {
  if (!title.trim()) return 'יש להזין כותרת'
  if (!description.trim()) return 'יש להזין תיאור'
  if (!company_id) return 'יש לבחור חברה'
  return ''
}
