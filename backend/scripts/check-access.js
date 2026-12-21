// משימה 1577: בדיקה שהשרת האמיתי חוסם גישה (401/403/404) בין תפקידים וחברות.
// הרצה, כשהשרת רץ על פורט 3001:
//   node scripts/check-access.js
// הסיסמאות והאימיילים נקראים מ-backend/.env ולא נשמרים בקוד:
//   TEST_CUSTOMER_EMAIL, TEST_CUSTOMER_PASSWORD
//   TEST_AGENT_EMAIL,    TEST_AGENT_PASSWORD      (נציג בחברה א')
//   TEST_AGENT_B_EMAIL,  TEST_AGENT_B_PASSWORD    (נציג בחברה ב')
//   TEST_MANAGER_EMAIL,  TEST_MANAGER_PASSWORD    (מנהל בחברה א')
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })

const API = process.env.API_URL || 'http://localhost:3001/api'
let failed = 0

async function call(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    },
    body: body && JSON.stringify(body)
  })
  return { status: res.status, data: await res.json().catch(() => null) }
}

async function login(role) {
  const email = process.env[`TEST_${role}_EMAIL`]
  const password = process.env[`TEST_${role}_PASSWORD`]
  if (!email || !password) throw new Error(`חסרים TEST_${role}_EMAIL / TEST_${role}_PASSWORD ב-.env`)
  const { status, data } = await call('/login', { method: 'POST', body: { email, password } })
  if (status !== 200) throw new Error(`הכניסה של ${role} נכשלה (${status})`)
  return data
}

function expectStatus(name, actual, expected) {
  const ok = [].concat(expected).includes(actual)
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (קיבלנו ${actual}, ציפינו ${expected})`)
}

async function main() {
  const customer = await login('CUSTOMER')
  const agent = await login('AGENT')
  const agentB = await login('AGENT_B')
  const manager = await login('MANAGER')
  const fakeId = '00000000-0000-4000-8000-000000000000'

  if (agent.companyId === agentB.companyId) throw new Error('שני הנציגים באותה חברה. צריך נציג מחברה אחרת')

  console.log('\n-- בלי כניסה --')
  expectStatus('רשימת פניות בלי token', (await call('/tickets')).status, 401)
  expectStatus('token מזויף', (await call('/tickets', { token: 'fake' })).status, 401)
  expectStatus('יצירת פנייה בלי token', (await call('/tickets', { method: 'POST', body: {} })).status, 401)

  console.log('\n-- תפקיד לא נכון --')
  expectStatus('לקוח מעדכן פנייה', (await call(`/tickets/${fakeId}`, { token: customer.token, method: 'PATCH', body: { status: 'closed' } })).status, 403)
  expectStatus('נציג יוצר פנייה', (await call('/tickets', { token: agent.token, method: 'POST', body: {} })).status, 403)
  expectStatus('נציג רואה משתמשים', (await call('/users', { token: agent.token })).status, 403)
  expectStatus('לקוח מקצה פנייה', (await call(`/tickets/${fakeId}/assign`, { token: customer.token, method: 'PATCH', body: {} })).status, 403)

  console.log('\n-- בין חברות --')
  const listA = await call('/tickets', { token: agent.token })
  const listB = await call('/tickets', { token: agentB.token })
  const leakA = listA.data.filter((t) => t.company_id !== agent.companyId).length
  expectStatus('נציג א\' רואה רק פניות של חברה א\'', leakA, 0)
  const leakB = listB.data.filter((t) => t.company_id !== agentB.companyId).length
  expectStatus('נציג ב\' רואה רק פניות של חברה ב\'', leakB, 0)

  const ticketB = listB.data[0]
  if (!ticketB) {
    console.log('SKIP  אין פנייה בחברה ב\'. צור פנייה לחברה ב\' כלקוח והרץ שוב')
  } else {
    expectStatus('נציג א\' קורא פנייה של חברה ב\'', (await call(`/tickets/${ticketB.id}`, { token: agent.token })).status, [403, 404])
    expectStatus('נציג א\' מעדכן פנייה של חברה ב\'', (await call(`/tickets/${ticketB.id}`, { token: agent.token, method: 'PATCH', body: { status: ticketB.status } })).status, [403, 404])
    expectStatus('מנהל א\' מקצה פנייה של חברה ב\'', (await call(`/tickets/${ticketB.id}/assign`, { token: manager.token, method: 'PATCH', body: { agent_id: agent.id } })).status, [403, 404])
  }
  const usersA = await call('/users', { token: manager.token })
  expectStatus('מנהל רואה רק משתמשים מהחברה שלו', usersA.data.some((u) => u.id === agentB.id) ? 1 : 0, 0)

  console.log(failed ? `\n${failed} בדיקות נכשלו` : '\nכל הבדיקות עברו')
  process.exitCode = failed ? 1 : 0
}

main().catch((e) => {
  console.error('שגיאה:', e.message)
  process.exitCode = 1
})
