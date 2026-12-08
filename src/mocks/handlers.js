import { http, HttpResponse } from 'msw';
import { fisheryFixtures } from './fisheryFixtures';

export const handlers = [
    http.get('/api/v1/fishery/ponds', ({ request }) => {
        const url = new URL(request.url);
        const includeStock = url.searchParams.get('includeStock') === 'true';
        const content = includeStock
            ? fisheryFixtures.pondsWithStock
            : fisheryFixtures.pondsWithStock.map(({ stock, ...p }) => p);
        return HttpResponse.json({
            content,
            page: 0,
            size: 20,
            totalElements: content.length,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
        });
    }),
    http.get('/api/v1/fishery/summary', () => HttpResponse.json(fisheryFixtures.summary)),
    http.get('/api/v1/fishery/ponds/:id', ({ params }) => {
        const pond = fisheryFixtures.pondsWithStock.find((p) => p.id === params.id);
        return pond ? HttpResponse.json(pond) : HttpResponse.json({ message: 'not found' }, { status: 404 });
    }),
    http.get('/api/v1/fishery/ponds/:id/stock', ({ params }) => {
        const pond = fisheryFixtures.pondsWithStock.find((p) => p.id === params.id);
        return HttpResponse.json(pond?.stock?.rows || []);
    }),
    http.get('/api/v1/fishery/ponds/:id/mortality', () => HttpResponse.json(fisheryFixtures.emptyPage)),
    http.get('/api/v1/fishery/ponds/:id/samples', () => HttpResponse.json(fisheryFixtures.emptyPage)),
    http.get('/api/v1/fishery/ponds/:id/treatments', () => HttpResponse.json(fisheryFixtures.emptyPage)),
];