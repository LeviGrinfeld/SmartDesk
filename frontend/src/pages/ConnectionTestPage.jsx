import { useState } from 'react'

function ConnectionTestPage() {
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)

  async function callApi(path, options) {
    setLoading(true)
    setResult('טוען...')
    try {
      const res = await fetch(path, options)
      const data = await res.json().catch(() => null)
      const status = res.ok ? '✅ הצליח' : '❌ נכשל'
      setResult(`${status} (${res.status})\n\n${JSON.stringify(data, null, 2)}`)
    } catch (err) {
      setResult('❌ השרת לא זמין: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  function addTestTicket() {
    callApi('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'פניית ניסיון',
        description: 'נוצרה מכפתור הבדיקה ב-' + new Date().toLocaleString('he-IL')
      })
    })
  }

  return (
    <div className="container">
      <h1>SmartDesk</h1>
      <p>מסך בדיקת חיבור לשרת ולמסד הנתונים</p>

      <div className="buttons">
        <button disabled={loading} onClick={() => callApi('/api/health')}>
          בדיקת שרת
        </button>
        <button disabled={loading} onClick={() => callApi('/api/companies')}>
          רשימת חברות (לוי)
        </button>
        <button disabled={loading} onClick={() => callApi('/api/users')}>
          רשימת משתמשים (אביתר)
        </button>
        <button disabled={loading} onClick={addTestTicket}>
          הוספת פנייה (יוסף)
        </button>
      </div>

      {result && <pre className="result">{result}</pre>}
    </div>
  )
}

export default ConnectionTestPage