// משימה 1577: בדיקה שהשרת האמיתי חוסם גישה (401/403/404) בין תפקידים וחברות.
// הרצה, כשהשרת רץ על פורט 3001:
//   node scripts/check-access.js
// הסיסמאות והאימיילים נקראים מ-backend/.env ולא נשמרים בקוד:
//   TEST_CUSTOMER_EMAIL, TEST_CUSTOMER_PASSWORD
//   TEST_AGENT_EMAIL,    TEST_AGENT_PASSWORD      (נציג בחברה א')
//   TEST_MANAGER_EMAIL,  TEST_MANAGER_PASSWORD    (מנהל בחברה א')
// הבדיקה בין חברות: הלקוח פותח פנייה לחברה אחרת (ב'), ובודקים שהנציג והמנהל של א' לא מגיעים אליה.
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
  const manager = await login('MANAGER')
  const fakeId = '00000000-0000-4000-8000-000000000000'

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
  const companies = (await call('/companies')).data || []
  const otherCompany = companies.find((c) => c.id !== agent.companyId)
  if (!otherCompany) throw new Error('יש רק חברה אחת ב-DB. צריך לפחות שתי חברות לבדיקה')

  const created = await call('/tickets', {
    token: customer.token,
    method: 'POST',
    body: {
      title: 'בדיקת הרשאות 1577',
      description: 'פנייה שנוצרה אוטומטית לבדיקת חסימה בין חברות',
      priority: 'low',
      company_id: otherCompany.id
    }
  })
  expectStatus(`לקוח יוצר פנייה לחברה אחרת (${otherCompany.name})`, created.status, 201)
  const ticketB = created.data

  const listA = await call('/tickets', { token: agent.token })
  expectStatus('נציג א\' רואה רק פניות של חברה א\'', listA.data.filter((t) => t.company_id !== agent.companyId).length, 0)
  const listM = await call('/tickets', { token: manager.token })
  expectStatus('מנהל א\' רואה רק פניות של חברה א\'', listM.data.filter((t) => t.company_id !== manager.companyId).length, 0)

  if (ticketB?.id) {
    expectStatus('נציג א\' קורא פנייה של חברה אחרת', (await call(`/tickets/${ticketB.id}`, { token: agent.token })).status, [403, 404])
    expectStatus('נציג א\' מעדכן פנייה של חברה אחרת', (await call(`/tickets/${ticketB.id}`, { token: agent.token, method: 'PATCH', body: { status: 'closed', reply: 'x' } })).status, [403, 404])
    expectStatus('מנהל א\' מקצה פנייה של חברה אחרת', (await call(`/tickets/${ticketB.id}/assign`, { token: manager.token, method: 'PATCH', body: { agent_id: agent.id } })).status, [403, 404])
    expectStatus('הלקוח עדיין רואה את הפנייה שלו', (await call(`/tickets/${ticketB.id}`, { token: customer.token })).status, 200)
  }

  console.log(failed ? `\n${failed} בדיקות נכשלו` : '\nכל הבדיקות עברו')
  process.exitCode = failed ? 1 : 0
}

main().catch((e) => {
  console.error('שגיאה:', e.message)
  process.exitCode = 1
})
