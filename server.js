const app = require('./app');

function startServer(port = process.env.PORT || 8080) {
    return app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
}

if (require.main === module) {
    startServer();
}

module.exports = startServer;