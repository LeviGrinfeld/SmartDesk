// SmartDesk - Real Backend API

async function apiRequest(path, options = {}) {
  const user = JSON.parse(
    sessionStorage.getItem('currentUser') || 'null'
  )

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  }

  if (user?.token) {
    headers.Authorization = `Bearer ${user.token}`
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw Object.assign(
      new Error(data?.error || `HTTP ${response.status}`),
      {
        status: response.status,
        code: data?.code
      }
    )
  }

  return data
}

// Get companies
export async function listCompanies() {
  return apiRequest('/companies')
}

// Analyze request
export async function analyzeRequest(text) {
  return apiRequest('/tickets/analyze', {
    method: 'POST',
    body: JSON.stringify({ text })
  })
}

// Create ticket
export async function createTicket({
  title,
  description,
  priority,
  company_id
}) {
  return apiRequest('/tickets', {
    method: 'POST',
    body: JSON.stringify({
      title,
      description,
      priority,
      company_id
    })
  })
}

// Get agent tickets
export async function listTickets() {
  return apiRequest('/tickets')
}

// Update ticket status
export async function updateTicket(id, { status, reply }) {
  return apiRequest(`/tickets/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reply })
  })
}

// ==========================================
// Manager APIs
// ==========================================

// Get company agents
export async function listCompanyAgents() {
  const users = await apiRequest('/users')

  return users
    .filter((user) => user.role === 'agent')
    .map((user) => ({
      ...user,
      name: user.full_name
    }))
}

// Get manager tickets
export async function listManagerTickets() {
  return apiRequest('/tickets')
}

// Assign ticket to agent
export async function assignTicket(id, agentId) {
  return apiRequest(
    `/tickets/${encodeURIComponent(id)}/assign`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        agent_id: agentId
      })
    }
  )
}