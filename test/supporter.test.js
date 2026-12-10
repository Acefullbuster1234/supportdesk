import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const app = require('../supportdesk/app.js');
const Supporter = require('../supportdesk/models/supporter.js');

const originalSupporterCreate = Supporter.create;
const originalSupporterFindOne = Supporter.findOne;

afterEach(() => {
    Supporter.create = originalSupporterCreate;
    Supporter.findOne = originalSupporterFindOne;
});

describe('supporter API', () => {
    it('creates a supporter', async () => {
        const supporter = { _id: '507f1f77bcf86cd799439011', name: 'Alex' };
        let savedSupporter;
        Supporter.create = async (data) => {
            savedSupporter = data;
            return supporter;
        };

        const response = await request(app)
            .post('/api/supporters')
            .send({ name: ' Alex ' });

        expect(response.status).toBe(201);
        expect(response.body.supporter).toEqual(supporter);
        expect(savedSupporter).toEqual({ name: 'Alex' });
    });

    it('rejects duplicate supporter names', async () => {
        Supporter.create = async () => {
            const error = new Error('Duplicate key');
            error.code = 11000;
            throw error;
        };

        const response = await request(app)
            .post('/api/supporters')
            .send({ name: 'Alex' });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe('A supporter with this name already exists');
    });

    it('logs in an existing supporter', async () => {
        const supporter = { _id: '507f1f77bcf86cd799439011', name: 'Alex' };
        let lookup;
        Supporter.findOne = async (query) => {
            lookup = query;
            return supporter;
        };

        const response = await request(app)
            .post('/api/supporters/login')
            .send({ name: ' Alex ' });

        expect(response.status).toBe(200);
        expect(response.body.supporter).toEqual(supporter);
        expect(lookup).toEqual({ name: 'Alex' });
    });

    it('rejects login when no supporter matches the name', async () => {
        Supporter.findOne = async () => null;

        const response = await request(app)
            .post('/api/supporters/login')
            .send({ name: 'Unknown' });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe('Invalid name');
    });

    it('rejects supporter creation and login when the name is missing', async () => {
        const createResponse = await request(app)
            .post('/api/supporters')
            .send({});
        const loginResponse = await request(app)
            .post('/api/supporters/login')
            .send({});

        expect(createResponse.status).toBe(400);
        expect(createResponse.body.error).toBeTruthy();
        expect(loginResponse.status).toBe(400);
        expect(loginResponse.body.error).toBeTruthy();
    });
});
