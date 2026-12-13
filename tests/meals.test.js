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


//GET /users/:userId/meals------------------------------------------------------------
// Happy path: Get the meals of a user. Expects status 200 and the meal that exists in mockData.js
test('GET /api/users/:userId/meals - Get user meals (happy path)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/users/1/meals');
    t.is(statusCode, 200);
    t.is(body.length, 1);
    t.is(body[0].mealType, 'Breakfast');
    t.is(body[0].totalCalories, 350);
});

// Edge case: Get the meals of a user that has none. Expects status 200 and an empty list (not an error)
test('GET /api/users/:userId/meals - Get meals of a user without meals (empty list)', async (t) => {
    const { body, statusCode } = await t.context.got.get('api/users/999/meals');
    t.is(statusCode, 200);
    t.deepEqual(body, []);
});


//POST /users/:userId/meal------------------------------------------------------------
// Happy path: Log a new meal. User 2 is used so the meals of user 1 stay untouched.
// Expects status 201, a success message and the new meal linked to that user
test.serial('POST /api/users/:userId/meal - Log meal (happy path)', async (t) => {
    const newMeal = { mealType: 'Lunch', totalCalories: 600 };
    const { body, statusCode } = await t.context.got.post('api/users/2/meal', { json: newMeal });
    t.is(statusCode, 201);
    t.is(body.message, 'Meal logged successfully');
    t.is(body.meal.userId, 2);
    t.is(body.meal.mealType, 'Lunch');
    t.truthy(body.meal.mealId);

    // Verify that the meal now appears in the user's list
    const check = await t.context.got.get('api/users/2/meals');
    t.is(check.body.length, 1);
});


//PUT /users/:userId/meal/:mealId and /meals/:mealId----------------------------------
// Happy path: Update a meal using the singular path (/meal/:mealId). A meal is created first (for user 7).
// Expects the new value to be saved while the mealId stays unchanged, even if a different one is sent
test.serial('PUT /api/users/:userId/meal/:mealId - Update meal (happy path)', async (t) => {
    const created = await t.context.got.post('api/users/7/meal', { json: { mealType: 'Dinner', totalCalories: 700 } });
    const mealId = created.body.meal.mealId;

    const { body, statusCode } = await t.context.got.put(`api/users/7/meal/${mealId}`, { json: { totalCalories: 999, mealId: 77 } });
    t.is(statusCode, 200);
    t.is(body.message, 'Meal updated successfully');
    t.is(body.meal.totalCalories, 999);
    t.is(body.meal.mealId, mealId);
});

// Happy path: Update a meal using the alternative plural path (/meals/:mealId). A meal is created first (for user 8)
test.serial('PUT /api/users/:userId/meals/:mealId - Update meal with plural path (happy path)', async (t) => {
    const created = await t.context.got.post('api/users/8/meal', { json: { mealType: 'Snack', totalCalories: 200 } });
    const mealId = created.body.meal.mealId;

    const { body, statusCode } = await t.context.got.put(`api/users/8/meals/${mealId}`, { json: { totalCalories: 250 } });
    t.is(statusCode, 200);
    t.is(body.meal.totalCalories, 250);
});

// Error case: Update a meal that does not exist. Expects status 404 and an error message
test.serial('PUT /api/users/:userId/meal/:mealId - Update nonexistent meal (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.put('api/users/1/meal/999', { json: { totalCalories: 1 } }));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'Meal not found for this user');
});


//DELETE /users/:userId/meal/:mealId and /meals/:mealId-------------------------------
// Happy path: Delete a meal using the singular path (/meal/:mealId). A meal is created first (for user 9).
// Expects status 200, a success message and the user's meal list to be empty afterwards
test.serial('DELETE /api/users/:userId/meal/:mealId - Delete meal (happy path)', async (t) => {
    const created = await t.context.got.post('api/users/9/meal', { json: { mealType: 'Breakfast' } });
    const mealId = created.body.meal.mealId;

    const { body, statusCode } = await t.context.got.delete(`api/users/9/meal/${mealId}`);
    t.is(statusCode, 200);
    t.is(body.message, 'Meal deleted successfully');

    // Verify that the meal was removed
    const check = await t.context.got.get('api/users/9/meals');
    t.deepEqual(check.body, []);
});

// Happy path: Delete a meal using the alternative plural path (/meals/:mealId). A meal is created first (for user 10)
test.serial('DELETE /api/users/:userId/meals/:mealId - Delete meal with plural path (happy path)', async (t) => {
    const created = await t.context.got.post('api/users/10/meal', { json: { mealType: 'Lunch' } });
    const mealId = created.body.meal.mealId;

    const { body, statusCode } = await t.context.got.delete(`api/users/10/meals/${mealId}`);
    t.is(statusCode, 200);
    t.is(body.message, 'Meal deleted successfully');
});

// Error case: Delete a meal that does not exist. Expects status 404 and an error message
test.serial('DELETE /api/users/:userId/meal/:mealId - Delete nonexistent meal (error case)', async (t) => {
    const error = await t.throwsAsync(() => t.context.got.delete('api/users/1/meal/999'));
    t.is(error.response.statusCode, 404);
    t.is(error.response.body.error, 'Meal not found for this user');
});