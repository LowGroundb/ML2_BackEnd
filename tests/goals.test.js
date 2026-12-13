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


//GET /user/:userId/goals-------------------------------------------------------------
// Happy path: Get the goals of an existing user. Expects status 200 and the goal that exists in mockData.js
test('GET /api/user/:userId/goals - Get user goals (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/user/1/goals');
    t.is(statusCode, 200);
    t.is(body.length, 1);
    t.is(body[0].goalType, 'Maintenance');
    t.is(body[0].targetCalories, 2000);
});

// Error case: Get goals for a user that has none. Expects status 404 and an error message
test('GET /api/user/:userId/goals - Get goals of a user without goals (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.get('api/user/999/goals'));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'No goals found for this user');
});


//POST /user/:userId/goals------------------------------------------------------------
// Happy path: Create a new goal for a user. User 2 is used so the goals of user 1 stay untouched.
// Expects status 201, a success message and the new goal linked to that user
test.serial('POST /api/user/:userId/goals - Create goal (happy path)', async (t) => {
    const newGoal = { goalType: 'Weight Loss', targetCalories: 1800 };
    const { body, statusCode } = await t.context.got.post('api/user/2/goals', { json: newGoal });
    t.is(statusCode, 201);
    t.is(body.message, 'Goal created successfully');
    t.is(body.goal.userId, 2);
    t.is(body.goal.goalType, 'Weight Loss');
    t.truthy(body.goal.goalId);
});


//PUT /user/:userId/goals/:goalId-----------------------------------------------------
// Happy path: Update a specific goal. A goal is created first (for user 3) and then updated.
// Expects the new value to be saved while the goalId stays unchanged, even if a different goalId is sent
test.serial('PUT /api/user/:userId/goals/:goalId - Update goal (happy path)', async (t) => {
    const created = await t.context.got.post('api/user/3/goals', { json: { goalType: 'Bulk', targetCalories: 3000 } });
    const goalId = created.body.goal.goalId;

    const { body, statusCode } = await t.context.got.put(`api/user/3/goals/${goalId}`, { json: { targetCalories: 2500, goalId: 99 } });
    t.is(statusCode, 200);
    t.is(body.message, 'Goal updated successfully');
    t.is(body.goal.targetCalories, 2500);
    t.is(body.goal.goalId, goalId);
});

// Error case: Update a goal that does not exist. Expects status 404 and an error message
test.serial('PUT /api/user/:userId/goals/:goalId - Update nonexistent goal (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.put('api/user/1/goals/999', { json: { targetCalories: 1 } }));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'Goal not found for this user');
});


//PUT /user/:userId/goals-------------------------------------------------------------
// Happy path: Update the first goal of a user without providing a goalId. A goal is created first (for user 4)
// so the goals of user 1 stay untouched. Expects status 200 and the new value to be saved
test.serial('PUT /api/user/:userId/goals - Update first goal of a user (happy path)', async (t) => {
    await t.context.got.post('api/user/4/goals', { json: { goalType: 'Cutting', targetProtein: 150 } });

    const { body, statusCode } = await t.context.got.put('api/user/4/goals', { json: { targetProtein: 180 } });
    t.is(statusCode, 200);
    t.is(body.message, 'Goal updated successfully');
    t.is(body.goal.targetProtein, 180);
    t.is(body.goal.userId, 4);
});

// Error case: Update the goal of a user that has no goals. Expects status 404 and an error message
test.serial('PUT /api/user/:userId/goals - Update goal of a user without goals (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.put('api/user/999/goals', { json: { targetProtein: 1 } }));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'No goals found for this user');
});