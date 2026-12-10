const supportService = require('../service/supporterService');

function handleError(res, error) {
    const status = error.status || 500;
    if (status === 500) {
        console.error(error);
    }
    res.status(status).json({ error: status === 500 ? 'Internal server error' : error.message });
}

async function createSupporter(req, res) {
    const { name } = req.body || {};
    try {
        const supporter = await supportService.createSupporter(name);
        res.status(201).json({ status: 'success', supporter });
    } catch (error) {
        handleError(res, error);
    }
}

async function loginSupporter(req, res) {
    const { name } = req.body || {};
    try {
        const supporter = await supportService.loginSupporter(name);
        res.status(200).json({ status: 'success', message: 'Login successful', supporter });
    } catch (error) {
        handleError(res, error);
    }
}

module.exports = {
    createSupporter,
    loginSupporter,
};