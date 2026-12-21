// שרת מדומה לבדיקות בלבד. מחקה את הנתיבים וההרשאות של backend/server.js,
// כדי שהבדיקות יעברו דרך הקוד האמיתי של ticketsApi.js ו-authService.js.
const COMPANY_A = 'aaaaaaaa-0000-4000-8000-000000000001'
const COMPANY_B = 'bbbbbbbb-0000-4000-8000-000000000002'

const USERS = [
  { id: 'u1', full_name: 'לקוח', email: 'customer@test.com', role: 'customer', company_id: null },
  { id: 'u2', full_name: 'נציג', email: 'agent@test.com', role: 'agent', company_id: COMPANY_A },
  { id: 'u3', full_name: 'מנהל', email: 'manager@test.com', role: 'manager', company_id: COMPANY_A }
]
const PASSWORD = 'demo1234'

const initialTickets = () => [
  {
    id: 't1',
    title: 'האינטרנט מתנתק כל ערב',
    description: 'מתנתק בערב',
    status: 'open',
    priority: 'high',
    company_id: COMPANY_A,
    customer_id: 'u1',
    reply: null
  },
  {
    id: 't2',
    title: 'הפסקת חשמל בבניין',
    description: 'אין חשמל',
    status: 'open',
    priority: 'high',
    company_id: COMPANY_B,
    customer_id: 'u1',
    reply: null
  }
]

let tickets = initialTickets()
export const resetFakeServer = () => (tickets = initialTickets())

// כניסה לבדיקות בלי לעבור במסך הכניסה. הטוקן הוא פשוט מזהה המשתמש
export function sessionFor(role) {
  const u = USERS.find((user) => user.role === role)
  return {
    id: u.id,
    name: u.full_name,
    email: u.email,
    role: u.role,
    companyId: u.company_id,
    token: u.id
  }
}

const reply = (status, body) => ({ status, ok: status < 400, json: async () => body })

function authorize(headers, roles) {
  const token = /^Bearer (\S+)$/.exec(headers?.Authorization || '')?.[1]
  const user = USERS.find((u) => u.id === token)
  if (!user) return { error: reply(401, { error: 'Login required' }) }
  if (!roles.includes(user.role)) return { error: reply(403, { error: 'Access denied' }) }
  return { user }
}

export async function fakeFetch(url, { method = 'GET', headers, body } = {}) {
  const data = body ? JSON.parse(body) : {}
  const route = `${method} ${url}`

  if (route === 'POST /api/login') {
    const user = USERS.find((u) => u.email === data.email?.toLowerCase())
    if (!user || data.password !== PASSWORD) return reply(401, { code: 'INVALID_CREDENTIALS' })
    return reply(200, { ...sessionFor(user.role) })
  }

  if (route === 'GET /api/users') {
    const { user, error } = authorize(headers, ['manager'])
    if (error) return error
    return reply(
      200,
      USERS.filter((u) => u.company_id === user.company_id).map(({ id, full_name, role }) => ({
        id,
        full_name,
        role
      }))
    )
  }

  if (route === 'GET /api/companies') {
    return reply(200, [
      { id: COMPANY_A, name: 'חברת תקשורת' },
      { id: COMPANY_B, name: 'חברת חשמל' }
    ])
  }

  if (route === 'POST /api/tickets/analyze') {
    const { error } = authorize(headers, ['customer'])
    if (error) return error
    const parts = data.text
      .split('.')
      .map((p) => p.trim())
      .filter(Boolean)
    return reply(
      200,
      parts.map((p) => ({
        title: p,
        description: p,
        priority: 'medium',
        company_id: p.includes('אינטרנט') ? COMPANY_A : p.includes('חשמל') ? COMPANY_B : ''
      }))
    )
  }

  if (route === 'POST /api/tickets') {
    const { user, error } = authorize(headers, ['customer'])
    if (error) return error
    const ticket = { ...data, id: `t${tickets.length + 1}`, status: 'open', customer_id: user.id }
    tickets.push(ticket)
    return reply(201, ticket)
  }

  if (route === 'GET /api/tickets') {
    const { user, error } = authorize(headers, ['customer', 'agent', 'manager'])
    if (error) return error
    return reply(
      200,
      tickets.filter((t) =>
        user.role === 'customer' ? t.customer_id === user.id : t.company_id === user.company_id
      )
    )
  }

  const patch = /^PATCH \/api\/tickets\/([^/]+)$/.exec(route)
  if (patch) {
    const { user, error } = authorize(headers, ['agent'])
    if (error) return error
    const ticket = tickets.find((t) => t.id === patch[1] && t.company_id === user.company_id)
    if (!ticket) return reply(404, { error: 'Ticket not found or access denied' })
    Object.assign(ticket, { status: data.status, reply: data.reply })
    return reply(200, { ...ticket })
  }

  return reply(404, { error: 'Not found' })
}
