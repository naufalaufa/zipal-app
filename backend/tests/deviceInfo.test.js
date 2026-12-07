const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDeviceInfo, toPublicDeviceInfo } = require('../services/deviceInfo');

const requestWith = (userAgent, forwardedFor = '203.0.113.10') => ({
    headers: { 'user-agent': userAgent, 'x-forwarded-for': `${forwardedFor}, 10.0.0.1` },
});

test('detects a Windows laptop/PC with Chrome and client details', () => {
    const device = parseDeviceInfo(requestWith(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'
    ), {
        platform: 'Windows', platformVersion: '15.0.0', screenWidth: 1920, screenHeight: 1080,
        timezone: 'Asia/Bangkok', language: 'id-ID',
    });

    assert.equal(device.device_type, 'Laptop / PC');
    assert.equal(device.device_name, 'Perangkat Windows');
    assert.equal(device.operating_system, 'Windows 11');
    assert.equal(device.browser_name, 'Google Chrome 131.0.0.0');
    assert.equal(device.screen_resolution, '1920 × 1080');
    assert.equal(device.ip_address, '203.0.113.10');
});

test('detects Android phones and keeps the device model', () => {
    const device = parseDeviceInfo(requestWith(
        'Mozilla/5.0 (Linux; Android 14; SM-S928B Build/UP1A.231005.007) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36'
    ), { screenWidth: 412, screenHeight: 915, touchPoints: 5 });

    assert.equal(device.device_type, 'Handphone');
    assert.equal(device.device_name, 'SM-S928B');
    assert.equal(device.operating_system, 'Android 14');
});

test('detects iPads as tablets and maps safe response fields', () => {
    const device = parseDeviceInfo(requestWith(
        'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1'
    ), { timezone: 'Asia/Jakarta', language: 'id-ID' });
    const publicInfo = toPublicDeviceInfo(device);

    assert.equal(publicInfo.type, 'Tablet');
    assert.equal(publicInfo.name, 'Apple iPad');
    assert.equal(publicInfo.operatingSystem, 'iOS/iPadOS 17.5');
    assert.equal(publicInfo.browser, 'Safari 17.5');
    assert.equal(publicInfo.timezone, 'Asia/Jakarta');
    assert.equal(publicInfo.user_agent, undefined);
});
