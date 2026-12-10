const express = require('express');
const path = require('node:path');
const supportRoutes = require('./routes/supportRoute');
const ticketRoutes = require('./routes/ticketRoute');


const app = express();
app.use(express.json());

app.use('/api/supporters', supportRoutes);
app.use('/api/tickets', ticketRoutes);
app.use(express.static(path.join(__dirname, 'public')));

module.exports = app;