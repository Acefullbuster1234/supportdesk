const mongoose = require('mongoose');

const supporterSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, unique: true },
});

module.exports = mongoose.model('Supporter', supporterSchema);