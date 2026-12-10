import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const app = require('../supportdesk/app.js');
const Supporter = require('../supportdesk/models/supporter.js');
const Ticket = require('../supportdesk/models/ticket.js');

const ticketId = '507f1f77bcf86cd799439012';
const firstSupporterId = '507f1f77bcf86cd799439011';
const secondSupporterId = '507f1f77bcf86cd799439013';

const originalSupporterFindById = Supporter.findById;
const originalTicketCreate = Ticket.create;
const originalTicketFind = Ticket.find;
const originalTicketFindOneAndUpdate = Ticket.findOneAndUpdate;

afterEach(() => {
    Supporter.findById = originalSupporterFindById;
    Ticket.create = originalTicketCreate;
    Ticket.find = originalTicketFind;
    Ticket.findOneAndUpdate = originalTicketFindOneAndUpdate;
});

describe('ticket API', () => {
    it('creates a ticket with the supplied title and description', async () => {
        const ticket = { _id: ticketId, title: 'Help', description: 'Need help' };
        let savedTicket;
        Ticket.create = async (data) => {
            savedTicket = data;
            return ticket;
        };

        const response = await request(app)
            .post('/api/tickets')
            .send({ title: 'Help', description: 'Need help' });

        expect(response.status).toBe(201);
        expect(response.body.ticket).toEqual(ticket);
        expect(savedTicket).toEqual({ title: 'Help', description: 'Need help' });
    });

    it('returns all tickets in the API response envelope', async () => {
        const tickets = [
            { _id: ticketId, title: 'Help', owner: null },
            { _id: '507f1f77bcf86cd799439014', title: 'Another ticket', owner: null },
        ];
        Ticket.find = () => ({ populate: async () => tickets });

        const response = await request(app).get('/api/tickets');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: 'success', tickets });
    });

    it('rejects a claim when the ticket is already claimed', async () => {
        Supporter.findById = async (id) => ({ _id: id });
        Ticket.findOneAndUpdate = async () => null;

        const response = await request(app)
            .post(`/api/tickets/${ticketId}/claim`)
            .send({ supporterId: secondSupporterId });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe('Ticket is unavailable or already assigned');
    });

    it('allows only one supporter to claim a ticket when claims happen concurrently', async () => {
        let ownerId = null;
        Supporter.findById = async (id) => ({ _id: id });
        Ticket.findOneAndUpdate = async (filter, update) => {
            expect(filter).toEqual({ _id: ticketId, owner: { $exists: false } });
            if (ownerId !== null) {
                return null;
            }

            ownerId = update.$set.owner;
            return { _id: ticketId, owner: ownerId };
        };

        const responses = await Promise.all([
            request(app)
                .post(`/api/tickets/${ticketId}/claim`)
                .send({ supporterId: firstSupporterId }),
            request(app)
                .post(`/api/tickets/${ticketId}/claim`)
                .send({ supporterId: secondSupporterId }),
        ]);

        expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
        expect([firstSupporterId, secondSupporterId]).toContain(ownerId);
        const successfulResponse = responses.find((response) => response.status === 200);
        expect(successfulResponse.body.ticket.owner).toBe(ownerId);
    });

    it('rejects claims with missing or invalid supporter details', async () => {
        const missingSupporter = await request(app)
            .post(`/api/tickets/${ticketId}/claim`)
            .send({});
        const invalidTicket = await request(app)
            .post('/api/tickets/not-a-ticket-id/claim')
            .send({ supporterId: firstSupporterId });

        expect(missingSupporter.status).toBe(400);
        expect(missingSupporter.body.error).toBeTruthy();
        expect(invalidTicket.status).toBe(400);
        expect(invalidTicket.body.error).toBeTruthy();
    });
});
