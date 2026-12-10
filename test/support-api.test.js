const assert = require('node:assert/strict');
const { afterEach, describe, it } = require('node:test');
const request = require('supertest');
const supportService = require('../supportdesk/service/supporterService');
const ticketService = require('../supportdesk/service/ticketService');
const Supporter = require('../supportdesk/models/supporter');
const Ticket = require('../supportdesk/models/ticket');
const app = require('../supportdesk/app');

const originalCreateSupporter = supportService.createSupporter;
const originalCreateTicket = ticketService.createTicket;
const originalListUnassignedTickets = ticketService.listUnassignedTickets;
const originalClaimTicket = ticketService.claimTicket;
const originalSupporterCreate = Supporter.create;
const originalSupporterFindById = Supporter.findById;
const originalSupporterFindOne = Supporter.findOne;
const originalTicketCreate = Ticket.create;
const originalTicketFind = Ticket.find;
const originalTicketFindOneAndUpdate = Ticket.findOneAndUpdate;

afterEach(() => {
    supportService.createSupporter = originalCreateSupporter;
    ticketService.createTicket = originalCreateTicket;
    ticketService.listUnassignedTickets = originalListUnassignedTickets;
    ticketService.claimTicket = originalClaimTicket;
    Supporter.create = originalSupporterCreate;
    Supporter.findById = originalSupporterFindById;
    Supporter.findOne = originalSupporterFindOne;
    Ticket.create = originalTicketCreate;
    Ticket.find = originalTicketFind;
    Ticket.findOneAndUpdate = originalTicketFindOneAndUpdate;
});

describe('supporter API', () => {
    it('serves the homepage and login page', async () => {
        const homeResponse = await request(app).get('/');
        const loginResponse = await request(app).get('/login.html');

        assert.equal(homeResponse.status, 200);
        assert.match(homeResponse.text, /<h1 id="page-title">SupportDesk<\/h1>/);
        assert.match(homeResponse.text, /id="login-link"/);
        assert.match(homeResponse.text, /id="logout-button"/);
        assert.equal(loginResponse.status, 200);
        assert.match(loginResponse.text, /id="login-form"/);
    });

    it('creates a supporter', async () => {
        const supporter = { _id: 'supporter-1', name: 'Alex' };
        let receivedName;
        supportService.createSupporter = async (name) => {
            receivedName = name;
            return supporter;
        };

        const response = await request(app)
            .post('/api/supporters')
            .send({ name: 'Alex' });

        assert.equal(response.status, 201);
        assert.deepEqual(response.body, { status: 'success', supporter });
        assert.equal(receivedName, 'Alex');
    });

    it('returns a service error when supporter creation fails', async () => {
        const error = Object.assign(new Error('A supporter with this name already exists'), { status: 409 });
        supportService.createSupporter = async () => {
            throw error;
        };

        const response = await request(app)
            .post('/api/supporters')
            .send({ name: 'Alex' });

        assert.equal(response.status, 409);
        assert.deepEqual(response.body, { error: error.message });
    });

    it('logs in an existing supporter', async () => {
        const supporter = { _id: 'supporter-1', name: 'Alex' };
        let query;
        Supporter.findOne = async (filter) => {
            query = filter;
            return supporter;
        };

        const response = await request(app)
            .post('/api/supporters/login')
            .send({ name: ' Alex ' });

        assert.equal(response.status, 200);
        assert.deepEqual(response.body, {
            status: 'success',
            message: 'Login successful',
            supporter,
        });
        assert.deepEqual(query, { name: 'Alex' });
    });

    it('rejects login when the supporter does not exist', async () => {
        Supporter.findOne = async () => null;

        const response = await request(app)
            .post('/api/supporters/login')
            .send({ name: 'Unknown' });

        assert.equal(response.status, 401);
        assert.deepEqual(response.body, { error: 'Invalid name' });
    });
});

