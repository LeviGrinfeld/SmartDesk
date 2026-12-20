import { useEffect, useState } from 'react'
import { assignTicket, listCompanyAgents, listManagerTickets } from '../api/ticketsApi.js'
import { useApiError } from '../api/useApiError.js'
import { PRIORITY_LABELS, STATUS_LABELS } from '../tickets.js'
import PageHeader from './PageHeader.jsx'

export default function ManagerPage() {
  const toMessage = useApiError()
  const [tickets, setTickets] = useState([])
  const [agents, setAgents] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [selectedAgentId, setSelectedAgentId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [ticketsData, agentsData] = await Promise.all([
        listManagerTickets(),
        listCompanyAgents()
      ])
      setTickets(ticketsData)
      setAgents(agentsData)
    } catch (err) {
      setError(toMessage(err, 'לא הצלחנו לטעון את נתוני החברה. נסה שוב'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const selected = tickets.find((ticket) => ticket.id === selectedId)

  function handleSelectTicket(ticket) {
    setSelectedId(ticket.id)
    setSelectedAgentId(ticket.assigned_to || '')
    setSaved('')
    setError('')
  }

  async function handleAssign(e) {
    e.preventDefault()
    if (!selected) return
    if (!selectedAgentId) {
      setError('יש לבחור נציג שירות מהרשימה לפני ההקצאה')
      return
    }

    setSaving(true)
    setError('')
    setSaved('')
    try {
      const updated = await assignTicket(selected.id, selectedAgentId)
      setTickets((list) => list.map((t) => (t.id === updated.id ? updated : t)))
      setSaved(`הפנייה הוקצתה בהצלחה לנציג: ${updated.assigned_name}`)
    } catch (err) {
      setError(toMessage(err, 'שמירת ההקצאה נכשלה. נסה שוב'))
    } finally {
      setSaving(false)
    }
  }

  const openCount = tickets.filter((t) => t.status === 'open').length
  const inProgressCount = tickets.filter((t) => t.status === 'in_progress').length
  const closedCount = tickets.filter((t) => t.status === 'closed').length

  return (
    <main className="page wide">
      <PageHeader title="ניהול פניות החברה והקצאת נציגים" />

      {/* כרטיסי סיכום סטטיסטיקות */}
      {!loading && !error && (
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '120px', padding: '12px', background: '#f3f5f9', borderRadius: '8px', textAlign: 'center' }}>
            <strong>{tickets.length}</strong>
            <div>סה"כ פניות</div>
          </div>
          <div style={{ flex: 1, minWidth: '120px', padding: '12px', background: '#fef3c7', borderRadius: '8px', textAlign: 'center' }}>
            <strong>{openCount}</strong>
            <div>פתוחות</div>
          </div>
          <div style={{ flex: 1, minWidth: '120px', padding: '12px', background: '#dbeafe', borderRadius: '8px', textAlign: 'center' }}>
            <strong>{inProgressCount}</strong>
            <div>בטיפול</div>
          </div>
          <div style={{ flex: 1, minWidth: '120px', padding: '12px', background: '#dcfce7', borderRadius: '8px', textAlign: 'center' }}>
            <strong>{closedCount}</strong>
            <div>סגורות</div>
          </div>
        </div>
      )}

      {loading && <p>טוען פניות ונציגים...</p>}
      {error && !selected && (
        <div>
          <p role="alert" className="error">
            {error}
          </p>
          <button onClick={load}>נסה שוב</button>
        </div>
      )}
      {!loading && !error && tickets.length === 0 && <p>אין פניות בחברה כרגע.</p>}

      {!loading && tickets.length > 0 && (
        <div className="split">
          <ul className="tickets">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <button
                  className="ticket"
                  aria-pressed={ticket.id === selectedId}
                  onClick={() => handleSelectTicket(ticket)}
                >
                  <strong>{ticket.title}</strong>
                  <span>
                    {STATUS_LABELS[ticket.status]}, דחיפות {PRIORITY_LABELS[ticket.priority]}
                  </span>
                  <span style={{ fontSize: '0.85em', color: '#3546a0' }}>
                    {ticket.assigned_name ? `נציג מטפל: ${ticket.assigned_name}` : 'טרם הוקצה לנציג'}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {selected ? (
            <section className="details">
              <h2>{selected.title}</h2>
              <p>{selected.description}</p>
              <p>
                <strong>סטטוס נוכחי:</strong> {STATUS_LABELS[selected.status]} |{' '}
                <strong>דחיפות:</strong> {PRIORITY_LABELS[selected.priority]}
              </p>

              <form onSubmit={handleAssign}>
                <label htmlFor="agentSelect">בחירת נציג שירות להקצאה</label>
                <select
                  id="agentSelect"
                  value={selectedAgentId}
                  disabled={saving}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                >
                  <option value="">-- בחר נציג מהחברה --</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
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
                    {saved}
                  </p>
                )}

                <div className="buttons">
                  <button type="submit" disabled={saving}>
                    {saving ? 'שומר הקצאה...' : 'שמור הקצאה'}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <p className="hint">בחר פנייה מהרשימה כדי להקצות אותה לנציג שירות.</p>
          )}
        </div>
      )}
    </main>
  )
}
