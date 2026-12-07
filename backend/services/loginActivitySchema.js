let schemaPromise;

const columnDefinitions = {
    device_type: "VARCHAR(30) NULL AFTER role",
    device_name: "VARCHAR(120) NULL AFTER device_type",
    operating_system: "VARCHAR(100) NULL AFTER device_name",
    browser_name: "VARCHAR(100) NULL AFTER operating_system",
    ip_address: "VARCHAR(45) NULL AFTER browser_name",
    screen_resolution: "VARCHAR(30) NULL AFTER ip_address",
    timezone: "VARCHAR(100) NULL AFTER screen_resolution",
    language: "VARCHAR(35) NULL AFTER timezone",
    user_agent: "TEXT NULL AFTER language",
};

const ensureLoginActivitySchema = pool => {
    if (schemaPromise) return schemaPromise;

    schemaPromise = (async () => {
        const database = pool.promise();
        await database.query(`CREATE TABLE IF NOT EXISTS login_activities (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            username VARCHAR(100) NOT NULL,
            role VARCHAR(30) NOT NULL,
            login_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB`);

        const [columns] = await database.query(
            "SELECT column_name FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'login_activities'"
        );
        const existingColumns = new Set(columns.map(column => column.COLUMN_NAME || column.column_name));

        for (const [columnName, definition] of Object.entries(columnDefinitions)) {
            if (!existingColumns.has(columnName)) {
                await database.query(`ALTER TABLE login_activities ADD COLUMN ${columnName} ${definition}`);
            }
        }

        const [indexes] = await database.query(
            "SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'login_activities' AND index_name = 'idx_login_activities_login_at'"
        );
        if (!indexes.length) {
            await database.query('ALTER TABLE login_activities ADD INDEX idx_login_activities_login_at (login_at)');
        }
    })().catch(error => {
        schemaPromise = undefined;
        throw error;
    });

    return schemaPromise;
};

module.exports = { ensureLoginActivitySchema };
