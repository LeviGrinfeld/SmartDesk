import { PRIORITY_LABELS } from '../tickets.js'

// הצעה אחת של ה-AI. הלקוח יכול לתקן אותה או לבטל את הסימון
export default function IssueCard({ issue, companies, disabled, onChange }) {
  const id = (field) => `issue-${issue.key}-${field}`
  const locked = disabled || !issue.approved

  return (
    <section className="issue" aria-label={`בעיה ${issue.key + 1}`}>
      <label className="check">
        <input
          type="checkbox"
          checked={issue.approved}
          disabled={disabled}
          onChange={(e) => onChange({ approved: e.target.checked })}
        />
        בעיה {issue.key + 1}
      </label>

      <label htmlFor={id('title')}>כותרת</label>
      <input
        id={id('title')}
        value={issue.title}
        maxLength={200}
        disabled={locked}
        onChange={(e) => onChange({ title: e.target.value })}
      />

      <label htmlFor={id('description')}>תיאור</label>
      <textarea
        id={id('description')}
        rows="2"
        value={issue.description}
        maxLength={2000}
        disabled={locked}
        onChange={(e) => onChange({ description: e.target.value })}
      />

      <div className="pair">
        <div>
          <label htmlFor={id('company')}>חברה</label>
          <select
            id={id('company')}
            value={issue.company_id}
            disabled={locked}
            onChange={(e) => onChange({ company_id: e.target.value })}
          >
            <option value="">בחר חברה</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id('priority')}>דחיפות</label>
          <select
            id={id('priority')}
            value={issue.priority}
            disabled={locked}
            onChange={(e) => onChange({ priority: e.target.value })}
          >
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {issue.error && <p className="error">{issue.error}</p>}
    </section>
  )
}
