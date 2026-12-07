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
  ]

  for (const [pattern, name] of browsers) {
    const match = userAgent.match(pattern)
    if (match) return `${name} ${match[1]}`
  }
  return 'Browser tidak diketahui'
}

const operatingSystemFromUserAgent = userAgent => {
  let match = userAgent.match(/Windows NT ([\d.]+)/i)
  if (match) return match[1] === '10.0' ? 'Windows 10/11' : `Windows ${match[1]}`
  match = userAgent.match(/Android[\s/]([\d.]+)/i)
  if (match) return `Android ${match[1]}`
  match = userAgent.match(/(?:iPhone OS|CPU (?:iPhone )?OS) ([\d_]+)/i)
  if (match) return `iOS/iPadOS ${match[1].replace(/_/g, '.')}`
  match = userAgent.match(/Mac OS X ([\d_]+)/i)
  if (match) return `macOS ${match[1].replace(/_/g, '.')}`
  if (/CrOS/i.test(userAgent)) return 'ChromeOS'
  if (/Linux/i.test(userAgent)) return 'Linux'
  return navigator.platform || 'OS tidak diketahui'
}

const deviceTypeFromBrowser = userAgent => {
  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent)) return 'Tablet'
  if (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent)) return 'Tablet'
  if (/MacIntel/i.test(navigator.platform) && navigator.maxTouchPoints > 1) return 'Tablet'
  if (/Mobi|iPhone|iPod|Windows Phone/i.test(userAgent)) return 'Handphone'
  return 'Laptop / PC'
}

const deviceNameFromBrowser = (userAgent, type) => {
  if (/iPad/i.test(userAgent)) return 'Apple iPad'
  if (/iPhone/i.test(userAgent)) return 'Apple iPhone'
  const androidModel = userAgent.match(/Android[^;]*;\s*(?:[a-z]{2}[-_][a-z]{2};\s*)?([^;)]+?)(?:\s+Build\/|;\s*wv\)|\))/i)
  if (androidModel?.[1]) return androidModel[1].replace(/;\s*wv$/i, '').trim()
  if (/Windows/i.test(userAgent)) return 'Perangkat Windows'
  if (/Macintosh|MacIntel/i.test(`${userAgent} ${navigator.platform}`)) return 'Apple Mac'
  if (/CrOS/i.test(userAgent)) return 'Chromebook'
  if (/Linux/i.test(userAgent)) return 'Perangkat Linux'
  return type
}

export const getCurrentDeviceSummary = () => {
  const userAgent = navigator.userAgent || ''
  const type = deviceTypeFromBrowser(userAgent)
  return {
    type,
    name: deviceNameFromBrowser(userAgent, type),
    operatingSystem: operatingSystemFromUserAgent(userAgent),
    browser: browserFromUserAgent(userAgent),
    screenResolution: window.screen ? `${window.screen.width} × ${window.screen.height}` : null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    language: navigator.language || null,
    ipAddress: null,
  }
}

export const collectDeviceMetadata = async () => {
  const metadata = {
    platform: navigator.userAgentData?.platform || navigator.platform || '',
    mobile: navigator.userAgentData?.mobile || false,
    model: '',
    platformVersion: '',
    screenWidth: window.screen?.width || null,
    screenHeight: window.screen?.height || null,
    touchPoints: navigator.maxTouchPoints || 0,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    language: navigator.language || '',
  }

  if (navigator.userAgentData?.getHighEntropyValues) {
    try {
      const details = await navigator.userAgentData.getHighEntropyValues([
        'model',
        'platformVersion',
      ])
      metadata.model = details.model || ''
      metadata.platformVersion = details.platformVersion || ''
    } catch {
      // Metadata dasar tetap cukup ketika browser menolak Client Hints tambahan.
    }
  }

  return metadata
}
