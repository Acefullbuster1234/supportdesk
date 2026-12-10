const express = require('express');
const ticketController = require('../controller/ticketController');

const router = express.Router();

router.post('/', ticketController.createTicket);
router.get('/', ticketController.listTickets);
router.get('/unassigned', ticketController.listUnassignedTickets);
router.post('/:ticketId/claim', ticketController.claimTicket);
router.patch('/:ticketId/status', ticketController.updateTicketStatus);

module.exports = router;
