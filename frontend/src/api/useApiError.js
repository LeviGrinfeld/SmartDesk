import { useAuth } from '../auth/AuthContext.jsx'

const MESSAGES = {
  403: 'אין לך הרשאה לבצע את הפעולה הזו',
  404: 'הפנייה לא נמצאה. ייתכן שהיא נמחקה'
}

// מחזיר פונקציה שהופכת שגיאת שרת להודעה למשתמש.
// 401 = ההתחברות כבר לא בתוקף, ולכן מנתקים וחוזרים למסך הכניסה
export function useApiError() {
  const { expireSession } = useAuth()
  return (error, fallback) => {
    if (error?.status === 401) expireSession()
    return MESSAGES[error?.status] ?? fallback
  }
}
