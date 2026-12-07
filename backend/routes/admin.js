const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');
const { ensureLoginActivitySchema } = require('../services/loginActivitySchema');

const router = express.Router();

const isValidDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return parsed.getUTCFullYear() === year
        && parsed.getUTCMonth() === month - 1
        && parsed.getUTCDate() === day;
};

router.get(['/activity-logs', '/admin/activity-logs'], authenticateToken, async (req, res) => {
    try {
        const [userResult] = await db.promise().query('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (userResult.length === 0 || userResult[0].role !== 'admin') {
            return res.status(403).json({
                status: 'fail',
                message: 'Akses ditolak. Halaman Log Activities hanya tersedia untuk Administrator.'
            });
        }

        const { startDate, endDate } = req.query;
        if ((startDate && !isValidDate(startDate)) || (endDate && !isValidDate(endDate))) {
            return res.status(400).json({ status: 'fail', message: 'Format tanggal harus YYYY-MM-DD.' });
        }
        if (startDate && endDate && startDate > endDate) {
            return res.status(400).json({ status: 'fail', message: 'Tanggal awal tidak boleh melewati tanggal akhir.' });
        }

        await ensureLoginActivitySchema(db);
        const conditions = [];
        const values = [];
        if (startDate) {
            conditions.push('login_activities.login_at >= ?');
            values.push(`${startDate} 00:00:00`);
        }
        if (endDate) {
            conditions.push('login_activities.login_at < DATE_ADD(?, INTERVAL 1 DAY)');
            values.push(endDate);
        }

        const logSql = `
            SELECT login_activities.*, users.avatar 
            FROM login_activities 
            LEFT JOIN users ON login_activities.user_id = users.id
            ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
            ORDER BY login_activities.login_at DESC
        `;
        const [logResults] = await db.promise().query(logSql, values);
        return res.json({
            status: 'success',
            data: logResults,
            filters: { startDate: startDate || null, endDate: endDate || null }
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

module.exports = router;

