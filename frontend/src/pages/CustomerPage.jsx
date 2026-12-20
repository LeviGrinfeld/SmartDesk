import { useState } from 'react'
import { analyzeRequest, createTicket, listCompanies } from '../api/ticketsApi.js'
import { useApiError } from '../api/useApiError.js'
import { validateIssue, validateRequest } from '../tickets.js'
import IssueCard from './IssueCard.jsx'
import PageHeader from './PageHeader.jsx'

// שלושה שלבים: כתיבת הפנייה -> אישור ההצעות של ה-AI -> סיכום
export default function CustomerPage() {
  const toMessage = useApiError()
  const [step, setStep] = useState('write')
  const [text, setText] = useState('')
  const [companies, setCompanies] = useState([])
  const [issues, setIssues] = useState([])
  const [created, setCreated] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const approvedCount = issues.filter((issue) => issue.approved).length

  async function handleAnalyze(event) {
    event.preventDefault()
    const problem = validateRequest(text)
    setError(problem)
    if (problem) return

    setLoading(true)
    try {
      const [found, companyList] = await Promise.all([analyzeRequest(text.trim()), listCompanies()])
      if (found.length === 0) {
        setError('לא זיהינו בעיה בטקסט. נסה לתאר אותה במילים אחרות')
        return
      }
      setCompanies(companyList)
      setIssues(found.map((issue, i) => ({ ...issue, key: i, approved: true, error: '' })))
      setStep('approve')
    } catch (err) {
      setError(toMessage(err, 'לא הצלחנו לנתח את הפנייה. הטקסט נשמר, נסה שוב'))
    } finally {
      setLoading(false)
    }
  }

  function changeIssue(key, changes) {
    setIssues((list) => list.map((i) => (i.key === key ? { ...i, ...changes, error: '' } : i)))
  }

  async function handleCreate() {
    const checked = issues.map((i) => ({ ...i, error: i.approved ? validateIssue(i) : '' }))
    setIssues(checked)
    setError('')
    if (checked.some((i) => i.error)) return

    setLoading(true)
    const done = []
    const remaining = []
    let expired = false
    for (const issue of checked) {
      if (!issue.approved || expired) {
        remaining.push(issue)
        continue
      }
      try {
        done.push(await createTicket(issue))
      } catch (err) {
        remaining.push({ ...issue, error: toMessage(err, 'הפנייה לא נוצרה. נסה שוב') })
        expired = err?.status === 401
      }
    }
    setLoading(false)
    setCreated((list) => [...list, ...done])

    // פניות שנוצרו יורדות מהרשימה, כדי שניסיון חוזר לא ייצור אותן פעמיים
    if (remaining.some((i) => i.error)) {
      setIssues(remaining)
      setError('חלק מהפניות לא נוצרו. אפשר לנסות שוב')
    } else {
      setStep('done')
    }
  }

  function startOver() {
    setText('')
    setIssues([])
    setCreated([])
    setError('')
    setStep('write')
  }

  return (
    <main className="page">
      <PageHeader title="פנייה חדשה" />

      {step === 'write' && (
        <form onSubmit={handleAnalyze} noValidate>
          <label htmlFor="request">מה קרה?</label>
          <p className="hint">אפשר לכתוב על כמה בעיות יחד. נפריד אותן לפניות ותאשר לפני השליחה.</p>
          <textarea
            id="request"
            rows="7"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={Boolean(error)}
          />
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button type="submit" disabled={loading}>
            {loading ? 'מנתח את הפנייה...' : 'המשך'}
          </button>
        </form>
      )}

      {step === 'approve' && (
        <>
          <h2>בדוק ואשר את הפניות</h2>
          <p className="hint">
            אלה ההצעות של ה-AI. אפשר לתקן כל פרט, ולבטל סימון של מה שלא רלוונטי.
          </p>
          {created.length > 0 && <p className="success">כבר נוצרו: {created.length}</p>}
          {issues.map((issue) => (
            <IssueCard
              key={issue.key}
              issue={issue}
              companies={companies}
              disabled={loading}
              onChange={(changes) => changeIssue(issue.key, changes)}
            />
          ))}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className="buttons">
            <button onClick={handleCreate} disabled={loading || approvedCount === 0}>
              {loading ? 'יוצר פניות...' : `יצירת פניות (${approvedCount})`}
            </button>
            {created.length === 0 && (
              <button className="secondary" onClick={() => setStep('write')} disabled={loading}>
                חזרה לעריכת הטקסט
              </button>
            )}
          </div>
        </>
      )}

      {step === 'done' && (
        <>
          <h2>הפניות נשלחו</h2>
          <ul className="created">
            {created.map((ticket) => (
              <li key={ticket.id}>
                פנייה {ticket.id}: {ticket.title}
              </li>
            ))}
          </ul>
          <button onClick={startOver}>פנייה נוספת</button>
        </>
      )}
    </main>
  )
}
