// נתוני דמה לפיתוח בלבד. כשהשרת מוכן מחליפים רק את הפונקציה login,
// וכל שאר המסכים ממשיכים לעבוד בלי שינוי.
const MOCK_PASSWORD = 'demo1234'
const MOCK_USERS = [
  { id: '1', name: 'לקוח לדוגמה', email: 'customer@test.com', role: 'customer', companyId: 'c1' },
  { id: '2', name: 'נציג לדוגמה', email: 'agent@test.com', role: 'agent', companyId: 'c1' },
  { id: '3', name: 'מנהל חברת תקשורת', email: 'manager@test.com', role: 'manager', companyId: 'c1' },
  { id: '4', name: 'מנהל חברת חשמל', email: 'manager2@test.com', role: 'manager', companyId: 'c2' }
]

// מחזיר { id, name, email, role, companyId } או זורק שגיאה עם code
export async function login(email, password) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  const user = MOCK_USERS.find((u) => u.email === email.toLowerCase())
  if (!user || password !== MOCK_PASSWORD) {
    throw Object.assign(new Error('Invalid credentials'), { code: 'INVALID_CREDENTIALS' })
  }
  return user
}

