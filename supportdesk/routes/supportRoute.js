const express = require('express');
const supportController = require('../controller/supportController');

const router = express.Router();

router.post('/', supportController.createSupporter);
router.post('/login', supportController.loginSupporter);

module.exports = router;