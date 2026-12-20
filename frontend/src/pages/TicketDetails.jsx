import { useState } from 'react'
import { updateTicket } from '../api/ticketsApi.js'
import { useApiError } from '../api/useApiError.js'
import { STATUS_LABELS } from '../tickets.js'

export default function TicketDetails({ ticket, onSaved }) {
  const toMessage = useApiError()
  const [status, setStatus] = useState(ticket.status)
  // מתחילים מהתשובה שנשמרה, ואם אין כזו מטיוטת ה-AI
  const [reply, setReply] = useState(ticket.reply || ticket.ai_draft || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function save(newStatus) {
    setSaved(false)
    if (newStatus === 'closed' && !reply.trim()) {
      setError('אי אפשר לסגור פנייה בלי תשובה ללקוח')
      return
    }
    setError('')
    setSaving(true)
    try {
      const updated = await updateTicket(ticket.id, { status: newStatus, reply: reply.trim() })
      setStatus(updated.status)
      setSaved(true)
      onSaved(updated)
    } catch (err) {
      // השינוי לא נשמר, לכן מחזירים את הסטטוס הקודם. התשובה שנכתבה נשארת
      setStatus(ticket.status)
      setError(toMessage(err, 'השינוי לא נשמר. נסה שוב'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="details">
      <h2>{ticket.title}</h2>
      <p>{ticket.description}</p>

      <label htmlFor="reply">תשובה ללקוח</label>
      {!ticket.reply && ticket.ai_draft && (
        <p className="hint">זו טיוטה של ה-AI. קרא ותקן לפני השליחה.</p>
      )}
      <textarea
        id="reply"
        rows="5"
        value={reply}
        disabled={saving}
        onChange={(e) => setReply(e.target.value)}
      />

      <label htmlFor="status">סטטוס</label>
      <select
        id="status"
        value={status}
        disabled={saving}
        onChange={(e) => setStatus(e.target.value)}
      >
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="success">
          נשמר
        </p>
      )}
      <div className="buttons">
        <button onClick={() => save(status)} disabled={saving}>
          {saving ? 'שומר...' : 'שמירה'}
        </button>
        {ticket.status !== 'closed' && (
          <button className="secondary" onClick={() => save('closed')} disabled={saving}>
            שמירת התשובה וסגירה
          </button>
        )}
      </div>
    </section>
  )
}
