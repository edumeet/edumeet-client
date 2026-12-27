import bowser from 'bowser';

export const browserInfo = bowser.getParser(navigator.userAgent);

export interface DeviceInfo {
	flag: 'chrome' | 'firefox' | 'safari' | 'opera' | 'edge' | 'unknown';
	os: string; // ios, android, linux...
	platform: string; // mobile, desktop, tablet
	name: string;
	version: string;
}

export const supportedBrowsers = {
	'safari': '>=16.4',
	'firefox': '>=110',
	'chrome': '>=110',
	'chromium': '>=110',
	'opera': '>=96',
	'edge': '>=110',
	'samsung internet for android': '>=20',
	'vivaldi': '>=6.0',
	'uc browser': '>=13',
	'naver whale browser': '>=3',
};

// Safari on an iPad sends a Mac user agent; a Mac has no touch screen.
export const isIpadWithMacUserAgent = (): boolean => browserInfo.getOSName(true) === 'macos' && navigator.maxTouchPoints > 1;

// Chrome on an Android tablet with a large screen asks for the desktop site and sends the user agent of a Linux
// desktop. A Linux laptop with a touch screen answers true here as well. Not part of deviceInfo().platform.
export const isTouchDeviceWithLinuxUserAgent = (): boolean => browserInfo.getOSName(true) === 'linux' && navigator.maxTouchPoints > 1;

export const deviceInfo = (): DeviceInfo => {
	let flag;

	if (browserInfo.satisfies({ chrome: '>=0', chromium: '>=0' }))
		flag = 'chrome';
	else if (browserInfo.satisfies({ firefox: '>=0' }))
		flag = 'firefox';
	else if (browserInfo.satisfies({ safari: '>=0' }))
		flag = 'safari';
	else if (browserInfo.satisfies({ opera: '>=0' }))
		flag = 'opera';
	else if (browserInfo.satisfies({ edge: '>=0' }))
		flag = 'edge';
	else
		flag = 'unknown';

	return {
		flag,
		os: browserInfo.getOSName(true), // ios, android, linux...
		platform: isIpadWithMacUserAgent() ? 'tablet' : browserInfo.getPlatformType(true), // mobile, desktop, tablet
		name: browserInfo.getBrowserName(true),
		version: browserInfo.getBrowserVersion()
	} as DeviceInfo;
};