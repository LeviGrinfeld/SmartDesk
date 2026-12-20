// נתוני דמה לפיתוח בלבד, עד שה-API של הפניות יהיה מוכן.
// כל פונקציה כאן מדמה קריאה אחת לשרת. כדי לעבור לשרת האמיתי מחליפים רק את הקובץ הזה.
// שמות השדות זהים לטבלת tickets בשרת. ai_draft ו-reply הם הנחה שצריך לאשר מול ה-Backend.

const STORAGE_KEY = 'mockTickets'
const PAUSE_MS = 300

const COMPANIES = [
  { id: 'c1', name: 'חברת תקשורת', keywords: ['אינטרנט', 'ראוטר', 'סלולר', 'קליטה', 'טלוויזיה'] },
  { id: 'c2', name: 'חברת חשמל', keywords: ['חשמל', 'מונה', 'הפסקת'] }
]

const INITIAL_TICKETS = [
  {
    id: 1,
    title: 'האינטרנט מתנתק כל ערב',
    description: 'מאז יום ראשון האינטרנט מתנתק בין 20:00 ל-22:00.',
    status: 'open',
    priority: 'high',
    company_id: 'c1',
    ai_draft: 'שלום, תודה שפנית אלינו. נבדוק את התקלה בקו ונחזור אליך בהקדם.',
    reply: ''
  },
  {
    id: 2,
    title: 'חיוב כפול בחשבונית',
    description: 'חויבתי פעמיים על חודש נובמבר.',
    status: 'in_progress',
    priority: 'medium',
    company_id: 'c1',
    ai_draft: 'שלום, תודה שפנית אלינו. אנחנו בודקים את החיוב ונעדכן אותך בתוצאה.',
    reply: ''
  },
  {
    id: 3,
    title: 'הפסקת חשמל בבניין',
    description: 'אין חשמל בחדר המדרגות.',
    status: 'open',
    priority: 'high',
    company_id: 'c2',
    ai_draft: 'שלום, קיבלנו את הדיווח ונשלח טכנאי.',
    reply: ''
  }
]

const pause = () => new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
const apiError = (status) => Object.assign(new Error(`HTTP ${status}`), { status })

function readTickets() {
  return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? INITIAL_TICKETS
}

function writeTickets(tickets) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tickets))
}

// מדמה את בדיקת ההרשאות של השרת: 401 = לא מחובר, 403 = אין הרשאה
function requireRole(role) {
  const user = JSON.parse(sessionStorage.getItem('currentUser'))
  if (!user) throw apiError(401)
  if (user.role !== role) throw apiError(403)
  return user
}

export async function listCompanies() {
  await pause()
  return COMPANIES.map(({ id, name }) => ({ id, name }))
}

// מדמה את מודל ה-AI: כל שורה או משפט הם בעיה נפרדת
export async function analyzeRequest(text) {
  await pause()
  requireRole('customer')
  return text
    .split(/[\n.!?]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 2)
    .map((part) => ({
      title: part.slice(0, 60),
      description: part,
      priority: part.includes('דחוף') ? 'high' : 'medium',
      company_id: COMPANIES.find((c) => c.keywords.some((word) => part.includes(word)))?.id ?? ''
    }))
}

export async function createTicket({ title, description, priority, company_id }) {
  await pause()
  requireRole('customer')
  const tickets = readTickets()
  const ticket = {
    id: Math.max(0, ...tickets.map((t) => t.id)) + 1,
    title,
    description,
    priority,
    company_id,
    status: 'open',
    ai_draft: `שלום, תודה שפנית אלינו בנושא "${title}". אנחנו בודקים את הפנייה ונחזור אליך בהקדם.`,
    reply: ''
  }
  writeTickets([...tickets, ticket])
  return ticket
}

// הנציג מקבל רק את הפניות של החברה שלו
export async function listTickets() {
  await pause()
  const user = requireRole('agent')
  return readTickets().filter((t) => t.company_id === user.companyId)
}

export async function updateTicket(id, { status, reply }) {
  await pause()
  const user = requireRole('agent')
  const tickets = readTickets()
  const ticket = tickets.find((t) => t.id === id)
  if (!ticket) throw apiError(404)
  if (ticket.company_id !== user.companyId) throw apiError(403)
  const updated = { ...ticket, status, reply }
  writeTickets(tickets.map((t) => (t.id === id ? updated : t)))
  return updated
}


// ==========================================
// Manager APIs (Levi - Tasks 1288, 1290)
// ==========================================

const MOCK_AGENTS = [
  { id: '2', name: 'דניאל כהן (נציג שירות)', role: 'agent', companyId: 'c1' },
  { id: '4', name: 'נועה לוי (נציגת תמיכה)', role: 'agent', companyId: 'c1' },
  { id: '5', name: 'רועי אברהם (נציג שטח)', role: 'agent', companyId: 'c2' },
  { id: '6', name: 'מיכל פרץ (נציגת מוקד)', role: 'agent', companyId: 'c2' }
]

// המנהל מקבל רק את הנציגים של החברה שלו
export async function listCompanyAgents() {
  await pause()
  const user = requireRole('manager')
  return MOCK_AGENTS.filter((a) => a.companyId === user.companyId)
}

// המנהל מקבל רק את הפניות של החברה שלו
export async function listManagerTickets() {
  await pause()
  const user = requireRole('manager')
  return readTickets().filter((t) => t.company_id === user.companyId)
}

// שמירת הקצאת פנייה לנציג (Task 1287)
export async function assignTicket(id, agentId) {
  await pause()
  const user = requireRole('manager')
  if (!agentId) throw apiError(400)

  const tickets = readTickets()
  const ticket = tickets.find((t) => t.id === id)
  if (!ticket) throw apiError(404)
  if (ticket.company_id !== user.companyId) throw apiError(403)

  const agent = MOCK_AGENTS.find((a) => a.id === agentId && a.companyId === user.companyId)
  if (!agent) throw apiError(403)

  const updated = {
    ...ticket,
    assigned_to: agent.id,
    assigned_name: agent.name,
    status: ticket.status === 'open' ? 'in_progress' : ticket.status
  }
  writeTickets(tickets.map((t) => (t.id === id ? updated : t)))
  return updated
}
