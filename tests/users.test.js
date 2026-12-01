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


//GET /user/:userId-------------------------------------------------------------------
// Happy path: Get an existing user. Expects status 200 and the user's data from mockData.js
test('GET /api/user/:userId - Get user (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/user/1');
    t.is(statusCode, 200);
    t.is(body.userId, 1);
    t.is(body.name, 'Pelopidas Tsiountsiouras');
    t.is(body.email, 'pelopidas@example.com');
});

// Error case: Get a user that does not exist. Expects status 404 and an error message
test('GET /api/user/:userId - Get nonexistent user (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.get('api/user/999'));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'User not found');
});

//POST /user--------------------------------------------------------------------------
// Happy path: Create a new user. Expects status 201, a success message and the new user with the next free id (2)
test.serial('POST /api/user - Create user (happy path)', async (t) => {
    const newUser = { name: 'Nikos', email: 'nikos@example.com', age: 30 };
    const { body, statusCode } = await t.context.got.post('api/user', { json: newUser });
    t.is(statusCode, 201);
    t.is(body.message, 'User created successfully');
    t.is(body.user.userId, 2);
    t.is(body.user.name, 'Nikos');

    // Verify that the new user can now be retrieved
    const check = await t.context.got.get('api/user/2');
    t.is(check.statusCode, 200);
    t.is(check.body.email, 'nikos@example.com');
});

//PUT /user/:userId-------------------------------------------------------------------
// Happy path: Update an existing user's age. Expects status 200, a success message,
// the updated age and the fields that were not sent (name) to remain unchanged
test.serial('PUT /api/user/:userId - Update user (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.put('api/user/1', { json: { age: 23 } });
    t.is(statusCode, 200);
    t.is(body.message, 'User updated successfully');
    t.is(body.user.age, 23);
    t.is(body.user.name, 'Pelopidas Tsiountsiouras');
});


// Error case: Update a user that does not exist. Expects status 404 and an error message
test.serial('PUT /api/user/:userId - Update nonexistent user (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.put('api/user/999', { json: { age: 40 } }));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.message, 'User not found');
});


//DELETE /user/:userId----------------------------------------------------------------
// Happy path: Delete a user. A temporary user is created first so that the main user (id 1) is not removed.
// Expects status 200 and a success message, and the deleted user can no longer be retrieved
test.serial('DELETE /api/user/:userId - Delete user (happy path)', async (t) => {
    const created = await t.context.got.post('api/user', { json: { name: 'Temp User' } });
    const tempId = created.body.user.userId;

    const { body, statusCode } = await t.context.got.delete(`api/user/${tempId}`);
    t.is(statusCode, 200);
    t.is(body.message, 'User deleted successfully');

    // Verify that the deleted user no longer exists
    const error = await t.throwsAsync(() => t.context.got.get(`api/user/${tempId}`));
    t.is(error.response.statusCode, 404);
});


// Error case: Delete a user that does not exist. Expects status 404 and an error message
test.serial('DELETE /api/user/:userId - Delete nonexistent user (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.delete('api/user/999'));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.message, 'User not found');
});


//POST /user (custom id)--------------------------------------------------------------
// Happy path: Create a user with an explicitly provided userId. Expects the given id (50) to be kept
test.serial('POST /api/user - Create user with a custom userId (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.post('api/user', { json: { userId: 50, name: 'Maria' } });
    t.is(statusCode, 201);
    t.is(body.user.userId, 50);
    t.is(body.user.name, 'Maria');
});