describe('ticket API', () => {
    it('creates an unassigned ticket', async () => {
        const ticket = { _id: 'ticket-1', title: 'Help', description: 'Need help' };
        let receivedTicket;
        ticketService.createTicket = async (data) => {
            receivedTicket = data;
            return ticket;
        };
        const body = { title: 'Help', description: 'Need help' };

        const response = await request(app)
            .post('/api/tickets')
            .send({ ...body, supporterId: '507f1f77bcf86cd799439011' });

        assert.equal(response.status, 201);
        assert.deepEqual(response.body, { status: 'success', ticket });
        assert.deepEqual(receivedTicket, body);
    });

    it('lists unassigned tickets', async () => {
        const tickets = [{ _id: 'ticket-1', title: 'Help' }];
        let query;
        ticketService.listUnassignedTickets = async () => {
            query = { owner: { $exists: false } };
            return tickets;
        };

        const response = await request(app).get('/api/tickets/unassigned');

        assert.equal(response.status, 200);
        assert.deepEqual(response.body, { status: 'success', tickets });
        assert.deepEqual(query, { owner: { $exists: false } });
    });

    it('allows a supporter to claim an unassigned ticket', async () => {
        const ticket = { _id: '507f1f77bcf86cd799439012', owner: '507f1f77bcf86cd799439011' };
        let claim;
        ticketService.claimTicket = async (ticketId, supporterId) => {
            claim = { ticketId, supporterId };
            return ticket;
        };

        const response = await request(app)
            .post('/api/tickets/507f1f77bcf86cd799439012/claim')
            .send({ supporterId: '507f1f77bcf86cd799439011' });

        assert.equal(response.status, 200);
        assert.deepEqual(response.body, { status: 'success', ticket });
        assert.deepEqual(claim, {
            ticketId: '507f1f77bcf86cd799439012',
            supporterId: '507f1f77bcf86cd799439011',
        });
    });
});

describe('support services', () => {
    it('trims supporter names and rejects duplicates', async () => {
        let createdData;
        Supporter.create = async (data) => {
            createdData = data;
            return data;
        };

        assert.deepEqual(await supportService.createSupporter(' Alex '), { name: 'Alex' });
        assert.deepEqual(createdData, { name: 'Alex' });

        Supporter.create = async () => {
            const error = new Error('Duplicate key');
            error.code = 11000;
            throw error;
        };
        await assert.rejects(
            supportService.createSupporter('Alex'),
            (error) => error.status === 409,
        );
    });

    it('looks up supporters by their trimmed name and rejects unknown names', async () => {
        const supporter = { _id: 'supporter-1', name: 'Alex' };
        let query;
        Supporter.findOne = async (filter) => {
            query = filter;
            return supporter;
        };

        assert.equal(await supportService.loginSupporter(' Alex '), supporter);
        assert.deepEqual(query, { name: 'Alex' });

        Supporter.findOne = async () => null;
        await assert.rejects(
            supportService.loginSupporter('Unknown'),
            (error) => error.status === 401,
        );
    });

    it('creates an unassigned ticket', async () => {
        let ticketData;
        Ticket.create = async (data) => {
            ticketData = data;
            return data;
        };

        const result = await ticketService.createTicket({
            title: ' Help ',
            description: ' Need help ',
        });

        assert.deepEqual(result, {
            title: 'Help',
            description: 'Need help',
        });
        assert.deepEqual(ticketData, result);
    });

    it('queries only tickets with no owner', async () => {
        const tickets = [{ _id: 'ticket-1' }];
        let query;
        Ticket.find = (filter) => {
            query = filter;
            return tickets;
        };

        assert.deepEqual(await ticketService.listUnassignedTickets(), tickets);
        assert.deepEqual(query, { owner: { $exists: false } });
    });

    it('claims a ticket for an existing supporter only when it is unassigned', async () => {
        const ticketId = '507f1f77bcf86cd799439012';
        const supporterId = '507f1f77bcf86cd799439011';
        const ticket = { _id: ticketId, owner: supporterId };
        let updateQuery;
        let updateData;
        let updateOptions;
        Supporter.findById = async () => ({ _id: supporterId });
        Ticket.findOneAndUpdate = async (query, update, options) => {
            updateQuery = query;
            updateData = update;
            updateOptions = options;
            return ticket;
        };

        assert.deepEqual(await ticketService.claimTicket(ticketId, supporterId), ticket);
        assert.deepEqual(updateQuery, { _id: ticketId, owner: { $exists: false } });
        assert.deepEqual(updateData, { $set: { owner: supporterId } });
        assert.deepEqual(updateOptions, { new: true, runValidators: true });
    });

    it('rejects invalid claim ids, missing supporters and already claimed tickets', async () => {
        await assert.rejects(
            ticketService.claimTicket('not-an-id', '507f1f77bcf86cd799439011'),
            (error) => error.status === 400,
        );

        await assert.rejects(
            ticketService.claimTicket('507f1f77bcf86cd799439012', 'not-an-id'),
            (error) => error.status === 400,
        );

        Supporter.findById = async () => null;
        await assert.rejects(
            ticketService.claimTicket('507f1f77bcf86cd799439012', '507f1f77bcf86cd799439011'),
            (error) => error.status === 404,
        );

        Supporter.findById = async () => ({ _id: '507f1f77bcf86cd799439011' });
        Ticket.findOneAndUpdate = async () => null;
        await assert.rejects(
            ticketService.claimTicket('507f1f77bcf86cd799439012', '507f1f77bcf86cd799439011'),
            (error) => error.status === 409,
        );
    });
});
