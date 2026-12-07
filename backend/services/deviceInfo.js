const cleanText = (value, maximumLength = 255) =>
    typeof value === 'string' ? value.trim().slice(0, maximumLength) : '';

const browserFromUserAgent = userAgent => {
    const browsers = [
        [/SamsungBrowser\/([\d.]+)/i, 'Samsung Internet'],
        [/EdgA?\/([\d.]+)/i, 'Microsoft Edge'],
        [/EdgiOS\/([\d.]+)/i, 'Microsoft Edge'],
        [/OPR\/([\d.]+)/i, 'Opera'],
        [/CriOS\/([\d.]+)/i, 'Google Chrome'],
        [/Chrome\/([\d.]+)/i, 'Google Chrome'],
        [/FxiOS\/([\d.]+)/i, 'Mozilla Firefox'],
        [/Firefox\/([\d.]+)/i, 'Mozilla Firefox'],
        [/Version\/([\d.]+).*Safari/i, 'Safari'],
    ];

    for (const [pattern, name] of browsers) {
        const match = userAgent.match(pattern);
        if (match) return `${name} ${match[1]}`;
    }
    return 'Browser tidak diketahui';
};

const windowsName = version => ({
    '10.0': 'Windows 10/11',
    '6.3': 'Windows 8.1',
    '6.2': 'Windows 8',
    '6.1': 'Windows 7',
})[version] || `Windows ${version}`;

const operatingSystemFrom = (userAgent, metadata) => {
    const clientPlatform = cleanText(metadata.platform, 60);
    const platformVersion = cleanText(metadata.platformVersion, 40);

    if (/Windows/i.test(clientPlatform) && platformVersion) {
        const majorVersion = Number(platformVersion.split('.')[0]);
        return Number.isFinite(majorVersion) && majorVersion >= 13
            ? 'Windows 11'
            : 'Windows 10';
    }

    let match = userAgent.match(/Windows NT ([\d.]+)/i);
    if (match) return windowsName(match[1]);
    match = userAgent.match(/Android[\s/]([\d.]+)/i);
    if (match) return `Android ${match[1]}`;
    match = userAgent.match(/(?:iPhone OS|CPU (?:iPhone )?OS) ([\d_]+)/i);
    if (match) return `iOS/iPadOS ${match[1].replace(/_/g, '.')}`;
    match = userAgent.match(/Mac OS X ([\d_]+)/i);
    if (match) return `macOS ${match[1].replace(/_/g, '.')}`;
    if (/CrOS/i.test(userAgent)) return 'ChromeOS';
    if (/Linux/i.test(userAgent)) return 'Linux';
    if (clientPlatform) return clientPlatform;
    return 'OS tidak diketahui';
};

const deviceTypeFrom = (userAgent, metadata) => {
    const touchPoints = Number(metadata.touchPoints) || 0;
    const clientPlatform = cleanText(metadata.platform, 60);
    const reportsMobile = metadata.mobile === true;

    if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent)) return 'Tablet';
    if (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent)) return 'Tablet';
    if (/MacIntel/i.test(clientPlatform) && touchPoints > 1) return 'Tablet';
    if (reportsMobile || /Mobi|iPhone|iPod|Windows Phone/i.test(userAgent)) return 'Handphone';
    if (userAgent || clientPlatform) return 'Laptop / PC';
    return 'Tidak diketahui';
};

const deviceNameFrom = (userAgent, metadata, deviceType) => {
    const clientModel = cleanText(metadata.model, 100);
    if (clientModel) return clientModel;
    if (/iPad/i.test(userAgent)) return 'Apple iPad';
    if (/iPhone/i.test(userAgent)) return 'Apple iPhone';

    const androidModel = userAgent.match(/Android[^;]*;\s*(?:[a-z]{2}[-_][a-z]{2};\s*)?([^;)]+?)(?:\s+Build\/|;\s*wv\)|\))/i);
    if (androidModel && androidModel[1]) {
        const model = cleanText(androidModel[1].replace(/;\s*wv$/i, ''), 100);
        if (model && !/^Android$/i.test(model)) return model;
    }

    if (/Windows/i.test(userAgent) || /Windows/i.test(metadata.platform || '')) return 'Perangkat Windows';
    if (/Macintosh|MacIntel/i.test(`${userAgent} ${metadata.platform || ''}`)) return 'Apple Mac';
    if (/CrOS/i.test(userAgent)) return 'Chromebook';
    if (/Linux/i.test(userAgent)) return 'Perangkat Linux';
    return deviceType === 'Laptop / PC' ? 'Laptop / PC' : deviceType;
};

const requestUserAgent = request => {
    if (typeof request.get === 'function') return request.get('user-agent') || '';
    return request.headers?.['user-agent'] || '';
};

const clientIpFromRequest = request => {
    const forwarded = request.headers?.['x-forwarded-for'];
    const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
    const rawIp = firstForwarded || request.ip || request.socket?.remoteAddress || '';
    return cleanText(rawIp.replace(/^::ffff:/, ''), 45) || null;
};

const screenResolutionFrom = metadata => {
    const width = Number(metadata.screenWidth);
    const height = Number(metadata.screenHeight);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
    return `${Math.round(width)} × ${Math.round(height)}`;
};

const parseDeviceInfo = (request = {}, clientMetadata = {}) => {
    const metadata = clientMetadata && typeof clientMetadata === 'object' ? clientMetadata : {};
    const userAgent = cleanText(requestUserAgent(request), 1000);
    const deviceType = deviceTypeFrom(userAgent, metadata);

    return {
        device_type: deviceType,
        device_name: cleanText(deviceNameFrom(userAgent, metadata, deviceType), 120),
        operating_system: cleanText(operatingSystemFrom(userAgent, metadata), 100),
        browser_name: cleanText(browserFromUserAgent(userAgent), 100),
        ip_address: clientIpFromRequest(request),
        user_agent: userAgent || null,
        screen_resolution: screenResolutionFrom(metadata),
        timezone: cleanText(metadata.timezone, 100) || null,
        language: cleanText(metadata.language, 35) || null,
    };
};

const toPublicDeviceInfo = device => ({
    type: device.device_type,
    name: device.device_name,
    operatingSystem: device.operating_system,
    browser: device.browser_name,
    ipAddress: device.ip_address,
    screenResolution: device.screen_resolution,
    timezone: device.timezone,
    language: device.language,
});

module.exports = { parseDeviceInfo, toPublicDeviceInfo };
