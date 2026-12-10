import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const app = require('../supportdesk/app.js');
const Ticket = require('../supportdesk/models/ticket.js');

const originalTicketFind = Ticket.find;

afterEach(() => {
    Ticket.find = originalTicketFind;
});

describe('SupportDesk API', () => {
    it('viser mindst tre tickets', async () => {
        const tickets = [
            { _id: 'ticket-1', title: 'First ticket' },
            { _id: 'ticket-2', title: 'Second ticket' },
            { _id: 'ticket-3', title: 'Third ticket' },
        ];
        Ticket.find = () => ({ populate: async () => tickets });

        const res = await request(app).get('/api/tickets');
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.tickets)).toBe(true);
        expect(res.body.tickets.length).toBeGreaterThanOrEqual(3);
    });

    it('afviser overtagelse med manglende oplysninger', async () => {
        const res = await request(app)
            .post('/api/tickets/507f1f77bcf86cd799439012/claim')
            .send({});
        expect(res.status).toBe(400);
        expect(res.body.error).toBeTruthy();
    });
});