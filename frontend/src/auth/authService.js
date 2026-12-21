export async function login(email, password) {
  const response = await fetch('/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  })

  const data = await response.json()

  if (!response.ok) {
    throw Object.assign(new Error('Login failed'), {
      code: data.code || 'SERVER_ERROR',
      status: response.status
    })
  }

  return data
}