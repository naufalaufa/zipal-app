const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { parseDeviceInfo, toPublicDeviceInfo } = require('../services/deviceInfo');
const { ensureLoginActivitySchema } = require('../services/loginActivitySchema');

const authenticateToken = require('../middleware/auth');
const router = express.Router();
router.get('/auth/me', authenticateToken, (req, res) => {
    db.query('SELECT id, username, role FROM users WHERE id = ?', [req.user.id], (error, rows) => {
        if (error) return res.status(500).json({ message: 'Gagal mengambil akun.' });
        if (!rows[0]) return res.status(401).json({ message: 'Akun tidak tersedia.' });
        res.set('Cache-Control', 'no-store').json({ status: 'success', data: rows[0] });
    });
});

router.post('/login', async (req, res) => {
    const { username, password, device: clientDevice } = req.body || {};
    const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';

    try {
        const [result] = await db.promise().query(sql, [username, password]);
        if (result.length > 0) {
            const user = result[0];
            const userPayload = { id: user.id, username: user.username };
            const device = parseDeviceInfo(req, clientDevice);

            const accessToken = jwt.sign(
                userPayload,
                process.env.ACCESS_TOKEN_SECRET,
                { expiresIn: '1h' }
            );
            const refreshToken = jwt.sign(
                userPayload,
                process.env.REFRESH_TOKEN_SECRET,
                { expiresIn: '7d' }
            );

            const logSql = `INSERT INTO login_activities
                (user_id, username, role, device_type, device_name, operating_system,
                 browser_name, ip_address, screen_resolution, timezone, language, user_agent)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

            try {
                await ensureLoginActivitySchema(db);
                await db.promise().query(logSql, [
                    user.id,
                    user.username,
                    user.role,
                    device.device_type,
                    device.device_name,
                    device.operating_system,
                    device.browser_name,
                    device.ip_address,
                    device.screen_resolution,
                    device.timezone,
                    device.language,
                    device.user_agent,
                ]);
                console.log(`✅ [SUKSES LOG] User ${user.username} login dari ${device.device_type}.`);
            } catch (logError) {
                console.error('❌ [ERROR LOG]', logError.sqlMessage || logError.message);
                // Login tidak boleh gagal hanya karena pencatatan audit sedang bermasalah.
            }

            res.json({
                status: 'success',
                message: 'Login Berhasil!',
                accessToken,
                refreshToken,
                data: {
                    id: user.id,
                    username: user.username,
                    role: user.role,
                    avatar: user.avatar,
                    device: toPublicDeviceInfo(device)
                }
            });
        } else {
            res
                .status(401)
                .json({ status: 'fail', message: 'Username atau Password salah!' });
        }
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

router.post('/auth/check-username', (req, res) => {
    const { username } = req.body;
    db.query(
        'SELECT id, username, avatar FROM users WHERE username = ?',
        [username],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.length > 0) {
                res.json({
                    status: 'success',
                    message: 'Username ditemukan',
                    user: result[0]
                });
            } else {
                res
                    .status(404)
                    .json({ status: 'fail', message: 'Username tidak terdaftar!' });
            }
        }
    );
});

router.post('/auth/reset-password', (req, res) => {
    const { username, newPassword } = req.body;
    if (!newPassword || newPassword.length < 3) {
        return res
            .status(400)
            .json({ status: 'fail', message: 'Password terlalu pendek!' });
    }

    db.query(
        'UPDATE users SET password = ? WHERE username = ?',
        [newPassword, username],
        err => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({
                status: 'success',
                message: 'Password berhasil diubah!'
            });
        }
    );
});

module.exports = router;

