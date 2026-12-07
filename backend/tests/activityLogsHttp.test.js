const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');

test('activity logs stay admin-only and apply an inclusive date range', async t => {
    const databaseModule = require.resolve('../config/db');
    const schemaModule = require.resolve('../services/loginActivitySchema');
    const routeModule = require.resolve('../routes/admin');
    const logRows = [{ id: 1, username: 'zipaladmin', device_type: 'Laptop / PC', login_at: '2026-12-07 21:17:00' }];
    let accountRole = 'admin';
    let logQuery;
    let logValues;

    const database = {
        promise: () => ({
            query: async (sql, values = []) => {
                if (/SELECT role FROM users/i.test(sql)) return [[{ role: accountRole }]];
                if (/FROM login_activities/i.test(sql)) {
                    logQuery = sql;
                    logValues = values;
                    return [logRows];
                }
                throw new Error(`Unexpected query: ${sql}`);
            },
        }),
    };

    require.cache[databaseModule] = { id: databaseModule, filename: databaseModule, loaded: true, exports: database };
    require.cache[schemaModule] = {
        id: schemaModule,
        filename: schemaModule,
        loaded: true,
        exports: { ensureLoginActivitySchema: async () => {} },
    };
    delete require.cache[routeModule];

    const previousSecret = process.env.ACCESS_TOKEN_SECRET;
    process.env.ACCESS_TOKEN_SECRET = 'activity-log-test-secret';
    t.after(() => {
        delete require.cache[routeModule];
        delete require.cache[schemaModule];
        delete require.cache[databaseModule];
        if (previousSecret === undefined) delete process.env.ACCESS_TOKEN_SECRET;
        else process.env.ACCESS_TOKEN_SECRET = previousSecret;
    });

    const app = express();
    app.use(require('../routes/admin'));
    const server = await new Promise(resolve => {
        const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    });
    t.after(() => {
        server.closeAllConnections();
        server.close();
    });

    const token = jwt.sign({ id: 3, username: 'zipaladmin' }, process.env.ACCESS_TOKEN_SECRET);
    const baseUrl = `http://127.0.0.1:${server.address().port}/activity-logs`;
    const headers = { Authorization: `Bearer ${token}` };

    assert.equal((await fetch(baseUrl)).status, 401);

    accountRole = 'user';
    assert.equal((await fetch(baseUrl, { headers })).status, 403);
    accountRole = 'admin';

    const invalidResponse = await fetch(`${baseUrl}?startDate=2026-02-30`, { headers });
    assert.equal(invalidResponse.status, 400);

    const reversedResponse = await fetch(`${baseUrl}?startDate=2026-12-08&endDate=2026-12-07`, { headers });
    assert.equal(reversedResponse.status, 400);

    const response = await fetch(`${baseUrl}?startDate=2026-12-01&endDate=2026-12-07`, { headers });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).data, logRows);
    assert.match(logQuery, /login_activities\.login_at >= \?/);
    assert.match(logQuery, /login_activities\.login_at < DATE_ADD\(\?, INTERVAL 1 DAY\)/);
    assert.deepEqual(logValues, ['2026-12-01 00:00:00', '2026-12-07']);

    const legacyResponse = await fetch(`http://127.0.0.1:${server.address().port}/admin/activity-logs`, { headers });
    assert.equal(legacyResponse.status, 200);
});
