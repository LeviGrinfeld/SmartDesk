const MESSAGES = {
  INVALID_CREDENTIALS: 'האימייל או הסיסמה שגויים',
  UNKNOWN_ROLE: 'לא הוגדר תפקיד למשתמש. פנה למנהל המערכת'
}

export const messageFor = (error) => MESSAGES[error?.code] ?? 'לא הצלחנו להתחבר. נסה שוב בעוד רגע'

// בדיקת השדות לפני השליחה לשרת. אובייקט ריק = הכול תקין
export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'יש להזין אימייל'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'כתובת האימייל לא תקינה'
  if (!password) errors.password = 'יש להזין סיסמה'
  return errors
}
