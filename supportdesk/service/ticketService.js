const mongoose = require('mongoose');
const Supporter = require('../models/supporter');
const Ticket = require('../models/ticket');

function createError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function validateText(value, field) {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw createError(400, `${field} is required`);
    }
    return value.trim();
}

async function createTicket({ title, description } = {}) {
    const validatedTitle = validateText(title, 'Title');
    const validatedDescription = validateText(description, 'Description');

    return Ticket.create({
        title: validatedTitle,
        description: validatedDescription,
    });
}

async function listUnassignedTickets() {
    return Ticket.find({ owner: { $exists: false } });
}

async function listTickets() {
    return Ticket.find({}).populate('owner', 'name');
}

async function claimTicket(ticketId, supporterId) {
    if (typeof ticketId !== 'string' || !mongoose.isObjectIdOrHexString(ticketId)) {
        throw createError(400, 'A valid ticketId is required');
    }
    if (typeof supporterId !== 'string' || !mongoose.isObjectIdOrHexString(supporterId)) {
        throw createError(400, 'A valid supporterId is required');
    }

    const supporter = await Supporter.findById(supporterId);
    if (!supporter) {
        throw createError(404, 'Supporter not found');
    }

    const ticket = await Ticket.findOneAndUpdate(
        { _id: ticketId, owner: { $exists: false } },
        { $set: { owner: supporter._id } },
        { new: true, runValidators: true },
    );
    if (!ticket) {
        throw createError(409, 'Ticket is unavailable or already assigned');
    }
    return ticket;
}

module.exports = {
    claimTicket,
    createTicket,
    listTickets,
    listUnassignedTickets,
};
