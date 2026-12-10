const ticketService = require('../service/ticketService');

function handleError(res, error) {
    const status = error.status || 500;
    if (status === 500) {
        console.error(error);
    }
    res.status(status).json({ error: status === 500 ? 'Internal server error' : error.message });
}

async function createTicket(req, res) {
    const { title, description } = req.body || {};
    try {
        const ticket = await ticketService.createTicket({ title, description });
        res.status(201).json({ status: 'success', ticket });
    } catch (error) {
        handleError(res, error);
    }
}

async function listUnassignedTickets(req, res) {
    try {
        const tickets = await ticketService.listUnassignedTickets();
        res.status(200).json({ status: 'success', tickets });
    } catch (error) {
        handleError(res, error);
    }
}

async function listTickets(req, res) {
    try {
        const tickets = await ticketService.listTickets();
        res.status(200).json({ status: 'success', tickets });
    } catch (error) {
        handleError(res, error);
    }
}

async function claimTicket(req, res) {
    const { supporterId } = req.body || {};
    try {
        const ticket = await ticketService.claimTicket(req.params.ticketId, supporterId);
        res.status(200).json({ status: 'success', ticket });
    } catch (error) {
        handleError(res, error);
    }
}

async function updateTicketStatus(req, res) {
    const { supporterId, status } = req.body || {};
    try {
        const ticket = await ticketService.updateTicketStatus(req.params.ticketId, supporterId, status);
        res.status(200).json({ status: 'success', ticket });
    } catch (error) {
        handleError(res, error);
    }
}

module.exports = {
    claimTicket,
    createTicket,
    listTickets,
    listUnassignedTickets,
    updateTicketStatus,
};
