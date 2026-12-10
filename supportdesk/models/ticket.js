const mongoose = require('mongoose');


const ticketSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
        type: String,
        required: true,
        trim: true,
        default: 'Open',
        enum: ['Open', 'In Progress', 'Closed'],
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Supporter',
        index: true,
    },
}, { timestamps: true });

module.exports = mongoose.model('Ticket', ticketSchema);