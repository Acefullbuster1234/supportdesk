const express = require('express');
const supportRoutes = require('./routes/supportRoute');
const ticketRoutes = require('./routes/ticketRoute');


const app = express();
app.use(express.json());

app.use('/api/supporters', supportRoutes);
app.use('/api/tickets', ticketRoutes);

app.get('/', (req, res) => {
    res.send('Hello, World!');
});

module.exports = app;