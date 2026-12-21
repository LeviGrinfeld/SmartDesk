import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test } from 'vitest'
import App from './App.jsx'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

const open = (path = '/login') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  )

function submit(email, password) {
  fireEvent.change(screen.getByLabelText('אימייל'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('סיסמה'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'כניסה' }))
}

test.each([
  ['customer@test.com', 'פנייה חדשה'],
  ['agent@test.com', 'הפניות של החברה'],
  ['manager@test.com', 'ניהול פניות החברה והקצאת נציגים']
])('%s מגיע אל %s', async (email, title) => {
  open()
  submit(email, 'demo1234')
  expect(await screen.findByRole('heading', { name: title })).toBeTruthy()
})

test('סיסמה שגויה מציגה הודעה', async () => {
  open()
  submit('agent@test.com', 'wrong')
  expect((await screen.findByRole('alert')).textContent).toBe('האימייל או הסיסמה שגויים')
})

test('שדות ריקים ואימייל לא תקין', () => {
  open()
  submit('', '')
  expect(screen.getByText('יש להזין אימייל')).toBeTruthy()
  expect(screen.getByText('יש להזין סיסמה')).toBeTruthy()
  submit('abc', 'x')
  expect(screen.getByText('כתובת האימייל לא תקינה')).toBeTruthy()
})

test('משתמש לא מחובר מוחזר לכניסה', () => {
  open('/agent')
  expect(screen.getByRole('heading', { name: 'כניסה למערכת' })).toBeTruthy()
})

test('לקוח לא יכול לפתוח מסך מנהל', () => {
  sessionStorage.setItem('currentUser', JSON.stringify({ name: 'x', role: 'customer' }))
  open('/manager')
  expect(screen.getByRole('heading', { name: 'אין לך הרשאה למסך הזה' })).toBeTruthy()
})
