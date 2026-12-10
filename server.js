const app = require('./supportdesk/app');
const mongoose = require('mongoose');

const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/supportdesk';

async function startServer() {
    await mongoose.connect(mongoUri);
    app.listen(port, () => {
        console.log(`Supportdesk server is running on port ${port}`);
    });
}

startServer().catch((error) => {
    console.error('Failed to connect to MongoDB:', error.message);
    process.exitCode = 1;
});