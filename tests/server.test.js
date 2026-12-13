const test = require('ava');
const got = require('got');

const startServer = require('../server.js');

test('starts the HTTP server and serves the API', async (t) => {
    const server = startServer(0);

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.once('listening', resolve);
    });

    try {
        const address = server.address();
        if (!address || typeof address === 'string') {
            throw new Error('Expected the server to listen on a TCP port');
        }

        const { body, statusCode } = await got.get(
            `http://127.0.0.1:${address.port}/api/foods`,
            { responseType: 'json' },
        );

        t.is(statusCode, 200);
        t.is(body.length, 2);
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    }
});
