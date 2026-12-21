import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import * as api from './api/ticketsApi.js'
import App from './App.jsx'
import { sessionFor } from './test/fakeServer.js'

vi.mock('./api/ticketsApi.js', async (original) => {
  const real = await original()
  return Object.fromEntries(Object.entries(real).map(([name, fn]) => [name, vi.fn(fn)]))
})

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

const loginAs = (role) => sessionStorage.setItem('currentUser', JSON.stringify(sessionFor(role)))
const httpError = (status) => Object.assign(new Error(), { status })

function open(role) {
  loginAs(role)
  render(
    <MemoryRouter initialEntries={[`/${role}`]}>
      <App />
    </MemoryRouter>
  )
}

async function analyze(text) {
  fireEvent.change(screen.getByLabelText('מה קרה?'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'המשך' }))
  await screen.findByRole('heading', { name: 'בדוק ואשר את הפניות' })
}

const TWO_ISSUES = 'האינטרנט לא עובד דחוף. יש הפסקת חשמל'

test('לקוח: טקסט קצר לא נשלח למודל', () => {
  open('customer')
  fireEvent.click(screen.getByRole('button', { name: 'המשך' }))
  expect(screen.getByRole('alert').textContent).toContain('לפחות 10 תווים')
  expect(api.analyzeRequest).not.toHaveBeenCalled()
})

test('לקוח: נוצרות רק הבעיות שאושרו', async () => {
  open('customer')
  await analyze(TWO_ISSUES)
  const second = screen.getByRole('region', { name: 'בעיה 2' })
  fireEvent.click(within(second).getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'יצירת פניות (1)' }))
  await screen.findByRole('heading', { name: 'הפניות נשלחו' })
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
})

test('לקוח: חובה לבחור חברה אם ה-AI לא זיהה', async () => {
  open('customer')
  await analyze('משהו כללי לא עובד לי')
  fireEvent.click(screen.getByRole('button', { name: 'יצירת פניות (1)' }))
  expect(screen.getByText('יש לבחור חברה')).toBeTruthy()
})

test('לקוח: כשל חלקי, ניסיון חוזר לא יוצר כפילות', async () => {
  open('customer')
  await analyze(TWO_ISSUES)
  api.createTicket.mockClear()
  const real = api.createTicket.getMockImplementation()
  api.createTicket.mockImplementationOnce(real).mockRejectedValueOnce(httpError(500))
  fireEvent.click(screen.getByRole('button', { name: 'יצירת פניות (2)' }))
  fireEvent.click(await screen.findByRole('button', { name: 'יצירת פניות (1)' }))
  await screen.findByRole('heading', { name: 'הפניות נשלחו' }, { timeout: 3000 })
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(api.createTicket).toHaveBeenCalledTimes(3)
})

test('לקוח: כשל בניתוח שומר את הטקסט', async () => {
  open('customer')
  api.analyzeRequest.mockRejectedValueOnce(httpError(500))
  fireEvent.change(screen.getByLabelText('מה קרה?'), { target: { value: TWO_ISSUES } })
  fireEvent.click(screen.getByRole('button', { name: 'המשך' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText('מה קרה?').value).toBe(TWO_ISSUES)
})

test('נציג: רואה רק את החברה שלו, שומר וסוגר', async () => {
  open('agent')
  fireEvent.click(await screen.findByRole('button', { name: /האינטרנט מתנתק/ }))
  expect(screen.queryByText('הפסקת חשמל בבניין')).toBeNull()
  fireEvent.change(screen.getByLabelText('תשובה ללקוח'), { target: { value: 'טופל, תודה' } })
  fireEvent.click(screen.getByRole('button', { name: 'שמירת התשובה וסגירה' }))
  await screen.findByRole('status')
  expect(screen.getByRole('button', { name: /האינטרנט מתנתק/ }).textContent).toContain('סגורה')
})

test('נציג: אי אפשר לסגור בלי תשובה', async () => {
  open('agent')
  fireEvent.click(await screen.findByRole('button', { name: /האינטרנט מתנתק/ }))
  fireEvent.change(screen.getByLabelText('תשובה ללקוח'), { target: { value: ' ' } })
  fireEvent.click(screen.getByRole('button', { name: 'שמירת התשובה וסגירה' }))
  expect(screen.getByRole('alert').textContent).toContain('בלי תשובה')
})

test('403: מוצגת הודעה והסטטוס חוזר לקודם', async () => {
  open('agent')
  fireEvent.click(await screen.findByRole('button', { name: /האינטרנט מתנתק/ }))
  api.updateTicket.mockRejectedValueOnce(httpError(403))
  fireEvent.change(screen.getByLabelText('סטטוס'), { target: { value: 'in_progress' } })
  fireEvent.click(screen.getByRole('button', { name: 'שמירה' }))
  expect((await screen.findByRole('alert')).textContent).toContain('אין לך הרשאה')
  expect(screen.getByLabelText('סטטוס').value).toBe('open')
})

test('401: חוזרים למסך הכניסה עם הסבר', async () => {
  api.listTickets.mockRejectedValueOnce(httpError(401))
  open('agent')
  await screen.findByRole('heading', { name: 'כניסה למערכת' })
  expect(screen.getByText(/פג תוקף ההתחברות/)).toBeTruthy()
})

test('1577: בלי כניסה מתקבל 401', async () => {
  await expect(api.listTickets()).rejects.toMatchObject({ status: 401 })
})

test('1577: לקוח לא יכול לעדכן פנייה (403)', async () => {
  loginAs('customer')
  await expect(api.updateTicket('t1', { status: 'closed', reply: 'x' })).rejects.toMatchObject({
    status: 403
  })
})

test('1577: נציג לא יכול לעדכן פנייה של חברה אחרת', async () => {
  loginAs('agent')
  await expect(api.updateTicket('t2', { status: 'closed', reply: 'x' })).rejects.toMatchObject({
    status: 404
  })
})

test('הטוקן נשלח לשרת בכל בקשה', async () => {
  loginAs('agent')
  await api.listTickets()
  expect(fetch.mock.lastCall[1].headers.Authorization).toBe('Bearer u2')
})
