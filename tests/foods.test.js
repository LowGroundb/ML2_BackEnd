const http = require('http');
const test = require('ava');
const listen = require('test-listen');
const got = require('got');

const app = require('../app.js');

// Start a test server before all tests and create a 'got' client pointing to it
test.before(async (t) => {
    t.context.server = http.createServer(app);
    t.context.prefixUrl = await listen(t.context.server);
    t.context.got = got.extend({ prefixUrl: t.context.prefixUrl, responseType: 'json' });
});

// Close the test server after all tests have finished
test.after.always((t) => {
    t.context.server.close();
});


//GET /foods--------------------------------------------------------------------------
// Happy path: Get all foods. Expects status 200 and the 2 foods that exist in mockData.js
test('GET /api/foods - Get all foods (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/foods');
    t.is(statusCode, 200);
    t.is(body.length, 2);
});


//GET /foods/search-------------------------------------------------------------------
// Happy path: Search for a food by name. Expects status 200 and only the matching food (Oats)
test('GET /api/foods/search - Search food by name (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/foods/search?query=oats');
    t.is(statusCode, 200);
    t.is(body.length, 1);
    t.is(body[0].name, 'Oats');
});

// Error case: Search without the required 'query' parameter. Expects status 400 and an error message
test('GET /api/foods/search - Search without query parameter (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.get('api/foods/search'));
    t.is(error.response.statusCode, 400);
    t.is(error.response.body.error, 'Query parameter is required');
});