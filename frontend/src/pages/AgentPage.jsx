import { useEffect, useState } from 'react'
import { listTickets } from '../api/ticketsApi.js'
import { useApiError } from '../api/useApiError.js'
import { PRIORITY_LABELS, STATUS_LABELS } from '../tickets.js'
import PageHeader from './PageHeader.jsx'
import TicketDetails from './TicketDetails.jsx'

export default function AgentPage() {
  const toMessage = useApiError()
  const [tickets, setTickets] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      setTickets(await listTickets())
    } catch (err) {
      setError(toMessage(err, 'לא הצלחנו לטעון את הפניות. נסה שוב'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const selected = tickets.find((ticket) => ticket.id === selectedId)

  return (
    <main className="page wide">
      <PageHeader title="הפניות של החברה" />

      {loading && <p>טוען פניות...</p>}
      {error && (
        <div>
          <p role="alert" className="error">
            {error}
          </p>
          <button onClick={load}>נסה שוב</button>
        </div>
      )}
      {!loading && !error && tickets.length === 0 && <p>אין פניות כרגע.</p>}

      {!loading && !error && tickets.length > 0 && (
        <div className="split">
          <ul className="tickets">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <button
                  className="ticket"
                  aria-pressed={ticket.id === selectedId}
                  onClick={() => setSelectedId(ticket.id)}
                >
                  <strong>{ticket.title}</strong>
                  <span>
                    {STATUS_LABELS[ticket.status]}, דחיפות {PRIORITY_LABELS[ticket.priority]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {selected ? (
            <TicketDetails
              key={selected.id}
              ticket={selected}
              onSaved={(updated) =>
                setTickets((list) => list.map((t) => (t.id === updated.id ? updated : t)))
              }
            />
          ) : (
            <p className="hint">בחר פנייה מהרשימה כדי לטפל בה.</p>
          )}
        </div>
      )}
    </main>
  )
}
