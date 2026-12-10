const Sup = require('../models/supporter');

function createError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function validateName(name) {
    if (typeof name !== 'string' || name.trim().length === 0) {
        throw createError(400, 'Name is required');
    }
    if (name.trim().length > 100) {
        throw createError(400, 'Name must be 100 characters or fewer');
    }
    return name.trim();
}

async function createSupporter(name) {
    const validatedName = validateName(name);
    try {
        return await Sup.create({ name: validatedName });
    } catch (error) {
        if (error.code === 11000) {
            throw createError(409, 'A supporter with this name already exists');
        }
        throw error;
    }
}

async function loginSupporter(name) {
    const supporter = await Sup.findOne({ name: validateName(name) });
    if (!supporter) {
        throw createError(401, 'Invalid name');
    }
    return supporter;
}

module.exports = {
    createSupporter,
    loginSupporter,
};