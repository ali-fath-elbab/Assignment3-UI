import { http, HttpResponse, delay } from 'msw';

export const handlers = [
  http.post('/api/trip/sync', async ({ request }) => {
    await delay(300);
    const simMode = request.headers.get('X-Simulate-Mode') || 'ok';
    const body = await request.json();

    if (simMode === '500') {
      return HttpResponse.json(
        { message: 'Simulated 500 Internal Server Error. Changes reverted.' },
        { status: 500 }
      );
    }

    if (simMode === '409' && body.entity) {
      const serverVersion = {
        ...body.entity,
        title: `${body.entity.title} (Collaborator Edit)`,
        cost: (Number(body.entity.cost) || 0) + 150,
        duration: (Number(body.entity.duration) || 60) + 30,
        version: (body.entity.version || 1) + 1,
        lastModifiedAt: new Date().toISOString(),
      };
      return HttpResponse.json(
        { message: 'Version mismatch detected.', serverVersion },
        { status: 409 }
      );
    }

    return HttpResponse.json({
      ok: true,
      syncedAt: new Date().toISOString(),
    });
  }),
];