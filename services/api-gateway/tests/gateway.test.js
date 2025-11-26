const request = require('supertest');
const app = require('../src/index');

describe('API Gateway', () => {
    describe('GET /health', () => {
        it('should return healthy status', async () => {
            const res = await request(app).get('/health');

            expect(res.statusCode).toBe(200);
            expect(res.body.status).toBe('healthy');
            expect(res.body.service).toBe('api-gateway');
        });

        it('should include traceId in response headers', async () => {
            const res = await request(app).get('/health');

            expect(res.headers['x-trace-id']).toBeDefined();
        });
    });

    describe('404 Handler', () => {
        it('should return 404 for unknown routes', async () => {
            const res = await request(app).get('/api/nonexistent');

            expect(res.statusCode).toBe(404);
            expect(res.body.error.code).toBe('NOT_FOUND');
        });
    });

    describe('TraceId Propagation', () => {
        it('should accept existing traceId from header', async () => {
            const customTraceId = 'test-trace-123';
            const res = await request(app)
                .get('/health')
                .set('X-Trace-Id', customTraceId);

            expect(res.headers['x-trace-id']).toBe(customTraceId);
        });

        it('should generate new traceId if not provided', async () => {
            const res = await request(app).get('/health');

            expect(res.headers['x-trace-id']).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        });
    });

    // TODO: Add integration tests with mocked backend services
    // TODO: Add authentication middleware tests
    // TODO: Add proxy functionality tests
});
