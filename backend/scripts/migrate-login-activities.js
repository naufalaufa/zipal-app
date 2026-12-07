require('dotenv').config();

const database = require('../config/db');
const { ensureLoginActivitySchema } = require('../services/loginActivitySchema');

ensureLoginActivitySchema(database)
    .then(() => console.log('✅ Schema login activities siap digunakan.'))
    .catch(error => {
        console.error('❌ Migrasi login activities gagal:', error.message);
        process.exitCode = 1;
    })
    .finally(() => database.end());
