const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

test('login records parsed device metadata and returns it to the active session', async t => {
    const databaseModule = require.resolve('../config/db');
    const schemaModule = require.resolve('../services/loginActivitySchema');
    const routeModule = require.resolve('../routes/auth');
    let insertedValues;

    const database = {
        promise: () => ({
            query: async (sql, values) => {
                if (/SELECT \* FROM users/i.test(sql)) {
                    return [[{
                        id: 3,
                        username: 'zipaladmin',
                        password: 'secret',
                        role: 'admin',
                        avatar: 'avatar.png',
                    }]];
                }
                if (/INSERT INTO login_activities/i.test(sql)) {
                    insertedValues = values;
                    return [{ insertId: 99 }];
                }
                throw new Error(`Unexpected query: ${sql}`);
            },
        }),
        query() {
            throw new Error('Callback query should not run during login');
        },
    };

    require.cache[databaseModule] = { id: databaseModule, filename: databaseModule, loaded: true, exports: database };
    require.cache[schemaModule] = {
        id: schemaModule,
        filename: schemaModule,
        loaded: true,
        exports: { ensureLoginActivitySchema: async () => {} },
    };
    delete require.cache[routeModule];

    const previousAccessSecret = process.env.ACCESS_TOKEN_SECRET;
    const previousRefreshSecret = process.env.REFRESH_TOKEN_SECRET;
    process.env.ACCESS_TOKEN_SECRET = 'login-device-access-secret';
    process.env.REFRESH_TOKEN_SECRET = 'login-device-refresh-secret';
    t.after(() => {
        delete require.cache[routeModule];
        delete require.cache[schemaModule];
        delete require.cache[databaseModule];
        if (previousAccessSecret === undefined) delete process.env.ACCESS_TOKEN_SECRET;
        else process.env.ACCESS_TOKEN_SECRET = previousAccessSecret;
        if (previousRefreshSecret === undefined) delete process.env.REFRESH_TOKEN_SECRET;
        else process.env.REFRESH_TOKEN_SECRET = previousRefreshSecret;
    });

    const app = express();
    app.use(express.json());
    app.use(require('../routes/auth'));
    const server = await new Promise(resolve => {
        const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    });
    t.after(() => {
        server.closeAllConnections();
        server.close();
    });

    const originalLog = console.log;
    console.log = () => {};
    let response;
    try {
        response = await fetch(`http://127.0.0.1:${server.address().port}/login`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'user-agent': 'Mozilla/5.0 (Linux; Android 14; SM-S928B Build/UP1A.231005.007) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36',
                'x-forwarded-for': '203.0.113.20',
            },
            body: JSON.stringify({
                username: 'zipaladmin',
                password: 'secret',
                device: {
                    screenWidth: 412,
                    screenHeight: 915,
                    timezone: 'Asia/Bangkok',
                    language: 'id-ID',
                    touchPoints: 5,
                },
            }),
        });
    } finally {
        console.log = originalLog;
    }

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, 'success');
    assert.equal(body.data.device.type, 'Handphone');
    assert.equal(body.data.device.name, 'SM-S928B');
    assert.equal(body.data.device.screenResolution, '412 × 915');
    assert.equal(body.data.device.ipAddress, '203.0.113.20');
    assert.equal(insertedValues[0], 3);
    assert.equal(insertedValues[3], 'Handphone');
    assert.equal(insertedValues[4], 'SM-S928B');
    assert.equal(insertedValues[7], '203.0.113.20');
});
