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


//GET /users/:userId/exercises--------------------------------------------------------
// Happy path: Get the exercises of a user. Expects status 200 and the exercise that exists in mockData.js
test('GET /api/users/:userId/exercises - Get user exercises (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/users/1/exercises');
    t.is(statusCode, 200);
    t.is(body.length, 1);
    t.is(body[0].type, 'Running');
    t.is(body[0].durationMinutes, 30);
});

// Edge case: Get the exercises of a user that has none. Expects status 200 and an empty list (not an error)
test('GET /api/users/:userId/exercises - Get exercises of a user without exercises (empty list)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/users/999/exercises');
    t.is(statusCode, 200);
    t.deepEqual(body, []);
});


//POST /users/:userId/exercises-------------------------------------------------------
// Happy path: Log a new exercise. User 2 is used so the exercises of user 1 stay untouched.
// Expects status 201, a success message and the new exercise linked to that user
test.serial('POST /api/users/:userId/exercises - Log exercise (happy path)', async (t) => {
    const newExercise = { type: 'Cycling', durationMinutes: 45, caloriesBurned: 400 };
    const { body, statusCode } = await t.context.got.post('api/users/2/exercises', { json: newExercise });
    t.is(statusCode, 201);
    t.is(body.message, 'Exercise logged successfully');
    t.is(body.exercise.userId, 2);
    t.is(body.exercise.type, 'Cycling');
    t.truthy(body.exercise.exerciseId);

    // Verify that the exercise now appears in the user's list
    const check = await t.context.got.get('api/users/2/exercises');
    t.is(check.body.length, 1);
});

//PUT /users/:userId/exercises/:exerciseId--------------------------------------------
// Happy path: Update an exercise. An exercise is created first (for user 5) and then updated.
// Expects the new value to be saved while the exerciseId stays unchanged, even if a different one is sent
test.serial('PUT /api/users/:userId/exercises/:exerciseId - Update exercise (happy path)', async (t) => {
    const created = await t.context.got.post('api/users/5/exercises', { json: { type: 'Swimming', durationMinutes: 20 } });
    const exerciseId = created.body.exercise.exerciseId;

    const { body, statusCode } = await t.context.got.put(`api/users/5/exercises/${exerciseId}`, { json: { durationMinutes: 60, exerciseId: 55 } });
    t.is(statusCode, 200);
    t.is(body.message, 'Exercise updated successfully');
    t.is(body.exercise.durationMinutes, 60);
    t.is(body.exercise.exerciseId, exerciseId);
});

// Error case: Update an exercise that does not exist. Expects status 404 and an error message
test.serial('PUT /api/users/:userId/exercises/:exerciseId - Update nonexistent exercise (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.put('api/users/1/exercises/999', { json: { type: 'Walking' } }));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'Exercise not found for this user');
});


//DELETE /users/:userId/exercises/:exerciseId-----------------------------------------
// Happy path: Delete an exercise. An exercise is created first (for user 6) and then deleted.
// Expects status 200, a success message and the user's exercise list to be empty afterwards
test.serial('DELETE /api/users/:userId/exercises/:exerciseId - Delete exercise (happy path)', async (t) => {
    const created = await t.context.got.post('api/users/6/exercises', { json: { type: 'Yoga' } });
    const exerciseId = created.body.exercise.exerciseId;

    const { body, statusCode } = await t.context.got.delete(`api/users/6/exercises/${exerciseId}`);
    t.is(statusCode, 200);
    t.is(body.message, 'Exercise deleted successfully');

    // Verify that the exercise was removed
    const check = await t.context.got.get('api/users/6/exercises');
    t.deepEqual(check.body, []);
});

// Error case: Delete an exercise that does not exist. Expects status 404 and an error message
test.serial('DELETE /api/users/:userId/exercises/:exerciseId - Delete nonexistent exercise (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.delete('api/users/1/exercises/999'));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'Exercise not found for this user');
});