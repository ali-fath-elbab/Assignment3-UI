export async function syncMutationToServer(payload, simMode = 'ok') {
  const response = await fetch('/api/trip/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Simulate-Mode': simMode,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Sync failed (${response.status})`);
    error.status = response.status;
    error.serverData = data.serverVersion || null;
    throw error;
  }

  return data;
}
