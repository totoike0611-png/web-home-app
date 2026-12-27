// src/core/config.ts
var MM_PER_INCH = 25.4;
var DEFAULT_CONFIG = freeze({
	camera: {
		place: "auto",
		base: "auto",
		mountFrame: "screen",
		besideMm: 0,
		offsetXMm: null,
		offsetYMm: null,
		fovDeg: 67,
		mirror: false
	},
	screen: {
		sizeMode: "auto",
		widthMm: 344,
		heightMm: 194,
		diagonalInches: 15.6,
		tiltMode: "auto",
		tiltDeg: 0,
		maxRoomLeanDeg: 90
	},
	tracking: {
		mode: "auto",
		smoothing: "balanced",
		easeSec: .3,
		briskMmPerSec: 60,
		goingMmPerSec: 110,
		predictionMs: "auto",
		ipdMm: 63,
		gyroSensitivity: 1,
		gyroRecenterSec: 8,
		idle: "auto"
	}
});
var option = (value, labelJa, labelEn) => ({
	value,
	labelJa,
	labelEn
});
/** Every setting, in the order in which a settings page shows them. Validation follows it too. */
var CONFIG_SCHEMA = freeze([
	{
		path: "camera.place",
		type: "enum",
		labelJa: "カメラの位置",
		labelEn: "Camera position",
		descriptionJa: "画面から見てカメラがどこにあるか。自動ではスマートフォンやタブレットの機種から決めます。",
		descriptionEn: "Where the camera is around the screen. Automatic knows it from the model of the phone or tablet.",
		options: [
			option("auto", "自動（機種から特定）", "Automatic (from the device)"),
			option("top-left", "左上", "Top left"),
			option("top", "上", "Top"),
			option("top-right", "右上", "Top right"),
			option("left", "左", "Left"),
			option("center", "中央", "Centre"),
			option("right", "右", "Right"),
			option("bottom-left", "左下", "Bottom left"),
			option("bottom", "下", "Bottom"),
			option("bottom-right", "右下", "Bottom right")
		]
	},
	{
		path: "camera.base",
		type: "enum",
		labelJa: "カメラの底の向き",
		labelEn: "Camera base points",
		descriptionJa: "見る人から見て、カメラの底がどちらを向いているか。自動では端末の持ち方に合わせます。",
		descriptionEn: "Where the bottom of the camera points as you see it. Automatic follows how the device is held.",
		options: [
			option("auto", "自動", "Automatic"),
			option("down", "下", "Down"),
			option("left", "左", "Left"),
			option("up", "上", "Up"),
			option("right", "右", "Right")
		]
	},
	{
		path: "camera.mountFrame",
		type: "enum",
		labelJa: "カメラの固定先",
		labelEn: "Camera is fixed to",
		descriptionJa: "画面を傾けたとき、カメラも一緒に傾くか、机に水平なままか。",
		descriptionEn: "Whether the camera tilts with the screen or stays level on the desk.",
		options: [option("screen", "画面と一体", "The screen"), option("level", "机に水平", "The desk (level)")]
	},
	{
		path: "camera.besideMm",
		type: "number",
		min: -50,
		max: 500,
		step: 1,
		unit: "mm",
		labelJa: "画面の端からカメラまで",
		labelEn: "Distance from the screen edge",
		descriptionJa: "画面の端からレンズまでの距離。画面の内側にあるときはマイナス。",
		descriptionEn: "From the edge of the screen to the lens. Negative when the lens is inside the screen."
	},
	{
		path: "camera.offsetXMm",
		type: "number",
		min: -2e3,
		max: 2e3,
		step: 1,
		unit: "mm",
		special: {
			value: null,
			labelJa: "位置から計算",
			labelEn: "From the position"
		},
		labelJa: "カメラの横位置",
		labelEn: "Camera offset, sideways",
		descriptionJa: "画面の中心から右へ何 mm か。",
		descriptionEn: "Millimetres to the right of the middle of the screen."
	},
	{
		path: "camera.offsetYMm",
		type: "number",
		min: -2e3,
		max: 2e3,
		step: 1,
		unit: "mm",
		special: {
			value: null,
			labelJa: "位置から計算",
			labelEn: "From the position"
		},
		labelJa: "カメラの縦位置",
		labelEn: "Camera offset, upwards",
		descriptionJa: "画面の中心から上へ何 mm か。",
		descriptionEn: "Millimetres above the middle of the screen."
	},
	{
		path: "camera.fovDeg",
		type: "number",
		min: 20,
		max: 150,
		step: .5,
		unit: "°",
		labelJa: "カメラの画角",
		labelEn: "Camera field of view",
		descriptionJa: "映像の長い辺の画角。顔までの距離の計算に使います。",
		descriptionEn: "What the longer side of the picture sees. The distance of the face depends on it."
	},
	{
		path: "camera.mirror",
		type: "boolean",
		labelJa: "左右反転したカメラ",
		labelEn: "Mirrored camera",
		descriptionJa: "カメラの映像が鏡のように左右反転しているときにオン。",
		descriptionEn: "Turn on when the camera delivers a mirrored picture."
	},
	{
		path: "screen.sizeMode",
		type: "enum",
		labelJa: "画面サイズの決め方",
		labelEn: "Screen size from",
		descriptionJa: "画面の実際の大きさをどう決めるか。",
		descriptionEn: "How the physical size of the screen is known.",
		options: [
			option("auto", "自動", "Automatic"),
			option("diagonal", "インチで指定", "Diagonal"),
			option("manual", "幅と高さで指定", "Width and height")
		]
	},
	{
		path: "screen.widthMm",
		type: "number",
		min: 30,
		max: 5e3,
		step: 1,
		unit: "mm",
		labelJa: "画面の幅",
		labelEn: "Screen width",
		descriptionJa: "表示部分の実際の幅。",
		descriptionEn: "The physical width of the drawn area."
	},
	{
		path: "screen.heightMm",
		type: "number",
		min: 30,
		max: 5e3,
		step: 1,
		unit: "mm",
		labelJa: "画面の高さ",
		labelEn: "Screen height",
		descriptionJa: "表示部分の実際の高さ。",
		descriptionEn: "The physical height of the drawn area."
	},
	{
		path: "screen.diagonalInches",
		type: "number",
		min: 2,
		max: 200,
		step: .1,
		unit: "inch",
		labelJa: "画面サイズ（対角）",
		labelEn: "Screen diagonal",
		descriptionJa: "表示部分の対角の長さ。",
		descriptionEn: "The diagonal of the drawn area."
	},
	{
		path: "screen.tiltMode",
		type: "enum",
		labelJa: "画面の角度モード",
		labelEn: "Screen angle from",
		descriptionJa: "自動ではジャイロで測り、測れないときは下の角度を使います。",
		descriptionEn: "Automatic measures it with the gyroscope and uses the angle below when it cannot.",
		options: [option("auto", "自動（ジャイロ）", "Automatic (gyroscope)"), option("fixed", "固定", "Fixed")]
	},
	{
		path: "screen.tiltDeg",
		type: "number",
		min: 0,
		max: 90,
		step: 1,
		unit: "°",
		labelJa: "画面の角度",
		labelEn: "Screen angle",
		descriptionJa: "0° は垂直、90° は机に水平に寝かせた状態。",
		descriptionEn: "0° is upright, 90° lies flat on a table."
	},
	{
		path: "screen.maxRoomLeanDeg",
		type: "number",
		min: 0,
		max: 90,
		step: 1,
		unit: "°",
		labelJa: "部屋を水平に保つ角度",
		labelEn: "Keep the room level up to",
		descriptionJa: "90° ならテーブルに寝かせても部屋は水平のままで、上から箱を覗き込む見え方になります。画面の傾きがこの角度を超えると、部屋も画面と一緒に傾きます。",
		descriptionEn: "At 90° the room stays level even on a table, where you look into the box from above. When the screen leans further than this, the room leans with it."
	},
	{
		path: "tracking.mode",
		type: "enum",
		labelJa: "トラッキング方式",
		labelEn: "Tracking",
		descriptionJa: "目の位置を何で知るか。",
		descriptionEn: "What tells where your eyes are.",
		options: [
			option("auto", "自動", "Automatic"),
			option("camera+gyro", "カメラ＋ジャイロ", "Camera and gyroscope"),
			option("camera", "カメラ", "Camera"),
			option("gyro", "ジャイロ", "Gyroscope"),
			option("external", "外部入力", "External"),
			option("pointer", "マウス・ペン", "Mouse or pen"),
			option("off", "オフ", "Off")
		]
	},
	{
		path: "tracking.smoothing",
		type: "enum",
		labelJa: "ブレ補正",
		labelEn: "Smoothing",
		descriptionJa: "くっきりは素早く追従し、なめらかは揺れを強く抑えます。",
		descriptionEn: "Crisp follows quickly, smooth holds the picture still.",
		options: [
			option("crisp", "くっきり", "Crisp"),
			option("balanced", "標準", "Balanced"),
			option("smooth", "なめらか", "Smooth"),
			option("custom", "カスタム", "Custom")
		]
	},
	{
		path: "tracking.easeSec",
		type: "number",
		min: .01,
		max: 2,
		step: .01,
		unit: "s",
		labelJa: "追従にかける時間",
		labelEn: "Easing time",
		descriptionJa: "静止しているときに追従する時間。カスタムのときだけ使います。",
		descriptionEn: "How long the picture takes to follow a head at rest. Custom smoothing only."
	},
	{
		path: "tracking.briskMmPerSec",
		type: "number",
		min: 1,
		max: 1e3,
		step: 1,
		unit: "mm/s",
		labelJa: "追従を速める速さ",
		labelEn: "Brisk speed",
		descriptionJa: "頭がこの速さで動くと追従時間が半分になります。カスタムのときだけ使います。",
		descriptionEn: "The head speed that halves the easing time. Custom smoothing only."
	},
	{
		path: "tracking.goingMmPerSec",
		type: "number",
		min: 1,
		max: 1e3,
		step: 1,
		unit: "mm/s",
		labelJa: "先読みを始める速さ",
		labelEn: "Foresight speed",
		descriptionJa: "これより速い動きは行き先を予測して描きます。カスタムのときだけ使います。",
		descriptionEn: "A faster head is drawn where it is going. Custom smoothing only."
	},
	{
		path: "tracking.predictionMs",
		type: "number",
		min: 0,
		max: 200,
		step: 1,
		unit: "ms",
		special: {
			value: "auto",
			labelJa: "自動",
			labelEn: "Automatic"
		},
		labelJa: "先読み時間",
		labelEn: "Prediction",
		descriptionJa: "表示とカメラの遅れをどれだけ先読みで補うか。",
		descriptionEn: "How much of the lag of the screen and the camera is foreseen."
	},
	{
		path: "tracking.ipdMm",
		type: "number",
		min: 40,
		max: 80,
		step: .5,
		unit: "mm",
		labelJa: "左右の目の間隔",
		labelEn: "Distance between the eyes",
		descriptionJa: "顔までの距離を測る物差しになります。平均は 63 mm。",
		descriptionEn: "The ruler for the distance of the face. 63 mm on average."
	},
	{
		path: "tracking.gyroSensitivity",
		type: "number",
		min: 0,
		max: 3,
		step: .1,
		unit: "×",
		labelJa: "ジャイロの感度",
		labelEn: "Gyroscope sensitivity",
		descriptionJa: "端末を傾けたときに景色がどれだけ動くか。",
		descriptionEn: "How far the view moves when the device turns."
	},
	{
		path: "tracking.gyroRecenterSec",
		type: "number",
		min: 0,
		max: 120,
		step: .5,
		unit: "s",
		labelJa: "正面に戻る時間",
		labelEn: "Recentering time",
		descriptionJa: "今の持ち方が正面になるまでの時間。0 で戻りません。",
		descriptionEn: "How long until the way the device is held becomes the middle. 0 is never."
	},
	{
		path: "tracking.idle",
		type: "enum",
		labelJa: "誰もいないとき",
		labelEn: "Without a viewer",
		descriptionJa: "見ている人がいないときの視点の動き。",
		descriptionEn: "What the view does when nobody is seen.",
		options: [
			option("auto", "自動", "Automatic"),
			option("wander", "ゆっくり動く", "Wander"),
			option("still", "止まる", "Stand still")
		]
	}
].map((field) => ({
	...field,
	group: field.path.split(".")[0],
	defaultValue: configValue(DEFAULT_CONFIG, field.path)
})));
/** Whole configurations for usual devices. */
var PRESETS = freeze({
	"desktop-monitor": normalizeConfig({
		camera: {
			place: "top",
			base: "down",
			besideMm: 40
		},
		screen: {
			widthMm: 531,
			heightMm: 299,
			diagonalInches: 24,
			tiltMode: "fixed"
		},
		tracking: { mode: "camera" }
	}),
	laptop: normalizeConfig({
		camera: {
			place: "top",
			base: "down",
			besideMm: 6
		},
		screen: {
			widthMm: 302,
			heightMm: 189,
			diagonalInches: 14,
			tiltMode: "fixed",
			tiltDeg: 20
		},
		tracking: { mode: "camera" }
	}),
	"phone-handheld": normalizeConfig({
		camera: {
			place: "auto",
			base: "auto",
			mountFrame: "screen",
			fovDeg: 70
		},
		screen: {
			widthMm: 65,
			heightMm: 141,
			diagonalInches: 6.1,
			tiltMode: "auto",
			tiltDeg: 30
		},
		tracking: { mode: "camera+gyro" }
	}),
	"tablet-stand": normalizeConfig({
		camera: {
			place: "auto",
			base: "auto",
			fovDeg: 70
		},
		screen: {
			widthMm: 163,
			heightMm: 227,
			diagonalInches: 11,
			tiltMode: "auto",
			tiltDeg: 45
		},
		tracking: { mode: "camera+gyro" }
	}),
	"flat-table": normalizeConfig({
		camera: {
			place: "auto",
			base: "auto",
			fovDeg: 70
		},
		screen: {
			widthMm: 163,
			heightMm: 227,
			diagonalInches: 11,
			tiltMode: "fixed",
			tiltDeg: 90
		},
		tracking: { mode: "camera+gyro" }
	})
});
function freeze(value) {
	if (typeof value === "object" && value !== null) Object.values(value).forEach(freeze);
	return Object.freeze(value);
}
/** The size of a screen from its diagonal and the shape of its picture (16 and 9, or its pixels). */
function dimensionsFromDiagonal(diagonalInches, aspectWidth, aspectHeight) {
	const unit = diagonalInches * MM_PER_INCH / Math.hypot(aspectWidth, aspectHeight);
	return {
		widthMm: aspectWidth * unit,
		heightMm: aspectHeight * unit
	};
}
/** The physical size of the drawn area, as far as it is known. */
function resolveScreenSize({ sizeMode, widthMm, heightMm, diagonalInches }, { aspect, measured } = {}) {
	if (sizeMode === "manual") return {
		widthMm,
		heightMm
	};
	if (sizeMode === "auto" && measured) return aspect ? {
		widthMm: measured.heightMm * aspect.width / aspect.height,
		heightMm: measured.heightMm
	} : { ...measured };
	const { width, height } = aspect ?? {
		width: widthMm,
		height: heightMm
	};
	return dimensionsFromDiagonal(sizeMode === "diagonal" ? diagonalInches : Math.hypot(widthMm, heightMm) / MM_PER_INCH, width, height);
}
function isObject$1(value) {
	return typeof value === "object" && value !== null;
}
function configValue(config, path) {
	const [group, key] = path.split(".");
	const values = isObject$1(config) && Object.hasOwn(config, group) ? config[group] : void 0;
	return isObject$1(values) && Object.hasOwn(values, key) ? values[key] : void 0;
}
/** The patch that sets one setting, for a control that was drawn from the schema. */
function configPatch(path, value) {
	const [group, key] = path.split(".");
	return { [group]: { [key]: value } };
}
function checked(field, value) {
	if (field.special && value === field.special.value) return field.special.value;
	switch (field.type) {
		case "enum": return field.options.find(({ value: known }) => known === value)?.value;
		case "boolean": return typeof value === "boolean" ? value : void 0;
		case "number": return typeof value === "number" && !Number.isNaN(value) ? Math.max(field.min, Math.min(field.max, value)) : void 0;
	}
}
/** A complete and valid configuration: numbers are clamped, and what makes no sense or is missing comes from `base`. */
function normalizeConfig(input, base = DEFAULT_CONFIG) {
	const config = {
		camera: {},
		screen: {},
		tracking: {}
	};
	for (const field of CONFIG_SCHEMA) {
		const [group, key] = field.path.split(".");
		const value = checked(field, configValue(input, field.path));
		config[group][key] = value === void 0 ? configValue(base, field.path) : value;
	}
	return freeze(config);
}
var MemoryStorageAdapter = class {
	items = /* @__PURE__ */ new Map();
	getItem(key) {
		return this.items.get(key) ?? null;
	}
	setItem(key, value) {
		this.items.set(key, value);
	}
	removeItem(key) {
		this.items.delete(key);
	}
};
/** `localStorage`, or the memory of this page where it is missing, denied or full. */
var BrowserLocalStorageAdapter = class {
	memory = new MemoryStorageAdapter();
	attempt(use) {
		try {
			const { localStorage } = globalThis;
			if (localStorage) return use(localStorage);
		} catch {}
		return use(this.memory);
	}
	getItem(key) {
		return this.memory.getItem(key) ?? this.attempt((storage) => storage.getItem(key));
	}
	setItem(key, value) {
		this.memory.removeItem(key);
		this.attempt((storage) => storage.setItem(key, value));
	}
	removeItem(key) {
		this.memory.removeItem(key);
		this.attempt((storage) => storage.removeItem(key));
	}
};
/** The settings. What `get()` returns is frozen and is replaced as a whole when something changes. */
var ConfigStore = class {
	config;
	initial;
	listeners = /* @__PURE__ */ new Set();
	storage;
	storageKey;
	constructor({ initial, storage, storageKey = "window-box.config" } = {}) {
		this.initial = normalizeConfig(initial);
		this.storage = storage;
		this.storageKey = storageKey;
		this.config = this.restored();
	}
	restored() {
		const kept = this.storage?.getItem(this.storageKey);
		if (!kept) return this.initial;
		try {
			return normalizeConfig(JSON.parse(kept), this.initial);
		} catch (error) {
			if (error instanceof SyntaxError) return this.initial;
			throw error;
		}
	}
	get() {
		return this.config;
	}
	/** Changes what `patch` names. Numbers are clamped; a value that makes no sense changes nothing. */
	update(patch) {
		return this.replace(normalizeConfig(patch, this.config));
	}
	/** Replaces every setting by those of the preset. */
	applyPreset(name) {
		return this.replace(PRESETS[name]);
	}
	reset() {
		return this.replace(this.initial);
	}
	/** Told after each change; returns what ends that. */
	subscribe(listener) {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}
	/** What `JSON.stringify(store)` writes. */
	toJSON() {
		return this.config;
	}
	/** Replaces every setting by those of a JSON text or its value. Throws a `SyntaxError` when the text is not JSON. */
	fromJSON(json) {
		return this.replace(normalizeConfig(typeof json === "string" ? JSON.parse(json) : json, this.initial));
	}
	replace(config) {
		const previous = this.config;
		if (CONFIG_SCHEMA.every(({ path }) => configValue(previous, path) === configValue(config, path))) return previous;
		this.config = config;
		this.storage?.setItem(this.storageKey, JSON.stringify(config));
		for (const listener of [...this.listeners]) listener(config, previous);
		return config;
	}
};
// src/core/devices.ts
var FRONT_FOV_DEG = 70;
var TABLET_FROM_PT = 600;
var camera = (place, besideMm, offsetYMm = null) => ({
	place,
	besideMm,
	offsetXMm: null,
	offsetYMm,
	fovDeg: FRONT_FOV_DEG
});
var ISLAND = camera("top", -6), NOTCH = camera("top", -5), SMALL_NOTCH = camera("top", -4.5);
var LONG_EDGE = camera("right", 4, 9);
var IPHONES = [
	{
		id: "iphone-4.7",
		name: "iPhone SE (2nd / 3rd gen) / 8",
		points: [375, 667],
		dpr: 2,
		pixels: [750, 1334],
		ppi: 326,
		camera: camera("top", 7),
		machines: {
			"iPhone 6s": "8,1",
			"iPhone 7": "9,1 9,3",
			"iPhone 8": "10,1 10,4",
			"iPhone SE (2nd gen)": "12,8",
			"iPhone SE (3rd gen)": "14,6"
		}
	},
	{
		id: "iphone-5.5",
		name: "iPhone 8 Plus",
		points: [414, 736],
		dpr: 3,
		pixels: [1080, 1920],
		ppi: 401,
		camera: camera("top", 8),
		machines: {
			"iPhone 6s Plus": "8,2",
			"iPhone 7 Plus": "9,2 9,4",
			"iPhone 8 Plus": "10,2 10,5"
		}
	},
	{
		id: "iphone-5.8",
		name: "iPhone X / XS / 11 Pro",
		points: [375, 812],
		dpr: 3,
		pixels: [1125, 2436],
		ppi: 458,
		camera: SMALL_NOTCH,
		machines: {
			"iPhone X": "10,3 10,6",
			"iPhone XS": "11,2",
			"iPhone 11 Pro": "12,3"
		}
	},
	{
		id: "iphone-mini",
		name: "iPhone 12 mini / 13 mini",
		points: [375, 812],
		dpr: 3,
		pixels: [1080, 2340],
		ppi: 476,
		camera: SMALL_NOTCH,
		machines: {
			"iPhone 12 mini": "13,1",
			"iPhone 13 mini": "14,4"
		}
	},
	{
		id: "iphone-6.1-lcd",
		name: "iPhone XR / 11",
		points: [414, 896],
		dpr: 2,
		pixels: [828, 1792],
		ppi: 326,
		camera: NOTCH,
		machines: {
			"iPhone XR": "11,8",
			"iPhone 11": "12,1"
		}
	},
	{
		id: "iphone-6.5",
		name: "iPhone XS Max / 11 Pro Max",
		points: [414, 896],
		dpr: 3,
		pixels: [1242, 2688],
		ppi: 458,
		camera: NOTCH,
		machines: {
			"iPhone XS Max": "11,4 11,6",
			"iPhone 11 Pro Max": "12,5"
		}
	},
	{
		id: "iphone-6.1-notch",
		name: "iPhone 12 / 13 / 14 / 16e",
		points: [390, 844],
		dpr: 3,
		pixels: [1170, 2532],
		ppi: 460,
		camera: NOTCH,
		machines: {
			"iPhone 12": "13,2",
			"iPhone 12 Pro": "13,3",
			"iPhone 13": "14,5",
			"iPhone 13 Pro": "14,2",
			"iPhone 14": "14,7",
			"iPhone 16e": "17,5"
		}
	},
	{
		id: "iphone-6.7-notch",
		name: "iPhone 12 Pro Max / 13 Pro Max / 14 Plus",
		points: [428, 926],
		dpr: 3,
		pixels: [1284, 2778],
		ppi: 458,
		camera: NOTCH,
		machines: {
			"iPhone 12 Pro Max": "13,4",
			"iPhone 13 Pro Max": "14,3",
			"iPhone 14 Plus": "14,8"
		}
	},
	{
		id: "iphone-6.1",
		name: "iPhone 14 Pro / 15 / 15 Pro / 16",
		points: [393, 852],
		dpr: 3,
		pixels: [1179, 2556],
		ppi: 460,
		camera: ISLAND,
		machines: {
			"iPhone 14 Pro": "15,2",
			"iPhone 15": "15,4",
			"iPhone 15 Pro": "16,1",
			"iPhone 16": "17,3"
		}
	},
	{
		id: "iphone-6.7",
		name: "iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus",
		points: [430, 932],
		dpr: 3,
		pixels: [1290, 2796],
		ppi: 460,
		camera: ISLAND,
		machines: {
			"iPhone 14 Pro Max": "15,3",
			"iPhone 15 Plus": "15,5",
			"iPhone 15 Pro Max": "16,2",
			"iPhone 16 Plus": "17,4"
		}
	},
	{
		id: "iphone-6.3",
		name: "iPhone 16 Pro / 17 / 17 Pro",
		points: [402, 874],
		dpr: 3,
		pixels: [1206, 2622],
		ppi: 460,
		camera: ISLAND,
		machines: {
			"iPhone 16 Pro": "17,1",
			"iPhone 17 Pro": "18,1",
			"iPhone 17": "18,3"
		}
	},
	{
		id: "iphone-6.9",
		name: "iPhone 16 Pro Max / 17 Pro Max",
		points: [440, 956],
		dpr: 3,
		pixels: [1320, 2868],
		ppi: 460,
		camera: ISLAND,
		machines: {
			"iPhone 16 Pro Max": "17,2",
			"iPhone 17 Pro Max": "18,2"
		}
	},
	{
		id: "iphone-air",
		name: "iPhone Air",
		points: [420, 912],
		dpr: 3,
		pixels: [1260, 2736],
		ppi: 460,
		camera: ISLAND,
		machines: { "iPhone Air": "18,4" }
	}
];
var IPADS = [
	{
		id: "ipad-mini-8.3",
		name: "iPad mini (6th gen / A17 Pro)",
		points: [744, 1133],
		dpr: 2,
		pixels: [1488, 2266],
		ppi: 326,
		camera: camera("top", 5),
		machines: {
			"iPad mini (6th gen)": "14,1 14,2",
			"iPad mini (A17 Pro)": "16,1 16,2"
		}
	},
	{
		id: "ipad-9.7",
		name: "iPad (up to 6th gen)",
		points: [768, 1024],
		dpr: 2,
		pixels: [1536, 2048],
		ppi: 264,
		camera: camera("top", 9),
		machines: {
			"iPad Air 2": "5,3 5,4",
			"iPad Pro 9.7\"": "6,3 6,4",
			"iPad (5th gen)": "6,11 6,12",
			"iPad (6th gen)": "7,5 7,6"
		}
	},
	{
		id: "ipad-mini-7.9",
		name: "iPad mini (5th gen)",
		points: [768, 1024],
		dpr: 2,
		pixels: [1536, 2048],
		ppi: 326,
		camera: camera("top", 9),
		machines: {
			"iPad mini 4": "5,1 5,2",
			"iPad mini (5th gen)": "11,1 11,2"
		}
	},
	{
		id: "ipad-10.2",
		name: "iPad (7th–9th gen)",
		points: [810, 1080],
		dpr: 2,
		pixels: [1620, 2160],
		ppi: 264,
		camera: camera("top", 9),
		machines: {
			"iPad (7th gen)": "7,11 7,12",
			"iPad (8th gen)": "11,6 11,7",
			"iPad (9th gen)": "12,1 12,2"
		}
	},
	{
		id: "ipad-10.5",
		name: "iPad Air (3rd gen) / iPad Pro 10.5\"",
		points: [834, 1112],
		dpr: 2,
		pixels: [1668, 2224],
		ppi: 264,
		camera: camera("top", 8),
		machines: {
			"iPad Pro 10.5\"": "7,3 7,4",
			"iPad Air (3rd gen)": "11,3 11,4"
		}
	},
	{
		id: "ipad-pro-11",
		name: "iPad Pro 11\" (1st–4th gen)",
		points: [834, 1194],
		dpr: 2,
		pixels: [1668, 2388],
		ppi: 264,
		camera: camera("top", 5),
		machines: {
			"iPad Pro 11\" (1st gen)": "8,1 8,2 8,3 8,4",
			"iPad Pro 11\" (2nd gen)": "8,9 8,10",
			"iPad Pro 11\" (M1)": "13,4 13,5 13,6 13,7",
			"iPad Pro 11\" (M2)": "14,3 14,4"
		}
	},
	{
		id: "ipad-pro-11-long-edge",
		name: "iPad Pro 11\" (M4 / M5)",
		points: [834, 1210],
		dpr: 2,
		pixels: [1668, 2420],
		ppi: 264,
		camera: LONG_EDGE,
		machines: {
			"iPad Pro 11\" (M4)": "16,3 16,4",
			"iPad Pro 11\" (M5)": "17,1 17,2"
		}
	},
	{
		id: "ipad-pro-13-long-edge",
		name: "iPad Pro 13\" (M4 / M5)",
		points: [1032, 1376],
		dpr: 2,
		pixels: [2064, 2752],
		ppi: 264,
		camera: LONG_EDGE,
		machines: {
			"iPad Pro 13\" (M4)": "16,5 16,6",
			"iPad Pro 13\" (M5)": "17,3 17,4"
		}
	},
	{
		id: "ipad-10.9",
		name: "iPad (10th gen / A16)",
		points: [820, 1180],
		dpr: 2,
		pixels: [1640, 2360],
		ppi: 264,
		camera: camera("right", 5),
		machines: {
			"iPad (10th gen)": "13,18 13,19",
			"iPad (A16)": "15,7 15,8"
		}
	},
	{
		id: "ipad-air-11-long-edge",
		name: "iPad Air 11\" (M2 / M3)",
		points: [820, 1180],
		dpr: 2,
		pixels: [1640, 2360],
		ppi: 264,
		camera: LONG_EDGE,
		machines: {
			"iPad Air 11\" (M2)": "14,8 14,9",
			"iPad Air 11\" (M3)": "15,3 15,4"
		}
	},
	{
		id: "ipad-air-10.9",
		name: "iPad Air (4th / 5th gen)",
		points: [820, 1180],
		dpr: 2,
		pixels: [1640, 2360],
		ppi: 264,
		camera: camera("top", 5),
		machines: {
			"iPad Air (4th gen)": "13,1 13,2",
			"iPad Air (5th gen)": "13,16 13,17"
		}
	},
	{
		id: "ipad-pro-12.9",
		name: "iPad Pro 12.9\"",
		points: [1024, 1366],
		dpr: 2,
		pixels: [2048, 2732],
		ppi: 264,
		camera: camera("top", 5),
		machines: {
			"iPad Pro 12.9\" (1st gen)": "6,7 6,8",
			"iPad Pro 12.9\" (2nd gen)": "7,1 7,2",
			"iPad Pro 12.9\" (3rd gen)": "8,5 8,6 8,7 8,8",
			"iPad Pro 12.9\" (4th gen)": "8,11 8,12",
			"iPad Pro 12.9\" (M1)": "13,8 13,9 13,10 13,11",
			"iPad Pro 12.9\" (M2)": "14,5 14,6"
		}
	},
	{
		id: "ipad-air-13-long-edge",
		name: "iPad Air 13\" (M2 / M3)",
		points: [1024, 1366],
		dpr: 2,
		pixels: [2048, 2732],
		ppi: 264,
		camera: LONG_EDGE,
		machines: {
			"iPad Air 13\" (M2)": "14,10 14,11",
			"iPad Air 13\" (M3)": "15,5 15,6"
		}
	}
];
function appleProfile({ id, name, pixels: [width, height], ppi, camera }, changes = {}) {
	return {
		id,
		name,
		kind: id.startsWith("ipad") ? "tablet" : "phone",
		confidence: "exact",
		widthMm: width * MM_PER_INCH / ppi,
		heightMm: height * MM_PER_INCH / ppi,
		camera: { ...camera },
		...changes
	};
}
var APPLE_MACHINE = /^(iPhone|iPad)(\d+,\d+)$/i;
function matchAppleMachine(machineId) {
	const [, family, number] = machineId.trim().match(APPLE_MACHINE) ?? [];
	if (!family || !number) return null;
	for (const screen of family.toLowerCase() === "ipad" ? IPADS : IPHONES) {
		const name = Object.keys(screen.machines).find((model) => screen.machines[model].split(" ").includes(number));
		if (name) return appleProfile(screen, { name });
	}
	return null;
}
var ambiguous = (noteJa, noteEn) => ({
	confidence: "ambiguous",
	noteJa,
	noteEn
});
var EDGE_NOTE = ambiguous("同じ画面サイズに、カメラが短辺の機種と長辺の機種があります。違っていたら位置を選んでください。", "Devices with this screen have the camera at the short or at the long edge. Choose the position if this one is wrong.");
/**
* The edge that the open camera tells: `'long'`, `'short'`, or null without a label or with one that any iPad may give,
* such as "Front Camera" and "Front Ultra Wide Camera".
*/
function edgeFromLabel(label = "") {
	if (/landscape|横向き/i.test(label)) return "long";
	return /facetime\s*hd/i.test(label) ? "short" : null;
}
/** Chooses among devices whose screens look the same to a page. */
function settle(screens, { safeAreaTopPx = 0, cameraTrackLabel, refreshHz = 0 }) {
	const [first] = screens, named = (id) => screens.find((screen) => screen.id === id), edge = edgeFromLabel(cameraTrackLabel);
	switch (screens.length > 1 && `${first.points}@${first.dpr}`) {
		case "375,812@3":
			if (safeAreaTopPx >= 48) return appleProfile(named("iphone-mini"));
			return appleProfile(named("iphone-5.8"), safeAreaTopPx > 0 ? {} : ambiguous("iPhone 12 mini / 13 mini の可能性もあります。その場合、画面は約 8% 小さくなります。", "It may also be an iPhone 12 mini or 13 mini, whose screen is about 8% smaller."));
		case "768,1024@2": return appleProfile(named("ipad-9.7"), ambiguous("iPad mini（第5世代まで）の可能性もあります。その場合、画面は対角 7.9 インチです。", "It may also be an iPad mini (up to the 5th gen), whose screen measures 7.9 inches."));
		case "820,1180@2": {
			if (edge === "short") return appleProfile(named("ipad-air-10.9"));
			const plain = named("ipad-10.9"), air = named("ipad-air-11-long-edge");
			return appleProfile(plain, {
				name: `${plain.name} / ${air.name}`,
				camera: camera("right", 4.5, 4.5),
				...edge ? {} : EDGE_NOTE
			});
		}
		case "1024,1366@2": {
			const long = edge === "long" || refreshHz > 0 && refreshHz < 75;
			return appleProfile(named(long ? "ipad-air-13-long-edge" : "ipad-pro-12.9"), long || refreshHz >= 90 ? {} : EDGE_NOTE);
		}
		default: return appleProfile(first);
	}
}
var IPAD_11_MM = {
	widthMm: 160,
	heightMm: 230
}, IPAD_13_MM = {
	widthMm: 198,
	heightMm: 264
}, LARGEST_IPAD_MM = {
	widthMm: 199,
	heightMm: 265
};
/**
* The size of an iPad whose points are in no table. "More Space" shows up to 1192 by 1590 of them on the panel of
* 12.9 inches and up to 970 by 1389 on that of 11, so that many do not tell the size at the usual density, but their shape does.
*/
function unknownIpadSize(short, long, mmPerPt) {
	if (short / long > .72 && long > 1400) return IPAD_13_MM;
	if (long > 1150) return IPAD_11_MM;
	const scale = Math.min(mmPerPt, LARGEST_IPAD_MM.widthMm / short, LARGEST_IPAD_MM.heightMm / long);
	return {
		widthMm: short * scale,
		heightMm: long * scale
	};
}
function matchAppleScreen(signals, [short, long]) {
	const { userAgent = "", appleMachineId = "", devicePixelRatio: dpr } = signals;
	const phone = /iPhone|iPod/.test(userAgent + appleMachineId) || short < TABLET_FROM_PT;
	const screens = (phone ? IPHONES : IPADS).filter((screen) => screen.points[0] === short && screen.points[1] === long && (dpr ?? screen.dpr) === screen.dpr);
	if (screens.length) return settle(screens, signals);
	const density = dpr ?? (phone ? 3 : 2), mm = density * MM_PER_INCH / (!phone ? 264 : density === 2 ? 326 : 460);
	return {
		id: phone ? "iphone" : "ipad",
		name: phone ? "iPhone" : "iPad",
		kind: phone ? "phone" : "tablet",
		confidence: "heuristic",
		...phone ? {
			widthMm: short * mm,
			heightMm: long * mm
		} : unknownIpadSize(short, long, mm),
		camera: { ...phone ? NOTCH : LONG_EDGE }
	};
}
var PUNCH_HOLE = camera("top", -4), CORNER_HOLE = camera("top-left", -6);
var ANDROID_FAMILIES = [
	{
		model: /^Pixel Tablet/,
		id: "pixel-tablet",
		kind: "tablet",
		sizes: { "Pixel Tablet": ["Pixel Tablet", 10.95] }
	},
	{
		model: /^Pixel (4a|5)/,
		id: "pixel-corner",
		camera: CORNER_HOLE,
		sizes: {
			"Pixel 4a (5G)": ["Pixel 4a (5G)", 6.2],
			"Pixel 4a": ["Pixel 4a", 5.8],
			"Pixel 5a": ["Pixel 5a", 6.34],
			"Pixel 5": ["Pixel 5", 6]
		}
	},
	{
		model: /^Pixel.*Fold/,
		id: "pixel-fold"
	},
	{
		model: /^Pixel ([6-9]|10)/,
		id: "pixel",
		camera: PUNCH_HOLE,
		sizes: {
			"Pixel 6a": ["Pixel 6a", 6.1],
			"Pixel 6 Pro": ["Pixel 6 Pro", 6.7],
			"Pixel 6": ["Pixel 6", 6.4],
			"Pixel 7a": ["Pixel 7a", 6.1],
			"Pixel 7 Pro": ["Pixel 7 Pro", 6.7],
			"Pixel 7": ["Pixel 7", 6.3],
			"Pixel 8a": ["Pixel 8a", 6.1],
			"Pixel 8 Pro": ["Pixel 8 Pro", 6.7],
			"Pixel 8": ["Pixel 8", 6.2],
			"Pixel 9a": ["Pixel 9a", 6.3],
			"Pixel 9 Pro XL": ["Pixel 9 Pro XL", 6.8],
			"Pixel 9 Pro": ["Pixel 9 Pro", 6.3],
			"Pixel 9": ["Pixel 9", 6.3],
			"Pixel 10 Pro XL": ["Pixel 10 Pro XL", 6.8],
			"Pixel 10 Pro": ["Pixel 10 Pro", 6.3],
			"Pixel 10": ["Pixel 10", 6.3]
		}
	},
	{
		model: /^SM-(S[79]\d|G99|A5)/,
		id: "galaxy",
		maker: "Galaxy",
		camera: PUNCH_HOLE,
		sizes: {
			"SM-G990": ["Galaxy S21 FE", 6.4],
			"SM-G991": ["Galaxy S21", 6.2],
			"SM-G996": ["Galaxy S21+", 6.7],
			"SM-G998": ["Galaxy S21 Ultra", 6.8],
			"SM-S901": ["Galaxy S22", 6.1],
			"SM-S906": ["Galaxy S22+", 6.6],
			"SM-S908": ["Galaxy S22 Ultra", 6.8],
			"SM-S911": ["Galaxy S23", 6.1],
			"SM-S916": ["Galaxy S23+", 6.6],
			"SM-S918": ["Galaxy S23 Ultra", 6.8],
			"SM-S711": ["Galaxy S23 FE", 6.4],
			"SM-S921": ["Galaxy S24", 6.2],
			"SM-S926": ["Galaxy S24+", 6.7],
			"SM-S928": ["Galaxy S24 Ultra", 6.8],
			"SM-S721": ["Galaxy S24 FE", 6.7],
			"SM-S931": ["Galaxy S25", 6.2],
			"SM-S936": ["Galaxy S25+", 6.7],
			"SM-S937": ["Galaxy S25 Edge", 6.7],
			"SM-S938": ["Galaxy S25 Ultra", 6.9]
		}
	},
	{
		model: /^SM-(X[25789]|T)/,
		id: "galaxy-tab",
		maker: "Galaxy Tab",
		kind: "tablet",
		sizes: {
			"SM-T87": ["Galaxy Tab S7", 11],
			"SM-T97": ["Galaxy Tab S7+", 12.4],
			"SM-X70": ["Galaxy Tab S8", 11],
			"SM-X80": ["Galaxy Tab S8+", 12.4],
			"SM-X90": ["Galaxy Tab S8 Ultra", 14.6],
			"SM-X71": ["Galaxy Tab S9", 11],
			"SM-X81": ["Galaxy Tab S9+", 12.4],
			"SM-X91": ["Galaxy Tab S9 Ultra", 14.6],
			"SM-X82": ["Galaxy Tab S10+", 12.4],
			"SM-X92": ["Galaxy Tab S10 Ultra", 14.6]
		}
	},
	{
		model: /^(A063|Nothing Phone \(1\))/,
		id: "nothing-phone-1",
		camera: CORNER_HOLE,
		sizes: {
			A063: ["Nothing Phone (1)", 6.55],
			Nothing: ["Nothing Phone (1)", 6.55]
		}
	},
	{
		model: /^(A065|A142|A024|A059|Nothing)/,
		id: "nothing-phone",
		maker: "Nothing Phone",
		camera: PUNCH_HOLE
	},
	{
		model: /^(XQ-|SO-|SOG|Xperia)/,
		id: "xperia",
		maker: "Xperia",
		camera: camera("top", 3)
	},
	{
		model: /^(SH-|SHG|AQUOS)/,
		id: "aquos",
		maker: "AQUOS",
		camera: PUNCH_HOLE
	},
	{
		model: /^(IN20|KB20|LE21|NE22)/,
		id: "oneplus-corner",
		maker: "OnePlus",
		camera: CORNER_HOLE
	}
];
/** What the user agent calls the device. Newer browsers write "K" for all of them. */
function modelFromUserAgent(userAgent = "") {
	const model = userAgent.match(/Android [^;)]*;\s*(?:[a-z]{2}-[A-Za-z]{2};\s*)?([^;)]+?)(?:\s+Build\/[^;)]*)?(?:;\s*wv)?\)/)?.[1] ?? "";
	return model === "K" ? "" : model;
}
function matchAndroid(signals, model, screen) {
	const family = ANDROID_FAMILIES.find(({ model: pattern }) => pattern.test(model));
	const landscape = signals.naturalOrientation ? signals.naturalOrientation === "landscape" : family?.id === "pixel-tablet";
	const kind = family?.kind ?? (landscape || screen && screen[0] >= TABLET_FROM_PT ? "tablet" : "phone");
	const known = Object.entries(family?.sizes ?? {}).find(([prefix]) => model.startsWith(prefix))?.[1];
	if (!known && !screen) return null;
	const [short, long] = screen ?? (kind === "tablet" ? [10, 16] : [9, 20]), pxPerMm = kind === "tablet" ? 5.2 : 6.3;
	const upright = known ? dimensionsFromDiagonal(known[1], short, long) : {
		widthMm: short / pxPerMm,
		heightMm: long / pxPerMm
	};
	const maker = family?.maker && !model.startsWith(family.maker) ? `${family.maker} ` : "";
	return {
		id: family?.id ?? `android-${kind}`,
		name: known?.[0] ?? (model ? maker + model : kind === "tablet" ? "Android tablet" : "Android phone"),
		kind,
		confidence: known ? "exact" : "heuristic",
		widthMm: landscape ? upright.heightMm : upright.widthMm,
		heightMm: landscape ? upright.widthMm : upright.heightMm,
		camera: kind === "phone" ? { ...family?.camera ?? PUNCH_HOLE } : camera(family?.kind === "tablet" && !landscape ? "right" : "top", 5)
	};
}
/** The device that the signals fit, or null for one that is neither a phone nor a tablet, or of which too little is known. */
function matchDeviceProfile(signals) {
	const { userAgent = "", maxTouchPoints = 0, screenWidthPt = 0, screenHeightPt = 0 } = signals;
	const screen = screenWidthPt > 0 && screenHeightPt > 0 ? [Math.min(screenWidthPt, screenHeightPt), Math.max(screenWidthPt, screenHeightPt)] : null;
	const told = signals.model?.trim() ?? "", appleMachineId = signals.appleMachineId || (APPLE_MACHINE.test(told) ? told : "");
	const machine = matchAppleMachine(appleMachineId);
	if (machine) return machine;
	if (/^(iPhone|iPad)/.test(appleMachineId) || /^(iPhone|iPad|iPod)/i.test(told) || /iPhone|iPad|iPod/.test(userAgent) || /Macintosh/.test(userAgent) && maxTouchPoints >= 5) return screen && matchAppleScreen(signals, screen);
	const model = (told || modelFromUserAgent(userAgent)).replace(/^SAMSUNG /, "");
	return model || /Android/.test(userAgent) || signals.platform === "Android" ? matchAndroid(signals, model, screen) : null;
}
/** How many CSS pixels, points or dp of its whole screen make a millimetre on that device. */
function pxPerMmOf({ widthMm, heightMm }, screenWidthPt, screenHeightPt) {
	return Math.max(screenWidthPt, screenHeightPt) / Math.max(widthMm, heightMm);
}
// src/core/face.ts
/**
* The landmarks that neither speech nor a smile moves, on MediaPipe's canonical face: centimetres, x to the person's
* left, y up, z out of the face.
*/
var RIGID_FACE = /* @__PURE__ */ new Map([
	[10, [
		0,
		8.262,
		4.482
	]],
	[151, [
		0,
		6.545,
		5.027
	]],
	[9, [
		0,
		4.886,
		5.385
	]],
	[8, [
		0,
		4.019,
		5.285
	]],
	[67, [
		-3.524,
		8.006,
		3.729
	]],
	[297, [
		3.524,
		8.006,
		3.729
	]],
	[109, [
		-1.891,
		8.236,
		4.275
	]],
	[338, [
		1.891,
		8.236,
		4.275
	]],
	[54, [
		-6.279,
		6.615,
		1.426
	]],
	[284, [
		6.279,
		6.615,
		1.426
	]],
	[21, [
		-7.088,
		5.435,
		.1
	]],
	[251, [
		7.088,
		5.435,
		.1
	]],
	[103, [
		-5.133,
		7.486,
		2.66
	]],
	[332, [
		5.133,
		7.486,
		2.66
	]],
	[162, [
		-7.556,
		4.107,
		-.992
	]],
	[389, [
		7.556,
		4.107,
		-.992
	]],
	[127, [
		-7.743,
		2.365,
		-2.005
	]],
	[356, [
		7.743,
		2.365,
		-2.005
	]],
	[234, [
		-7.664,
		.673,
		-2.436
	]],
	[454, [
		7.664,
		.673,
		-2.436
	]],
	[93, [
		-7.542,
		-1.049,
		-2.431
	]],
	[323, [
		7.542,
		-1.049,
		-2.431
	]],
	[168, [
		0,
		3.271,
		5.236
	]],
	[6, [
		0,
		2.473,
		5.789
	]],
	[197, [
		0,
		1.728,
		6.317
	]],
	[195, [
		0,
		1.059,
		6.775
	]],
	[5, [
		0,
		.366,
		7.243
	]],
	[4, [
		0,
		-.463,
		7.587
	]],
	[1, [
		0,
		-1.127,
		7.476
	]],
	[122, [
		-.563,
		2.308,
		5.567
	]],
	[351, [
		.563,
		2.308,
		5.567
	]],
	[196, [
		-.517,
		1.584,
		6.148
	]],
	[419, [
		.517,
		1.584,
		6.148
	]],
	[3, [
		-.464,
		.955,
		6.634
	]],
	[248, [
		.464,
		.955,
		6.634
	]],
	[236, [
		-.885,
		.659,
		6.233
	]],
	[456, [
		.885,
		.659,
		6.233
	]],
	[33, [
		-4.446,
		2.664,
		3.173
	]],
	[133, [
		-1.856,
		2.585,
		3.758
	]],
	[362, [
		1.856,
		2.585,
		3.758
	]],
	[263, [
		4.446,
		2.664,
		3.173
	]]
]);
var between = (a, b) => {
	const p = RIGID_FACE.get(a), q = RIGID_FACE.get(b);
	return [
		(p[0] + q[0]) / 2,
		(p[1] + q[1]) / 2,
		(p[2] + q[2]) / 2
	];
};
/** The middle between the corners of each of the person's eyes. */
var CANONICAL_EYES = {
	right: between(33, 133),
	left: between(362, 263)
};
/** The middle of the skull, about which a head turns. */
var CANONICAL_HEAD_CENTER = [
	0,
	2,
	-3.2
];
/** The way out of the skull at each landmark, as a unit vector: where it points away from the camera, the skull hides the skin. */
var RIGID_FACE_NORMALS = new Map([...RIGID_FACE].map(([index, point]) => {
	const [x, y, z] = point.map((value, i) => value - CANONICAL_HEAD_CENTER[i]), size = Math.hypot(x, y, z);
	return [index, [
		x / size,
		y / size,
		z / size
	]];
}));
// src/core/geometry.ts
var RAD$1 = Math.PI / 180;
/** How far away a screen of this height is looked at. */
function restViewingDistanceMm(screenHeightMm) {
	return Math.max(300, Math.min(600, 250 + screenHeightMm));
}
var IDENTITY = Object.freeze({
	x: 0,
	y: 0,
	z: 0,
	w: 1
});
/** The turn `b` followed by the turn `a`. */
function multiplyQuaternions(a, b) {
	return {
		x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
		y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
		z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
		w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
	};
}
/** The inverse of a unit quaternion. */
function invertQuaternion({ x, y, z, w }) {
	return {
		x: -x,
		y: -y,
		z: -z,
		w
	};
}
function rotateVector({ x, y, z, w }, v) {
	const tx = 2 * (y * v.z - z * v.y), ty = 2 * (z * v.x - x * v.z), tz = 2 * (x * v.y - y * v.x);
	return {
		x: v.x + w * tx + y * tz - z * ty,
		y: v.y + w * ty + z * tx - x * tz,
		z: v.z + w * tz + x * ty - y * tx
	};
}
/** From `a` toward `b` along the shorter way. */
function slerpQuaternions(a, b, share) {
	const dot = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w, sign = dot < 0 ? -1 : 1;
	const angle = Math.acos(Math.min(1, Math.abs(dot))), sin = Math.sin(angle);
	const [from, to] = sin < 1e-6 ? [1 - share, share] : [Math.sin((1 - share) * angle) / sin, Math.sin(share * angle) / sin];
	const mix = (p, q) => p * from + q * to * sign;
	const x = mix(a.x, b.x), y = mix(a.y, b.y), z = mix(a.z, b.z), w = mix(a.w, b.w), size = Math.hypot(x, y, z, w);
	return {
		x: x / size,
		y: y / size,
		z: z / size,
		w: w / size
	};
}
var aboutZ = (degrees) => ({
	x: 0,
	y: 0,
	z: Math.sin(degrees * RAD$1 / 2),
	w: Math.cos(degrees * RAD$1 / 2)
});
/** How far the camera is rolled around its lens, clockwise as seen from behind it. */
function mountRollDegrees(base) {
	return {
		down: 0,
		right: 90,
		up: 180,
		left: 270
	}[base];
}
/** From the upright picture to the picture of the rolled sensor, about the middle of both. */
function uprightToSensor(base, point) {
	const { x, y } = point;
	switch (base) {
		case "down": return { ...point };
		case "right": return {
			...point,
			x: y,
			y: -x
		};
		case "up": return {
			...point,
			x: -x,
			y: -y
		};
		case "left": return {
			...point,
			x: -y,
			y: x
		};
	}
}
/** The inverse of `uprightToSensor`. */
function sensorToUpright(base, point) {
	return uprightToSensor(base === "left" ? "right" : base === "right" ? "left" : base, point);
}
function undoGimbal(panDeg, tiltDeg, { x, y, z }) {
	const sinTilt = Math.sin(tiltDeg * RAD$1), cosTilt = Math.cos(tiltDeg * RAD$1);
	const sinPan = Math.sin(panDeg * RAD$1), cosPan = Math.cos(panDeg * RAD$1);
	const up = y * cosTilt - z * sinTilt, along = y * sinTilt + z * cosTilt;
	return {
		x: x * cosPan - along * sinPan,
		y: up,
		z: x * sinPan + along * cosPan
	};
}
/**
* Undoes the turn of a gimbal for a point of the upright picture: pan is positive to the camera's left, tilt upwards.
* They turn the sensor, not the picture that was turned upright.
*/
function toBaseFrame(base, panDeg, tiltDeg, point) {
	return sensorToUpright(base, undoGimbal(panDeg, tiltDeg, uprightToSensor(base, point)));
}
/** To the right and upwards from the middle of the screen, in halves of its size. */
var TOWARD = {
	"top-left": [-1, 1],
	top: [0, 1],
	"top-right": [1, 1],
	left: [-1, 0],
	center: [0, 0],
	right: [1, 0],
	"bottom-left": [-1, -1],
	bottom: [0, -1],
	"bottom-right": [1, -1]
};
/** Where the bottom of a built-in camera points when the device is held at that angle. */
var HELD_BASE = {
	0: "down",
	90: "right",
	180: "up",
	270: "left"
};
/** A place on the device in its natural orientation, as the viewer sees it when the device is held at that angle. */
function turnWithDevice(angle, [right, up]) {
	switch (angle) {
		case 0: return [right, up];
		case 90: return [-up, right];
		case 180: return [-right, -up];
		case 270: return [up, -right];
	}
}
/**
* The rig with the place `'auto'` replaced by that of the device. What was set by hand counts more than what the device
* tells, each setting for itself, so that nothing else moves when somebody takes over one of them.
*/
function resolveCameraRig(camera, device) {
	if (camera.place !== "auto") return {
		...camera,
		place: camera.place
	};
	const built = device?.camera;
	if (!built) return {
		...camera,
		place: "top"
	};
	return {
		...camera,
		place: built.place,
		besideMm: camera.besideMm === DEFAULT_CONFIG.camera.besideMm ? built.besideMm : camera.besideMm,
		offsetXMm: camera.offsetXMm ?? built.offsetXMm,
		offsetYMm: camera.offsetYMm ?? built.offsetYMm,
		fovDeg: camera.fovDeg === DEFAULT_CONFIG.camera.fovDeg ? built.fovDeg : camera.fovDeg
	};
}
/** Where the lens is, to the right of and above the middle of the drawn area as the viewer sees it. */
function lensPosition(pose) {
	const { camera: rig, screenWidthMm, screenHeightMm, screenOrientationAngle = 0, detectedDevice, boxOffsetXMm = 0, boxOffsetYMm = 0 } = pose;
	const camera = resolveCameraRig(rig, detectedDevice);
	const builtInto = rig.place === "auto" && detectedDevice || null;
	const angle = builtInto || camera.base === "auto" ? screenOrientationAngle : 0, turned = angle % 180 !== 0;
	const width = builtInto?.widthMm ?? (turned ? screenHeightMm : screenWidthMm), height = builtInto?.heightMm ?? (turned ? screenWidthMm : screenHeightMm);
	const [right, up] = TOWARD[camera.place];
	const [x, y] = turnWithDevice(angle, [camera.offsetXMm ?? right * (width / 2 + camera.besideMm), camera.offsetYMm ?? up * (height / 2 + (right === 0 ? camera.besideMm : 0))]);
	return builtInto ? {
		x: x - boxOffsetXMm,
		y: y - boxOffsetYMm
	} : {
		x,
		y
	};
}
/** A point of the camera frame in the screen frame. */
function cameraToScreen(eyeCamMm, pose) {
	const { camera, screenTiltDeg, screenOrientationAngle = 0, gimbalPanDeg = 0, gimbalTiltDeg = 0, pictureUpright = false } = pose;
	const { x, y, z } = sensorToUpright(camera.base !== "auto" ? camera.base : pictureUpright ? "down" : HELD_BASE[screenOrientationAngle], undoGimbal(gimbalPanDeg, gimbalTiltDeg, camera.mirror ? {
		...eyeCamMm,
		x: -eyeCamMm.x
	} : eyeCamMm));
	const lens = lensPosition(pose);
	if (camera.mountFrame === "screen") return {
		x: lens.x - x,
		y: lens.y - y,
		z
	};
	const sin = Math.sin(screenTiltDeg * RAD$1), cos = Math.cos(screenTiltDeg * RAD$1);
	return {
		x: lens.x - x,
		y: lens.y - y * cos - z * sin,
		z: z * cos - y * sin
	};
}
/**
* How far the way up, a unit vector of the screen frame, is turned to the right in the screen: positive for a device that
* is turned to the left. Where that says nothing it goes to 0 without a step: on a table every device is turned somehow,
* and whoever lies under one takes the screen's own way up for theirs.
*/
function rollFromUp({ x, y, z }) {
	const level = Math.hypot(x, y);
	if (level < 1e-6) return 0;
	const lying = ramp(level, .04, .22), overturned = ramp(y / level, .05, .35), supine = ramp(Math.asin(Math.max(-1, Math.min(1, z))) / RAD$1, -45, -25);
	return Math.max(-MOST_ROLL_DEG$1, Math.min(MOST_ROLL_DEG$1, Math.atan2(x, y) / RAD$1)) * lying * overturned * supine;
}
/**
* How far the glass leans back from upright: 0 when it is vertical in any orientation, 90 when it lies on its back,
* negative when it leans toward the viewer.
*/
function computeScreenTiltFromOrientation(betaDeg, gammaDeg) {
	const { x, y, z } = upInDevice(betaDeg, gammaDeg);
	return Math.atan2(z, Math.hypot(x, y)) / RAD$1;
}
/** The way up in the frame of the device. */
function upInDevice(betaDeg, gammaDeg) {
	const beta = betaDeg * RAD$1, gamma = gammaDeg * RAD$1;
	return {
		x: -Math.cos(beta) * Math.sin(gamma),
		y: Math.sin(beta),
		z: Math.cos(beta) * Math.cos(gamma)
	};
}
/** The shortest turn that takes a unit vector to `+z`. */
function turnToZ({ x, y, z }) {
	const size = Math.hypot(x, y, 1 + z);
	return size < 1e-6 ? {
		x: 1,
		y: 0,
		z: 0,
		w: 0
	} : {
		x: y / size,
		y: -x / size,
		z: 0,
		w: (1 + z) / size
	};
}
/**
* From the current screen frame to the earth's (x east, y north, z up). Without `alphaDeg` north is unknown. Near the
* vertical `gammaDeg` then jumps by up to 180° while the device hardly moves, so only the way up counts.
*/
function deviceOrientationToQuaternion(alphaDeg, betaDeg, gammaDeg, screenOrientationAngle = 0) {
	if (alphaDeg === null) return multiplyQuaternions(turnToZ(upInDevice(betaDeg, gammaDeg)), aboutZ(-screenOrientationAngle));
	const beta = betaDeg * RAD$1 / 2, gamma = gammaDeg * RAD$1 / 2;
	const aboutX = {
		x: Math.sin(beta),
		y: 0,
		z: 0,
		w: Math.cos(beta)
	}, aboutY = {
		x: 0,
		y: Math.sin(gamma),
		z: 0,
		w: Math.cos(gamma)
	};
	return multiplyQuaternions(multiplyQuaternions(multiplyQuaternions(aboutZ(alphaDeg), aboutX), aboutY), aboutZ(-screenOrientationAngle));
}
/** From the world of ARKit and ARCore, where `+y` is up, to the earth's of `deviceOrientationToQuaternion`. */
var WORLD_TO_EARTH = Object.freeze({
	x: Math.SQRT1_2,
	y: 0,
	z: 0,
	w: Math.SQRT1_2
});
var worldToEarth = (quaternion) => multiplyQuaternions(WORLD_TO_EARTH, quaternion);
/** The way that a turn goes, as an axis whose length is its angle in degrees. */
function turnVector({ x, y, z, w }) {
	const sin = Math.hypot(x, y, z), scale = sin < 1e-9 ? 2 : 2 * Math.atan2(sin, Math.abs(w)) / sin, sign = w < 0 ? -1 : 1;
	return {
		x: x * scale * sign / RAD$1,
		y: y * scale * sign / RAD$1,
		z: z * scale * sign / RAD$1
	};
}
var length = ({ x, y, z }) => Math.hypot(x, y, z);
var angleBetween = (a, b) => length(turnVector(multiplyQuaternions(invertQuaternion(a), b)));
var covered = (seconds, timeSec) => timeSec > 0 ? 1 - Math.exp(-seconds / timeSec) : 1;
/** From 0 at `low` to 1 at `high`, without a corner. */
var ramp = (value, low, high) => {
	const share = Math.max(0, Math.min(1, (value - low) / (high - low)));
	return share * share * (3 - 2 * share);
};
var HISTORY_MS = 600;
var NEAREST_MM$1 = 120;
var WIDEST = Math.tan(55 * RAD$1);
var CALM_DEG_PER_SEC = 1.3, STIRRED_DEG_PER_SEC = 3, STIRRED_DEG = 2.5;
var CALM_M_PER_SEC2 = .18, CALM_SEC = .35;
var CALM_WITHOUT_PROOF_SEC = 1.5;
/** From this tilt on a device that lies still is on a table. */
var TABLE_DEG = 72;
var MOTION_STALE_MS = 250;
var TILT_TREMBLE_DEG = 1.6, TILT_MEANT_DEG = 6, TILT_SLOW_SEC = 1.1, TILT_QUICK_SEC = .14, TILT_IGNORED_DEG = .5;
var LOCKED_SLOW_SEC = 1.5, LOCKED_QUICK_SEC = .4;
var MOST_ROLL_DEG$1 = 45;
var REST_SEC = .6, LEASH_DEG = 2.5, TREND_SEC = .15, DRIFTS_DEG_PER_SEC = 3.5, TURNS_DEG_PER_SEC = 10, IGNORED_DEG = .25;
var SET_OUT_SEC = .1, SETTLE_SEC = .9;
var JUMP_DEG = 4.5;
var RECENTER_ON_TABLE_SEC = .6;
/** How far below the middle of a screen that leans back like that its viewer is, while nothing has seen them. */
function restOffsetY(tiltDeg, restDistanceMm) {
	const flat = Math.max(0, Math.sin(tiltDeg * RAD$1));
	return -.3 * restDistanceMm * flat * flat;
}
/** Keeps an eye before the glass and out of where the glass is seen too flat. */
function limitAside(eye) {
	const z = Math.max(NEAREST_MM$1, eye.z), aside = Math.hypot(eye.x, eye.y), share = aside > WIDEST * z ? WIDEST * z / aside : 1;
	return {
		x: eye.x * share,
		y: eye.y * share,
		z
	};
}
/**
* Follows how the device is turned, and what that means for an eye that stays where it is. Next to the turn as it is
* measured there is a steady one without the trembling of the hand, which is what pictures are drawn with.
*
* Browsers may tell nothing while nothing changes, so the time has to be told as well, with `advance`.
*/
var GyroTracker = class GyroTracker {
	now = null;
	steady = IDENTITY;
	reference = IDENTITY;
	anchor = null;
	history = [];
	angle = 0;
	tilt = 0;
	measured = 0;
	/** Until when the filters have been run. */
	clockMs = -1e400;
	/** The turn without the steps of the sensor, whose speed tells whether the device moves. */
	smooth = IDENTITY;
	speed = 0;
	/** The mean speed about each axis, and the mean of that, in which no tremble is left. */
	means = [{
		x: 0,
		y: 0,
		z: 0
	}, {
		x: 0,
		y: 0,
		z: 0
	}];
	/** From 0, a hand that holds still, to 1, one that turns the device. */
	turning = 0;
	motion = null;
	/** Since when the device has not moved, and its mean tilt since. */
	calm = null;
	/** The tilt of a device that lies or stands still. `reached`: it is the one that is shown. */
	lock = null;
	told = "unknown";
	recenterSec = 0;
	/** Whether the gyroscope has told anything yet. */
	get active() {
		return this.now !== null;
	}
	/** How far the screen leans back, without the trembling of the hand. */
	get tiltDeg() {
		return this.tilt;
	}
	/** How far the way up is turned to the right in the screen, at most 45° and without the trembling of the hand. */
	get rollDeg() {
		return this.now ? rollFromUp(rotateVector(invertQuaternion(this.steady), {
			x: 0,
			y: 0,
			z: 1
		})) : 0;
	}
	/** The tilt as it was last measured. */
	get rawTiltDeg() {
		return this.measured;
	}
	get screenOrientationAngle() {
		return this.angle;
	}
	get quaternion() {
		return this.now ?? IDENTITY;
	}
	/** The same without the trembling of the hand. */
	get steadyQuaternion() {
		return this.now ? this.steady : IDENTITY;
	}
	/** What the device is turned from, in `parallaxEye`. */
	get referenceQuaternion() {
		return this.reference;
	}
	get posture() {
		if (this.told !== "unknown") return this.told;
		if (!this.now) return "unknown";
		if (!this.lock) return "handheld";
		return this.lock.tilt >= TABLE_DEG ? "table" : "stand";
	}
	/** Somebody knows better than the sensors how the device is kept; `'unknown'` leaves it to them again. */
	tellPosture(posture) {
		this.told = posture;
		if (posture === "handheld") this.lock = this.calm = null;
	}
	/** `recenterSec` is how fast the present pose becomes the middle; 0 is never. A sample that is older than the last is dropped. */
	update({ alpha, beta, gamma, screenOrientationAngle = this.angle, rotationRateDegPerSec, linearAcceleration }, nowMs, recenterSec = 0) {
		if (!this.take(deviceOrientationToQuaternion(alpha, beta, gamma, screenOrientationAngle), computeScreenTiltFromOrientation(beta, gamma), screenOrientationAngle, nowMs, recenterSec)) return;
		if (rotationRateDegPerSec !== void 0 || linearAcceleration !== void 0) {
			const share = this.motion ? covered((nowMs - this.motion.ms) / 1e3, .1) : 1, last = this.motion ?? {
				speed: 0,
				force: 0
			};
			this.motion = {
				ms: nowMs,
				speed: last.speed + ((rotationRateDegPerSec ?? 0) - last.speed) * share,
				force: last.force + ((linearAcceleration ?? 0) - last.force) * share
			};
		}
	}
	/** The same from AR: how the screen frame is turned in a world whose `+y` is up. */
	updateFromWorld(quaternion, nowMs, recenterSec = 0) {
		const q = worldToEarth(quaternion), out = rotateVector(q, {
			x: 0,
			y: 0,
			z: 1
		});
		this.take(q, Math.asin(Math.max(-1, Math.min(1, out.z))) / RAD$1, this.angle, nowMs, recenterSec);
	}
	/** Another source tells the turn from now on, whose heading is another: what was measured last is `now` for it. */
	rebase(now) {
		if (!this.now) return;
		const change = multiplyQuaternions(now, invertQuaternion(this.now)), moved = (q) => multiplyQuaternions(change, q);
		this.now = now;
		[this.steady, this.smooth, this.reference] = [
			moved(this.steady),
			moved(this.smooth),
			moved(this.reference)
		];
		this.history = this.history.map((entry) => ({
			ms: entry.ms,
			q: moved(entry.q),
			steady: moved(entry.steady)
		}));
		if (this.anchor) this.anchorToCamera(this.anchor.eye, moved(this.anchor.at));
	}
	take(q, tilt, angle, nowMs, recenterSec) {
		if (nowMs < (this.history.at(-1)?.ms ?? nowMs)) return false;
		if (this.now === null) {
			this.steady = this.smooth = this.reference = q;
			this.tilt = tilt;
			this.clockMs = nowMs;
		} else if (angle !== this.angle) {
			const turned = aboutZ(this.angle - angle);
			this.reference = multiplyQuaternions(this.reference, turned);
			this.steady = this.smooth = q;
			this.means = [{
				x: 0,
				y: 0,
				z: 0
			}, {
				x: 0,
				y: 0,
				z: 0
			}];
			this.history = [];
			this.anchor = null;
		}
		this.now = q;
		this.measured = tilt;
		this.angle = angle;
		this.recenterSec = recenterSec;
		this.advance(nowMs);
		this.history.push({
			ms: nowMs,
			q,
			steady: this.steady
		});
		while (this.history.length > 2 && this.history[0].ms < nowMs - HISTORY_MS) this.history.shift();
		return true;
	}
	/** Lets the time pass in which nothing new is told. To be called for each picture. */
	advance(nowMs) {
		const seconds = (nowMs - this.clockMs) / 1e3;
		if (!this.now || !(seconds > 0)) return;
		this.clockMs = nowMs;
		this.watch(this.now, seconds, nowMs);
		this.steadyTurn(this.now, seconds);
		this.steadyTilt(seconds);
		if (this.recenterSec > 0) {
			const timeSec = this.posture === "table" ? Math.min(RECENTER_ON_TABLE_SEC, this.recenterSec) : this.recenterSec;
			this.reference = slerpQuaternions(this.reference, this.steady, covered(seconds, timeSec));
		}
	}
	/** Tells whether the device is held or lies still. */
	watch(now, seconds, nowMs) {
		const next = slerpQuaternions(this.smooth, now, covered(seconds, .05)), turn = turnVector(multiplyQuaternions(next, invertQuaternion(this.smooth)));
		this.smooth = next;
		this.speed += (length(turn) / seconds - this.speed) * covered(seconds, .08);
		const [mean, trend] = this.means, share = covered(seconds, TREND_SEC);
		for (const axis of [
			"x",
			"y",
			"z"
		]) {
			mean[axis] += (turn[axis] / seconds - mean[axis]) * share;
			trend[axis] += (mean[axis] - trend[axis]) * share;
		}
		const motion = this.motion && nowMs - this.motion.ms < MOTION_STALE_MS ? this.motion : null, speed = Math.max(this.speed, motion?.speed ?? 0);
		if (this.lock) {
			const { lock } = this;
			if (this.told !== "table" && this.told !== "stand" && (speed > STIRRED_DEG_PER_SEC || Math.abs(this.measured - lock.tilt) > STIRRED_DEG)) {
				this.lock = this.calm = null;
				return;
			}
			lock.mean += (this.measured - lock.mean) * covered(seconds, 1);
			if (Math.abs(lock.mean - lock.tilt) > TILT_IGNORED_DEG) lock.tilt = lock.mean;
			return;
		}
		if (this.told === "handheld" || !(speed < CALM_DEG_PER_SEC)) {
			this.calm = null;
			return;
		}
		this.calm ??= {
			sec: 0,
			tilt: this.measured
		};
		this.calm.sec += seconds;
		this.calm.tilt += (this.measured - this.calm.tilt) * Math.min(1, seconds / this.calm.sec);
		if (this.calm.sec >= ((motion?.force ?? 0) < CALM_M_PER_SEC2 ? CALM_SEC : CALM_WITHOUT_PROOF_SEC)) this.lock = {
			tilt: this.calm.tilt,
			mean: this.calm.tilt,
			reached: false
		};
	}
	steadyTurn(now, seconds) {
		const off = angleBetween(this.steady, now);
		if (off > JUMP_DEG) {
			this.steady = now;
			this.turning = 1;
			return;
		}
		const meant = ramp(length(this.means[1]), DRIFTS_DEG_PER_SEC, TURNS_DEG_PER_SEC);
		this.turning += (meant - this.turning) * covered(seconds, meant > this.turning ? SET_OUT_SEC : SETTLE_SEC);
		const ignores = this.lock ? 1 : Math.min(1, (off / IGNORED_DEG) ** 2);
		const share = covered(seconds, REST_SEC * (1 - this.turning) ** 2) * (this.turning + (1 - this.turning) * ignores), leash = LEASH_DEG * (1 - this.turning);
		this.steady = slerpQuaternions(this.steady, now, off * (1 - share) > leash ? 1 - leash / off : share);
	}
	steadyTilt(seconds) {
		const { lock } = this, off = (lock?.tilt ?? this.measured) - this.tilt, far = Math.abs(off);
		let timeSec = TILT_SLOW_SEC * (TILT_QUICK_SEC / TILT_SLOW_SEC) ** ramp(far, TILT_TREMBLE_DEG, TILT_MEANT_DEG);
		if (lock) {
			lock.reached ||= far < .02;
			timeSec = lock.reached ? LOCKED_SLOW_SEC : Math.min(LOCKED_QUICK_SEC, timeSec);
		}
		this.tilt += off * covered(seconds, timeSec) * (lock ? 1 : Math.min(1, (far / TILT_IGNORED_DEG) ** 2));
	}
	/** Forgets everything, as before the first sample. */
	reset() {
		Object.assign(this, new GyroTracker());
	}
	/** How the device was turned at that time, as far as it is remembered. */
	quaternionAt(ms) {
		return this.recall(ms, "q", this.quaternion);
	}
	/** The same without the trembling of the hand. */
	steadyQuaternionAt(ms) {
		return this.recall(ms, "steady", this.steadyQuaternion);
	}
	recall(ms, which, latest) {
		const after = this.history.findIndex((entry) => entry.ms >= ms);
		if (after < 0) return latest;
		const b = this.history[after], a = this.history[after - 1];
		return a ? slerpQuaternions(a[which], b[which], (ms - a.ms) / (b.ms - a.ms)) : b[which];
	}
	/** The way the device is held now becomes the middle. */
	recenter() {
		this.reference = this.steadyQuaternion;
	}
	/**
	* Where a viewer who was at the place of rest and has not moved is now. `sensitivity` enlarges how far aside that is,
	* not the distance. The place of rest is before the middle, and toward the lower edge of a screen on a table.
	*/
	parallaxEye(restDistanceMm, sensitivity = 1) {
		const { x, y, z } = rotateVector(multiplyQuaternions(invertQuaternion(this.steadyQuaternion), this.reference), {
			x: 0,
			y: 0,
			z: restDistanceMm
		});
		return limitAside({
			x: x * sensitivity,
			y: y * sensitivity + restOffsetY(this.tilt, restDistanceMm),
			z
		});
	}
	/** Remembers where on earth the camera saw the eye while the device was turned like `atQuaternion`. */
	anchorToCamera(cameraEyeMm, atQuaternion = this.steadyQuaternion) {
		this.anchor = {
			at: atQuaternion,
			eye: { ...cameraEyeMm },
			earth: rotateVector(atQuaternion, cameraEyeMm)
		};
	}
	releaseAnchor() {
		this.anchor = null;
	}
	/** Takes a point of the screen frame of the anchor to that of `to`; to that of the steady turn if left out. */
	turnSinceAnchor(to = this.steadyQuaternion) {
		return this.anchor ? multiplyQuaternions(invertQuaternion(to), this.anchor.at) : IDENTITY;
	}
	/** How far the anchored eye has moved in the screen frame only because the device has turned since. */
	predictShift() {
		if (!this.anchor) return {
			x: 0,
			y: 0,
			z: 0
		};
		const { eye, earth } = this.anchor, now = rotateVector(invertQuaternion(this.steadyQuaternion), earth);
		return {
			x: now.x - eye.x,
			y: now.y - eye.y,
			z: now.z - eye.z
		};
	}
};
/** Of the canonical face, in its centimetres: half its width, and how far the middle between the eyes is from that of the skull. */
var HALF_WIDTH = Math.max(...[...RIGID_FACE.values()].map(([x]) => x));
var EYES_FROM_CENTER = Math.hypot(...CANONICAL_HEAD_CENTER.map((value, i) => (CANONICAL_EYES.right[i] + CANONICAL_EYES.left[i]) / 2 - value));
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var cross = (a, b) => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
var within1 = (cosine) => Math.max(-1, Math.min(1, cosine));
var unit = (a) => {
	const size = Math.sqrt(dot(a, a));
	return [
		a[0] / size,
		a[1] / size,
		a[2] / size
	];
};
/** Solves a small linear system in place, or gives null when it has no single solution. */
function solve(rows) {
	const n = rows.length;
	for (let i = 0; i < n; i++) {
		let pivot = i;
		for (let k = i + 1; k < n; k++) if (Math.abs(rows[k][i]) > Math.abs(rows[pivot][i])) pivot = k;
		[rows[i], rows[pivot]] = [rows[pivot], rows[i]];
		const row = rows[i];
		if (!(Math.abs(row[i]) > 1e-30)) return null;
		for (let k = 0; k < n; k++) {
			if (k === i) continue;
			const share = rows[k][i] / row[i];
			for (let m = i; m <= n; m++) rows[k][m] -= share * row[m];
		}
	}
	return rows.map((row, i) => row[n] / row[i]);
}
var turned = ([a, b, c], v) => [
	dot(a, v),
	dot(b, v),
	dot(c, v)
];
var place = ({ rows, t }, point) => {
	const [x, y, z] = turned(rows, point);
	return [
		x + t[0],
		y + t[1],
		z + t[2]
	];
};
/** Beyond it, at 95° from the camera, no face is seen: what fits there is a hollow mask, whose nose points away. */
var TURNED_AWAY = .1;
var looksHere = (rows) => rows[2][2] < TURNED_AWAY && rows.every((row) => row.every(Number.isFinite));
/** A face that looks straight into the camera. */
var FRONTAL = [
	[
		1,
		0,
		0
	],
	[
		0,
		-1,
		0
	],
	[
		0,
		0,
		-1
	]
];
/**
* How the head is about turned, for a camera that is far away: the picture is then a linear function of the face. A flat
* picture fits nearly as well to a head that is turned the other way. The depth of the landmarks tells the two apart.
*/
function roughTurn(marks, hint) {
	const fit = (value) => {
		const normal = Array.from({ length: 4 }, () => [
			0,
			0,
			0,
			0,
			0
		]);
		for (const mark of marks) {
			const row = [
				...mark.point,
				1,
				value(mark)
			];
			for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) normal[a][b] += row[a] * row[b];
		}
		return solve(normal)?.slice(0, 3) ?? null;
	};
	const down = fit(({ v }) => v), away = fit(({ depth }) => depth);
	if (down && away && dot(away, away) > .1 * dot(down, down)) {
		const z = unit(away), x = unit(cross(down, z)), rows = [
			x,
			cross(z, x),
			z
		];
		if (looksHere(rows)) return {
			rows,
			told: true
		};
	}
	if (hint) {
		const x = unit([
			hint[0],
			hint[4],
			hint[8]
		]), y = unit([
			-hint[1],
			-hint[5],
			-hint[9]
		]), rows = [
			x,
			y,
			cross(x, y)
		];
		if (looksHere(rows)) return {
			rows,
			told: true
		};
	}
	const across = fit(({ u }) => u);
	if (!across || !down) return {
		rows: FRONTAL,
		told: false
	};
	const x = unit(across), z = unit(cross(x, down)), rows = [
		x,
		cross(z, x),
		z
	];
	return {
		rows: looksHere(rows) ? rows : FRONTAL,
		told: false
	};
}
/** Where the skull hides the skin, MediaPipe puts the landmark on the outline, and the head would seem narrower and further away. */
var HIDDEN = {
	from: .4,
	to: -.05,
	share: .05
};
/** An error up to that share of the half width of the head is one of the shape or a tremble. A turned head has hidden landmarks, which are further off. */
var FITS = {
	frontal: .2,
	turned: .1
}, HIDES_FROM_DEG = 20, HIDES_DEG = 42;
/** How much each landmark counts for a head that is about there: its place alone, and how far it is off. */
function weighing({ rows, t }, halfWidth) {
	const hides = ramp(Math.acos(within1((rows[0][2] * t[0] + rows[1][2] * t[1] + rows[2][2] * t[2]) / -Math.hypot(...t))) / RAD$1, HIDES_FROM_DEG, HIDES_DEG);
	const fits = (FITS.frontal + (FITS.turned - FITS.frontal) * hides) * halfWidth / t[2];
	const weigh = ({ normal, u, v }, off) => {
		const [x, y, z] = turned(rows, normal), seen = ramp(-(x * u + y * v + z) / Math.hypot(u, v, 1), HIDDEN.to, HIDDEN.from);
		return (1 - hides * (1 - HIDDEN.share) * (1 - seen)) * (off > fits ? (fits / off) ** 2 : 1);
	};
	return {
		hides,
		weigh
	};
}
/** Where a head that is turned like that is, from the landmarks that are not hidden. */
function placeTurned(rows, marks, halfWidth) {
	const normal = Array.from({ length: 3 }, () => [
		0,
		0,
		0,
		0
	]), { weigh } = weighing({
		rows,
		t: [
			0,
			0,
			1
		]
	}, halfWidth);
	for (const mark of marks) {
		const [x, y, z] = turned(rows, mark.point), weight = weigh(mark, 0);
		for (const [row, on] of [[[
			1,
			0,
			-mark.u
		], mark.u * z - x], [[
			0,
			1,
			-mark.v
		], mark.v * z - y]]) {
			const equation = [...row, on];
			for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) normal[a][b] += weight * equation[a] * equation[b];
		}
	}
	const t = solve(normal);
	return t && t[2] > halfWidth ? {
		rows,
		t
	} : null;
}
/** One step of Gauss and Newton toward the pose in which the face is seen like that, with a small turn and a shift. */
function refine(pose, marks, halfWidth, told) {
	const normal = Array.from({ length: 6 }, () => [
		0,
		0,
		0,
		0,
		0,
		0,
		0
	]), { hides, weigh } = weighing(pose, halfWidth);
	let error = 0, sum = 0;
	for (const mark of marks) {
		const [x, y, z] = place(pose, mark.point), u = x / z, v = y / z, inverse = 1 / z, offU = mark.u - u, offV = mark.v - v;
		const rx = x - pose.t[0], ry = y - pose.t[1], rz = z - pose.t[2], weight = weigh(mark, Math.hypot(offU, offV));
		for (const [du, dv, dw, off] of [[
			inverse,
			0,
			-u * inverse,
			offU
		], [
			0,
			inverse,
			-v * inverse,
			offV
		]]) {
			const row = [
				dw * ry - dv * rz,
				du * rz - dw * rx,
				dv * rx - du * ry,
				du,
				dv,
				dw,
				off
			];
			for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) normal[a][b] += weight * row[a] * row[b];
			error += weight * off * off;
		}
		sum += weight;
	}
	if (told) {
		const columns = (rows, k) => [
			rows[0][k],
			rows[1][k],
			rows[2][k]
		], trust = TOLD_COUNTS * hides * (halfWidth / pose.t[2]) ** 2;
		for (const k of [
			0,
			1,
			2
		]) cross(columns(pose.rows, k), columns(told, k)).forEach((off, axis) => {
			normal[axis][6] += trust * off / 2;
		});
		for (const axis of [
			0,
			1,
			2
		]) normal[axis][axis] += trust;
	}
	const step = solve(normal);
	if (!step) return null;
	const [a, b, c, dx, dy, dz] = step, angle = Math.hypot(a, b, c);
	const share = angle > 0 ? Math.sin(angle / 2) / angle : .5, turn = {
		x: a * share,
		y: b * share,
		z: c * share,
		w: Math.cos(angle / 2)
	};
	const columns = [
		0,
		1,
		2
	].map((k) => rotateVector(turn, {
		x: pose.rows[0][k],
		y: pose.rows[1][k],
		z: pose.rows[2][k]
	}));
	const row = (axis) => [
		columns[0][axis],
		columns[1][axis],
		columns[2][axis]
	];
	return {
		pose: {
			rows: [
				row("x"),
				row("y"),
				row("z")
			],
			t: [
				pose.t[0] + dx,
				pose.t[1] + dy,
				pose.t[2] + dz
			]
		},
		error: Math.sqrt(error / sum),
		moved: angle + Math.hypot(dx, dy, dz) / Math.abs(pose.t[2])
	};
}
/** With half of the face hidden the picture hardly tells how the head is turned. What MediaPipe has made of that then counts as so many landmarks. */
var TOLD_COUNTS = 5;
var STEPS = 30;
/** What is further off than this share of the half width of the head is no face. */
var NO_FACE_SHARE = .22;
var FACES_DEG = 25, LOOKS_AWAY_DEG = 75;
/**
* Both eyes and the skull in the camera frame from the 468 or 478 landmarks of MediaPipe, given in shares of the picture.
* The rigid part of the canonical face is fitted to them in perspective, so neither speech nor a turned head changes the
* distance. Null when the landmarks are not those of a face before the camera.
*/
function solveEyesFromLandmarks(landmarks, { widthPx, heightPx, fovDeg, ipdMm, headTransform }) {
	const focal = Math.max(widthPx, heightPx) / 2 / Math.tan(fovDeg * RAD$1 / 2);
	const scale = ipdMm / Math.hypot(...CANONICAL_EYES.right.map((value, i) => value - CANONICAL_EYES.left[i]));
	const sized = ([x, y, z]) => [
		x * scale,
		y * scale,
		z * scale
	], halfWidth = HALF_WIDTH * scale;
	const marks = [];
	for (const [index, point] of RIGID_FACE) {
		const landmark = landmarks[index];
		if (!landmark || !Number.isFinite(landmark.x) || !Number.isFinite(landmark.y)) return null;
		const { x, y, z = 0 } = landmark;
		marks.push({
			point: sized(point),
			normal: RIGID_FACE_NORMALS.get(index),
			u: (x - .5) * widthPx / focal,
			v: (y - .5) * heightPx / focal,
			depth: Number.isFinite(z) ? z * widthPx / focal : 0
		});
	}
	const rough = roughTurn(marks, headTransform);
	let pose = placeTurned(rough.rows, marks, halfWidth), error = 1e400;
	for (let i = 0; pose && i < STEPS; i++) {
		const next = refine(pose, marks, halfWidth, rough.told ? rough.rows : null);
		if (!next) return null;
		({pose, error} = next);
		if (next.moved < 1e-7) break;
	}
	if (!pose || !looksHere(pose.rows) || !(error * pose.t[2] < NO_FACE_SHARE * halfWidth)) return null;
	const { rows } = pose, at = (point) => {
		const [x, y, z] = place(pose, sized(point));
		return {
			x,
			y,
			z
		};
	};
	const right = at(CANONICAL_EYES.right), left = at(CANONICAL_EYES.left), head = at(CANONICAL_HEAD_CENTER), away = length(head);
	if (!(right.z > 0 && left.z > 0 && away > EYES_FROM_CENTER * scale)) return null;
	const facingShare = 1 - ramp(Math.acos(within1(-(rows[0][2] * head.x + rows[1][2] * head.y + rows[2][2] * head.z) / away)) / RAD$1, FACES_DEG, LOOKS_AWAY_DEG), nearer = 1 - EYES_FROM_CENTER * scale / away;
	const stabilized = (axis) => head[axis] * nearer + ((right[axis] + left[axis]) / 2 - head[axis] * nearer) * facingShare;
	return {
		rightEyeCamMm: right,
		leftEyeCamMm: left,
		headCenterCamMm: head,
		headYawDeg: Math.atan2(rows[0][2], -rows[2][2]) / RAD$1,
		headPitchDeg: Math.asin(within1(-rows[1][2])) / RAD$1,
		facingShare,
		stabilizedEyeCamMm: {
			x: stabilized("x"),
			y: stabilized("y"),
			z: stabilized("z")
		},
		errorPx: error * focal
	};
}
// src/core/filter.ts
var AXES = [
	"x",
	"y",
	"z"
];
var FURTHEST_MS = 200;
var GAP_SEC = .5;
/** How long the eye stays where it was when the viewer is not seen: trackers lose a face that is still there. */
var HOLD_LOST_SEC = 2;
var TO_IDLE_SEC = 1;
var RESTING_MM_PER_SEC = 30, DISTANCE_SHARE = .35, DRIFTS_MM_PER_SEC = 40;
var WARMUP_SAMPLES = 4;
/** `balanced` was tuned on the heads of people who talk, with the tremble that a face tracker has on real faces. */
var SMOOTHING_PRESETS = {
	crisp: {
		easeSec: .14,
		briskMmPerSec: 40,
		goingMmPerSec: 70
	},
	balanced: {
		easeSec: .3,
		briskMmPerSec: 60,
		goingMmPerSec: 110
	},
	smooth: {
		easeSec: .55,
		briskMmPerSec: 90,
		goingMmPerSec: 160
	}
};
function resolveSmoothing({ smoothing, easeSec, briskMmPerSec, goingMmPerSec }) {
	return smoothing === "custom" ? {
		easeSec,
		briskMmPerSec,
		goingMmPerSec
	} : SMOOTHING_PRESETS[smoothing];
}
/** The share of the way that an exponential approach covers in `seconds`. */
var approach = (seconds, timeSec) => 1 - Math.exp(-seconds / timeSec);
var FADE = .25;
var drift = (h) => FADE * FADE * (h / FADE - 1 + Math.exp(-h / FADE));
var UNSURE = [
	4,
	0,
	0,
	2500,
	0,
	25e3
];
/**
* One coordinate of a head: a Kalman filter for a place, a speed and an acceleration that fades within `FADE` seconds
* (Singer's model of a target that manoeuvres). `drive` is how suddenly the acceleration changes.
*/
var Track = class {
	drive;
	place = 0;
	speed = 0;
	acceleration = 0;
	p = [...UNSURE];
	constructor(drive) {
		this.drive = drive;
	}
	start(place) {
		this.place = place;
		this.speed = this.acceleration = 0;
		this.p = [...UNSURE];
	}
	sample(place, h, noise) {
		const { drive } = this, keep = Math.exp(-h / FADE), xa = drift(h), va = FADE * (1 - keep);
		this.place += this.speed * h + this.acceleration * xa;
		this.speed += this.acceleration * va;
		this.acceleration *= keep;
		const [xx, xv, ax, vv, av, aa] = this.p;
		const bx = xx + h * xv + xa * ax, bv = xv + h * vv + xa * av, ba = ax + h * av + xa * aa, cv = vv + va * av, ca = av + va * aa;
		const q0 = bx + h * bv + xa * ba + drive * h ** 5 / 20, q1 = bv + va * ba + drive * h ** 4 / 8, q2 = keep * ba + drive * h ** 3 / 6;
		const q3 = cv + va * ca + drive * h ** 3 / 3, q4 = keep * ca + drive * h * h / 2, q5 = keep * keep * aa + drive * h;
		const sum = q0 + noise, k0 = q0 / sum, k1 = q1 / sum, k2 = q2 / sum, off = place - this.place;
		this.place += k0 * off;
		this.speed += k1 * off;
		this.acceleration += k2 * off;
		this.p = [
			q0 - k0 * q0,
			q1 - k0 * q1,
			q2 - k0 * q2,
			q3 - k1 * q1,
			q4 - k1 * q2,
			q5 - k2 * q2
		];
	}
	after(h) {
		return this.place + this.speed * h + this.acceleration * drift(h);
	}
};
var DRIVE = {
	x: 2e7,
	y: 2e7,
	z: 2e4
};
var TREMBLE = 15;
/**
* The eye at any time, from samples that come late and tremble. A still head gets a still picture and a moving one is
* met where it will be; its speed decides between them without a step. How much the measurement trembles is learnt from
* it. When the viewer is lost the eye waits for `HOLD_LOST_SEC`, and then goes back to the middle and wanders slowly,
* which shows that there is depth.
*/
var EyeFilter = class {
	smoothing;
	heads = AXES.map((axis) => ({
		axis,
		path: new Track(DRIVE[axis]),
		noise: axis === "z" ? 1 : .04,
		before: [],
		shown: 0
	}));
	last = null;
	drawn = null;
	tracked = false;
	/** The time of the first picture without the viewer. */
	lostMs = null;
	weight = 0;
	speed = 0;
	/** How fast the head comes nearer or goes away, and how much of that is believed. */
	leaning = 0;
	samples = 0;
	constructor(smoothing = SMOOTHING_PRESETS.balanced) {
		this.smoothing = smoothing;
	}
	get seen() {
		return this.tracked;
	}
	/** Nobody is seen any more. */
	lost() {
		this.tracked = false;
	}
	/** The same without waiting for them: where they were says nothing any more. */
	giveUp() {
		this.tracked = false;
		this.lostMs = -1e400;
	}
	/**
	* `fresh`: the sample comes from another input, whose clock may be behind, and has nothing to do with those before it.
	* Any other that is older than the last is dropped.
	*/
	sample(point, atMs, { fresh = false } = {}) {
		if (![
			point.x,
			point.y,
			point.z,
			atMs
		].every(Number.isFinite)) return false;
		const seconds = this.last === null ? 1e400 : (atMs - this.last) / 1e3;
		if (!fresh && seconds <= 0) return false;
		const starts = fresh || !this.tracked || seconds > GAP_SEC;
		for (const head of this.heads) {
			const place = point[head.axis];
			if (starts) {
				head.path.start(place);
				head.before = [place];
				continue;
			}
			head.before.push(place);
			if (head.before.length > 4) {
				head.before.shift();
				const [a, b, c, d] = head.before, tremble = (d - 3 * c + 3 * b - a) ** 2 / 20;
				head.noise += (Math.min(tremble, 9 * head.noise) - head.noise) * Math.min(1, seconds / .7);
				head.noise = Math.max(.0016, Math.min(100, head.noise));
			}
			head.path.sample(place, seconds, TREMBLE * head.noise);
		}
		this.samples = starts ? 1 : this.samples + 1;
		const [vx, vy, vz] = this.heads.map((head) => head.path.speed);
		const follow = (from, to) => this.samples <= WARMUP_SAMPLES ? 0 : from + (to - from) * approach(seconds, to > from ? .03 : .8);
		this.leaning = follow(this.leaning, Math.abs(vz));
		this.speed = follow(this.speed, Math.hypot(vx, vy, vz * this.distanceShare()));
		this.last = atMs;
		this.tracked = true;
		this.lostMs = null;
		return true;
	}
	distanceShare() {
		return DISTANCE_SHARE + .5 * Math.max(0, Math.min(1, (this.leaning - DRIFTS_MM_PER_SEC) / 100));
	}
	/** How far `point` is from the last place that is known, after a turn and a shift of the screen frame. */
	distanceTo(point, turn, shift) {
		const [x, y, z] = this.heads.map((head) => head.path.place), at = rotateVector(turn, {
			x,
			y,
			z
		});
		return Math.hypot(point.x - at.x - shift.x, point.y - at.y - shift.y, point.z - at.z - shift.z);
	}
	/** Moves all that is known, for a screen that has itself moved. */
	shift(by) {
		for (const head of this.heads) {
			head.path.place += by[head.axis];
			head.shown += by[head.axis];
			head.before = head.before.map((place) => place + by[head.axis]);
		}
	}
	/**
	* Turns all that is known into another screen frame. How sure each axis is stays with the axis: between two samples a
	* device turns by little.
	*/
	rotate(turn) {
		const vectors = [
			[(head) => head.path.place, (head, value) => {
				head.path.place = value;
			}],
			[(head) => head.path.speed, (head, value) => {
				head.path.speed = value;
			}],
			[(head) => head.path.acceleration, (head, value) => {
				head.path.acceleration = value;
			}],
			[(head) => head.shown, (head, value) => {
				head.shown = value;
			}],
			...this.heads[0].before.map((_, i) => [(head) => head.before[i], (head, value) => {
				head.before[i] = value;
			}])
		];
		for (const [get, set] of vectors) {
			const [x, y, z] = this.heads.map(get), turned = rotateVector(turn, {
				x,
				y,
				z
			});
			for (const head of this.heads) set(head, turned[head.axis]);
		}
	}
	/** Where the eye is at that time, usually when the picture drawn now is seen. To be asked once for each picture. */
	at(atMs, { screenHeightMm, still = false, turn, shift, idleShift, tiltDeg = 0 }) {
		const { easeSec, briskMmPerSec, goingMmPerSec } = this.smoothing;
		const rest = restViewingDistanceMm(screenHeightMm), clock = atMs / 1e3;
		const wander = still ? {
			x: 0,
			y: 0
		} : {
			x: rest * .16 * Math.sin(clock * .45),
			y: rest * .04 * Math.sin(clock * .31)
		};
		const middle = {
			x: wander.x,
			y: screenHeightMm * .12 + wander.y + restOffsetY(tiltDeg, rest),
			z: rest
		};
		const idle = idleShift ? limitAside({
			x: middle.x + idleShift.x,
			y: middle.y + idleShift.y,
			z: middle.z + idleShift.z
		}) : middle;
		const dt = this.drawn === null ? 0 : Math.max(0, Math.min(.1, (atMs - this.drawn) / 1e3));
		this.drawn = atMs;
		const unseen = this.weight < .001;
		if (!this.tracked) this.lostMs ??= atMs;
		const here = this.tracked || !unseen && atMs - this.lostMs < 2e3;
		this.weight += ((here ? 1 : 0) - this.weight) * approach(dt, here ? .14 : TO_IDLE_SEC);
		if (this.last === null || this.weight < .001 && !this.tracked) return idle;
		const share = this.weight * this.weight * (3 - 2 * this.weight);
		const ease = easeSec / (1 + this.speed / briskMmPerSec);
		const going = Math.max(0, Math.min(1, this.speed / RESTING_MM_PER_SEC - 1)) * this.speed ** 2 / (this.speed ** 2 + goingMmPerSec ** 2);
		const ahead = Math.max(0, Math.min(FURTHEST_MS, atMs - this.last)) / 1e3 + ease;
		if (this.tracked) for (const head of this.heads) {
			const { axis, path } = head, place = path.place + (path.after(ahead) - path.place) * going * (axis === "z" ? this.distanceShare() : 1);
			head.shown = unseen ? place : head.shown + (place - head.shown) * approach(dt, ease);
		}
		const [x, y, z] = this.heads.map((head) => head.shown);
		const eye = turn ? rotateVector(turn, {
			x,
			y,
			z
		}) : {
			x,
			y,
			z
		};
		if (shift) for (const axis of AXES) eye[axis] += shift[axis];
		return {
			x: idle.x + (eye.x - idle.x) * share,
			y: idle.y + (eye.y - idle.y) * share,
			z: idle.z + (eye.z - idle.z) * share
		};
	}
};
/** From this facing share on, at about 30°, the distance of a head is believed at once, and below the second hardly at all. */
var RANGE_SURE = .95, RANGE_HELD_SEC = 1.5;
/**
* The distance of a head whose face may look away. Its size in the picture is then a guess that jumps, while a head that
* turns hardly comes nearer, so the distance from before the turn is held and follows slowly.
*/
var HeadRange = class {
	range = 0;
	last = -1e400;
	/** `facingShare` is that of `solveEyesFromLandmarks`. */
	hold(rangeMm, facingShare, atMs) {
		const seconds = (atMs - this.last) / 1e3, unsure = Math.max(0, Math.min(1, (RANGE_SURE - facingShare) / .44999999999999996));
		this.last = atMs;
		this.range += (rangeMm - this.range) * (unsure > 0 && seconds < GAP_SEC ? approach(Math.max(0, seconds), RANGE_HELD_SEC * unsure) : 1);
		return this.range;
	}
};
// src/core/frustum.ts
var RAD = Math.PI / 180;
var DEEP = 1.06, STANDS = .26;
var MIDDLE = .51, MIDDLE_FLAT = {
	up: 1.06,
	back: .32
};
var SOON_UP = 1.25, LATE_BACK = 1.5;
var HIGH = {
	share: 1.62,
	more: .4
}, FRONT = {
	share: .9,
	more: -.13
};
var MARGIN = .008;
var ROLL_FOLLOWED_DEG = 25, MOST_ROLL_DEG = 30;
/**
* The projection of an eye that looks through a window whose middle is the origin of the screen frame. The camera is at
* the eye and looks straight at the plane of the window, so the view matrix is the shift by `-eye`. `eye.z` must be
* positive.
*/
function computeOffAxisPerspective(out, eye, windowWidth, windowHeight, near, far) {
	out.fill(0);
	out[0] = 2 * eye.z / windowWidth;
	out[5] = 2 * eye.z / windowHeight;
	out[8] = -2 * eye.x / windowWidth;
	out[9] = -2 * eye.y / windowHeight;
	out[10] = -(far + near) / (far - near);
	out[11] = -1;
	out[14] = -2 * far * near / (far - near);
	return out;
}
/** How far a rectangle reaches along its side `along` at the roll at which it reaches furthest. */
function reach(along, across) {
	const most = MOST_ROLL_DEG * RAD;
	return Math.atan2(across, along) <= most ? Math.hypot(along, across) : along * Math.cos(most) + across * Math.sin(most);
}
/** The room for a window of that size. It encloses the glass at every lean from 0° to 90° and at every roll. */
function computeRoomSize(windowWidth, windowHeight) {
	const h = windowHeight, half = reach(h, windowWidth) / 2 + MARGIN * h;
	return {
		roomWidth: reach(windowWidth, h) + 2 * MARGIN * h,
		roomHeight: Math.max(HIGH.share * half + HIGH.more * h, 2 * half),
		roomFront: FRONT.share * half + FRONT.more * h,
		roomDepth: Math.max(DEEP * h, half + MIDDLE_FLAT.back * h),
		standingDepth: STANDS * h
	};
}
function followedRoll(rollDeg) {
	const over = Math.abs(rollDeg) - ROLL_FOLLOWED_DEG, left = 5;
	return over <= 0 ? rollDeg : Math.sign(rollDeg) * (MOST_ROLL_DEG - left * Math.exp(-over / left));
}
/**
* While the glass leans back it goes up and then to the back through a room that stays as it is: at 0° it is a window before
* it and at 90° a skylight, through which somebody looks down on the floor. A screen that leans toward the viewer is held
* over somebody who lies: the room leans back with both, so it is seen as through an upright one.
*/
function computeTiltedGlassMatrices(options) {
	const { eyeMm, screenWidthMm, screenHeightMm, tiltDeg, rollDeg = 0, maxRoomLeanDeg, worldWindowHeight: h = screenHeightMm } = options;
	const unit = h / screenHeightMm, w = screenWidthMm * unit, roll = followedRoll(rollDeg) * RAD;
	const leanDeg = Math.max(0, Math.min(maxRoomLeanDeg, tiltDeg));
	const cos = Math.cos(leanDeg * RAD), sin = Math.sin(leanDeg * RAD), cosRoll = Math.cos(roll), sinRoll = Math.sin(roll);
	const upright = Math.max(MIDDLE * h, (h * cosRoll + w * Math.abs(sinRoll)) / 2 + MARGIN * h);
	const up = upright + (MIDDLE_FLAT.up * h - upright) * sin ** SOON_UP, back = -MIDDLE_FLAT.back * h * (1 - cos) ** LATE_BACK;
	const eye = {
		x: eyeMm.x * unit,
		y: eyeMm.y * unit,
		z: Math.max(h * .14, eyeMm.z * unit)
	};
	const [xx, xy, xz, yx, yy, yz, zy, zz] = [
		cosRoll,
		sinRoll * cos,
		-sinRoll * sin,
		-sinRoll,
		cosRoll * cos,
		-cosRoll * sin,
		sin,
		cos
	];
	const { near = Math.min(eye.z * .25, h * .03), far = eye.z + h * 8 } = options;
	return {
		projectionMatrix: computeOffAxisPerspective(/* @__PURE__ */ new Float32Array(16), eye, w, h, near, far),
		glassMatrix: new Float32Array([
			xx,
			xy,
			xz,
			0,
			yx,
			yy,
			yz,
			0,
			0,
			zy,
			zz,
			0,
			0,
			up,
			back,
			1
		]),
		viewMatrix: new Float32Array([
			xx,
			yx,
			0,
			0,
			xy,
			yy,
			zy,
			0,
			xz,
			yz,
			zz,
			0,
			-(xy * up + xz * back) - eye.x,
			-(yy * up + yz * back) - eye.y,
			-(zy * up + zz * back) - eye.z,
			1
		]),
		leanDeg,
		...computeRoomSize(w, h)
	};
}
/**
* Where a point is seen on the glass, and how large, that is straight behind the middle by `depthMm` (negative: before
* the glass). The line from the eye to `(x, y, -depth)` meets the glass at `scale * (x, y) + (shiftX, shiftY)`: what is
* behind the glass goes to the same side as the eye.
*/
function computeLayerShift(eye, depthMm) {
	const depth = Math.max(-.9 * eye.z, depthMm), scale = eye.z / (eye.z + depth);
	return {
		shiftXMm: (1 - scale) * eye.x,
		shiftYMm: (1 - scale) * eye.y,
		scale
	};
}
var text$1 = (value, digits = 4) => String(Number(value.toFixed(digits)) || 0);
/**
* The CSS `transform` of a layer at that depth. The layer has the size of the window and turns about its middle: its
* percentages are those of the window, so no pixel density is needed.
*/
function computeLayerTransformCss(eye, depthMm, screenWidthMm, screenHeightMm) {
	const { shiftXMm, shiftYMm, scale } = computeLayerShift(eye, depthMm);
	return `translate(${text$1(100 * shiftXMm / screenWidthMm)}%, ${text$1(-100 * shiftYMm / screenHeightMm)}%) scale(${text$1(scale, 5)})`;
}
/**
* What a stylesheet needs. CSS perspective is the same window as `computeOffAxisPerspective`, so in a size container
* `perspective: calc(var(--wb-perspective) * 100cqh); perspective-origin: var(--wb-origin-x) var(--wb-origin-y)` puts
* children with `translateZ()` in their place behind the glass.
*
* - `--wb-eye-x`, `--wb-eye-y`, `--wb-eye-z`, `--wb-screen-width`, `--wb-screen-height`: millimetres without a unit
* - `--wb-tilt`: an angle
* - `--wb-origin-x`, `--wb-origin-y`: the point of the window straight before the eye
* - `--wb-perspective`: the distance of the eye in heights of the window
*/
function computeCssParallaxVars({ eye, tiltDeg, screenWidthMm, screenHeightMm }) {
	return {
		"--wb-eye-x": text$1(eye.x, 3),
		"--wb-eye-y": text$1(eye.y, 3),
		"--wb-eye-z": text$1(eye.z, 3),
		"--wb-screen-width": text$1(screenWidthMm, 3),
		"--wb-screen-height": text$1(screenHeightMm, 3),
		"--wb-tilt": `${text$1(tiltDeg, 3)}deg`,
		"--wb-origin-x": `${text$1(50 + 100 * eye.x / screenWidthMm)}%`,
		"--wb-origin-y": `${text$1(50 - 100 * eye.y / screenHeightMm)}%`,
		"--wb-perspective": text$1(eye.z / screenHeightMm, 5)
	};
}
// src/core/engine.ts
var USUAL_RENDER_LAG_MS = 43;
var USUAL_CAMERA_LAG_MS = 40;
var FURTHEST_LAG_MS = 200;
var SILENT_MS = 500;
var SENSOR_QUIET_MS = 100;
var STALE_DRIVER_MS = 3e3;
var TILT_EASE_SEC = .09;
var STEADY_TILT_EASE_SEC = .03;
var PLACES_MS = 600;
var NEAREST_MM = 50, FURTHEST_MM = 5e3;
var RANK = {
	external: 3,
	camera: 2,
	pointer: 1,
	gyro: 0
};
var now = () => globalThis.performance?.now() ?? Date.now();
var finite = (...values) => values.every(Number.isFinite);
var within = (value, low, high) => Math.max(low, Math.min(high, value));
var driverOf = (kind) => kind === "idle" ? null : kind === "camera+gyro" ? "camera" : kind;
/** Whether the tracking mode lets that input move the eye. */
function drives({ tracking: { mode } }, driver) {
	return mode === "auto" || mode === driver || mode === "camera+gyro" && (driver === "camera" || driver === "gyro");
}
/** Whether the settings need an input of that kind. The gyroscope also measures the tilt of the screen. */
function engineNeedsSource(config, kind) {
	if (kind === "idle") return false;
	if (kind === "camera+gyro") return engineNeedsSource(config, "camera") || engineNeedsSource(config, "gyro");
	return drives(config, kind) || kind === "gyro" && config.screen.tiltMode === "auto";
}
/** Turns what the inputs tell into what each picture is drawn with. It needs no DOM and draws nothing itself. */
var WindowBoxEngine = class {
	config;
	gyro = new GyroTracker();
	filter;
	onSourceError;
	sources = /* @__PURE__ */ new Map();
	listeners = /* @__PURE__ */ new Set();
	unsubscribe;
	running = false;
	disposed = false;
	driver = null;
	/** Whose viewer is not seen just now, and may be back in a moment. */
	missing = null;
	heardMs = -1e400;
	raw = null;
	/** As an input has told it; `'gyro'` is as the gyroscope measures it from picture to picture. */
	tiltTarget = null;
	tiltShown = null;
	rollShown = null;
	drawnMs = null;
	measured = null;
	boxOffset = {
		boxOffsetXMm: 0,
		boxOffsetYMm: 0
	};
	aspect = null;
	device = null;
	lagMs = 43;
	cameraLagMs = USUAL_CAMERA_LAG_MS;
	calibratedSourceLagMs = null;
	lightModulator = null;
	/** How the device was held for the last picture of the camera, where no gyroscope tells it. */
	cameraAngle;
	worldMs = -1e400;
	worldTiltMs = -1e400;
	worldTurnMs = -1e400;
	/** When the device told last how it is turned. */
	turnedMs = -1e400;
	places = [];
	origin = null;
	/** Where the device was for the last picture of the camera. */
	anchorPlace = null;
	ambientLight = null;
	constructor({ store, config, onSourceError } = {}) {
		this.config = store ?? new ConfigStore({ initial: config });
		this.onSourceError = onSourceError;
		this.filter = new EyeFilter(resolveSmoothing(this.config.get().tracking));
		this.unsubscribe = this.config.subscribe((changed) => {
			this.filter.smoothing = resolveSmoothing(changed.tracking);
			const from = this.driver ?? this.missing;
			if (from && !drives(changed, from)) this.lose();
			this.sync();
		});
	}
	/** Adds an input in place of the one of its kind. It runs while the engine does and the settings need it. */
	async attachSource(source) {
		if (this.sources.get(source.kind)?.source !== source) {
			this.detachSource(source.kind);
			this.sources.set(source.kind, {
				source,
				state: "idle"
			});
		}
		await this.launch(source.kind);
	}
	detachSource(kind) {
		const entry = this.sources.get(kind);
		if (!entry) return;
		this.sources.delete(kind);
		this.halt(kind, entry);
		entry.source.dispose?.();
	}
	/** Starts the inputs. When some do not start, the others still run and the first error is thrown. */
	async start() {
		if (this.disposed) throw new Error("This WindowBoxEngine is disposed.");
		this.running = true;
		const failed = (await Promise.allSettled([...this.sources.keys()].map((kind) => this.launch(kind)))).find((result) => result.status === "rejected");
		if (failed) throw failed.reason;
	}
	stop() {
		this.running = false;
		for (const [kind, entry] of this.sources) this.halt(kind, entry);
		this.lose();
	}
	/** Stops for good. A store that was handed in stays usable. */
	dispose() {
		this.stop();
		for (const kind of [...this.sources.keys()]) this.detachSource(kind);
		this.disposed = true;
		this.lightModulator = null;
		this.unsubscribe();
		this.listeners.clear();
	}
	wants(kind, source) {
		return source.alwaysOn === true || engineNeedsSource(this.config.get(), kind);
	}
	async launch(kind) {
		const entry = this.sources.get(kind);
		if (!entry || entry.state === "started" || !this.running || !this.wants(kind, entry.source)) return;
		entry.state = "started";
		try {
			await entry.source.start(this);
		} catch (error) {
			entry.state = "failed";
			throw error;
		}
	}
	halt(kind, entry) {
		if (entry.state === "idle") return;
		entry.state = "idle";
		entry.source.stop();
		if (this.eyeIsFrom(kind)) this.lose();
		if (kind !== "camera" && kind !== "pointer" && !(kind === "external" && this.tiltTarget === "gyro")) this.tiltTarget = null;
		if (kind === "gyro" || kind === "camera+gyro") {
			this.leaveAnchor();
			this.gyro.reset();
		}
		if (kind === "external") this.forgetWorld();
	}
	/** Starts and stops inputs as the settings now need them: a camera that nobody needs must not see. */
	async sync() {
		await Promise.all([...this.sources].map(async ([kind, entry]) => {
			if (!this.wants(kind, entry.source)) return this.halt(kind, entry);
			try {
				await this.launch(kind);
			} catch (error) {
				if (!this.onSourceError) throw error;
				this.onSourceError(error, kind);
			}
		}));
	}
	pushScreenEyes({ x, y, z, timestampMs = now(), tiltDeg, light, confidence = 1, source = "external" }) {
		const driver = driverOf(source);
		if (this.disposed || !driver || !(confidence > 0)) return;
		if (tiltDeg !== void 0) this.setMeasuredScreenTilt(tiltDeg);
		this.tellLight(timestampMs, light);
		this.accept(driver, {
			x,
			y,
			z
		}, timestampMs);
	}
	pushCameraEyes(measurement) {
		const { rightEyeCamMm: a, leftEyeCamMm: b, timestampMs = now(), gimbalPanDeg = 0, gimbalTiltDeg = 0, pictureUpright, light } = measurement;
		if (this.disposed || !finite(gimbalPanDeg, gimbalTiltDeg)) return;
		this.tellLight(timestampMs, light);
		if (!this.gyro.active && this.cameraAngle !== void 0 && measurement.screenOrientationAngle !== void 0 && measurement.screenOrientationAngle !== this.cameraAngle) this.giveUp();
		this.cameraAngle = measurement.screenOrientationAngle;
		const { widthMm, heightMm } = this.screenSize();
		const eye = cameraToScreen({
			x: (a.x + b.x) / 2,
			y: (a.y + b.y) / 2,
			z: (a.z + b.z) / 2
		}, {
			camera: this.config.get().camera,
			screenWidthMm: widthMm,
			screenHeightMm: heightMm,
			screenTiltDeg: this.tilt(),
			screenOrientationAngle: measurement.screenOrientationAngle ?? this.gyro.screenOrientationAngle,
			gimbalPanDeg,
			gimbalTiltDeg,
			pictureUpright,
			detectedDevice: this.device,
			...this.boxOffset
		});
		this.accept("camera", eye, timestampMs);
	}
	pushGyro(sample) {
		const { alpha, beta, gamma, timestampMs = now() } = sample;
		if (this.disposed || !finite(beta, gamma, timestampMs) || alpha !== null && !finite(alpha)) return;
		const before = this.gyro.screenOrientationAngle, { screenOrientationAngle: angle = before } = sample;
		if (timestampMs - this.worldTurnMs < STALE_DRIVER_MS && angle === before) return;
		if (this.worldTurnMs > -1e400 && angle === before) this.gyro.rebase(deviceOrientationToQuaternion(alpha, beta, gamma, angle));
		this.worldTurnMs = -1e400;
		this.gyro.update(sample, timestampMs, this.config.get().tracking.gyroRecenterSec);
		if (angle !== before) this.lose();
		this.useTurn(timestampMs);
	}
	/** The device has turned: so has its tilt, and an eye that nothing sees is aside of it. */
	useTurn(atMs) {
		if (atMs - this.worldTiltMs >= STALE_DRIVER_MS) this.tiltTarget = "gyro";
		this.turnedMs = atMs;
		this.seeByTurn(atMs);
	}
	seeByTurn(atMs) {
		const { x, y, z } = this.gyro.parallaxEye(restViewingDistanceMm(this.screenSize().heightMm), this.config.get().tracking.gyroSensitivity);
		const shift = this.shiftSince(this.origin) ?? {
			x: 0,
			y: 0,
			z: 0
		};
		this.accept("gyro", limitAside({
			x: x + shift.x,
			y: y + shift.y,
			z: z + shift.z
		}), atMs);
	}
	pushWorldPose({ positionMm, quaternion, tiltDeg, posture, ambientLight, timestampMs = now() }) {
		if (this.disposed || !finite(timestampMs) || timestampMs < this.worldMs) return;
		this.worldMs = timestampMs;
		if (posture) this.gyro.tellPosture(posture);
		if (ambientLight !== void 0 && Number.isFinite(ambientLight)) this.ambientLight = Math.max(0, ambientLight);
		if (positionMm && finite(positionMm.x, positionMm.y, positionMm.z)) {
			const at = {
				x: positionMm.x,
				y: positionMm.y,
				z: positionMm.z
			};
			this.origin ??= at;
			this.places.push({
				ms: timestampMs,
				at
			});
			while (this.places.length > 2 && this.places[0].ms < timestampMs - PLACES_MS) this.places.shift();
		}
		if (quaternion) this.turnInWorld(quaternion, timestampMs);
		if (tiltDeg !== void 0 && Number.isFinite(tiltDeg)) {
			this.worldTiltMs = timestampMs;
			this.setMeasuredScreenTilt(tiltDeg);
		}
		if (this.gyro.active) this.useTurn(timestampMs);
	}
	turnInWorld({ x, y, z, w }, atMs) {
		const size = Math.hypot(x, y, z, w);
		if (!(size > 1e-6 && size < 1e400)) return;
		const turn = {
			x: x / size,
			y: y / size,
			z: z / size,
			w: w / size
		};
		if (atMs - this.worldTurnMs >= STALE_DRIVER_MS) this.gyro.rebase(worldToEarth(turn));
		this.worldTurnMs = atMs;
		this.gyro.updateFromWorld(turn, atMs, this.config.get().tracking.gyroRecenterSec);
	}
	forgetWorld() {
		this.anchorPlace = this.origin = this.ambientLight = null;
		this.places = [];
		this.worldMs = this.worldTiltMs = this.worldTurnMs = -1e400;
		this.gyro.tellPosture("unknown");
	}
	/** Where the device was at that time, as far as it is remembered. */
	placeAt(ms) {
		const { places } = this, after = places.findIndex((place) => place.ms >= ms), b = places.at(after), a = places[after - 1];
		if (!b || after <= 0 || !a) return b?.at ?? null;
		const share = (ms - a.ms) / (b.ms - a.ms), mix = (axis) => a.at[axis] + (b.at[axis] - a.at[axis]) * share;
		return {
			x: mix("x"),
			y: mix("y"),
			z: mix("z")
		};
	}
	/**
	* How far an eye that stays where it is in the room has moved in the screen frame while the device went from `from` to
	* `to`. Without the turn of the device in that room it faces along its `-z`.
	*/
	shiftSince(from, to = this.places.at(-1)?.at ?? null, turn = this.gyro.steadyQuaternion) {
		if (!from || !to) return null;
		const back = {
			x: from.x - to.x,
			y: from.y - to.y,
			z: from.z - to.z
		};
		if (this.worldTurnMs > -1e400) return rotateVector(invertQuaternion(turn), rotateVector(WORLD_TO_EARTH, back));
		const lean = (this.tiltShown ?? this.tilt()) * Math.PI / 180, sin = Math.sin(lean), cos = Math.cos(lean);
		return {
			x: back.x,
			y: back.y * cos - back.z * sin,
			z: back.y * sin + back.z * cos
		};
	}
	pushLost(source) {
		if (!this.driver || source !== void 0 && !this.eyeIsFrom(source)) return;
		this.filter.lost();
		this.missing = this.driver;
		this.driver = this.raw = null;
	}
	eyeIsFrom(source) {
		const from = this.driver ?? this.missing;
		return from !== null && (driverOf(source) === from || source === "camera+gyro" && from === "gyro");
	}
	setMeasuredScreenSize(widthMm, heightMm) {
		if (finite(widthMm, heightMm) && widthMm > 10 && heightMm > 10) this.measured = {
			widthMm,
			heightMm
		};
	}
	setViewportBounds({ boxWidthMm, boxHeightMm, boxOffsetXMm = 0, boxOffsetYMm = 0 }) {
		this.setMeasuredScreenSize(boxWidthMm, boxHeightMm);
		this.setBoxOffset(boxOffsetXMm, boxOffsetYMm);
	}
	setBoxOffset(boxOffsetXMm, boxOffsetYMm) {
		if (finite(boxOffsetXMm, boxOffsetYMm)) this.boxOffset = {
			boxOffsetXMm,
			boxOffsetYMm
		};
	}
	setDetectedDevice(profile) {
		this.device = profile;
	}
	/** The device that shows the picture, or null while it is not known. */
	get detectedDevice() {
		return this.device;
	}
	setMeasuredScreenTilt(tiltDeg) {
		if (Number.isFinite(tiltDeg)) this.tiltTarget = within(tiltDeg, -90, 90);
	}
	setRenderLagMs(lagMs, cameraLagMs) {
		if (Number.isFinite(lagMs)) this.lagMs = within(lagMs, 0, FURTHEST_LAG_MS);
		if (cameraLagMs !== void 0 && Number.isFinite(cameraLagMs)) this.cameraLagMs = within(cameraLagMs, 0, FURTHEST_LAG_MS);
	}
	/**
	* From the light on the camera to the stamp of its sample, as measured with the samples themselves, by whichever input
	* tells them. It counts for `'camera'` and `'external'` before every `cameraLagMs`; `null` forgets it.
	*/
	setCalibratedSourceLagMs(lagMs) {
		if (lagMs === null || Number.isFinite(lagMs)) this.calibratedSourceLagMs = lagMs === null ? null : within(lagMs, 0, FURTHEST_LAG_MS);
	}
	/** A host that was not measured is taken at its word: its stamps are the time of the light. */
	sourceLagMs(driver) {
		if (driver !== "camera" && driver !== "external") return 0;
		return this.calibratedSourceLagMs ?? (driver === "camera" ? this.cameraLagMs : 0);
	}
	/** From the drawing of a picture until it is seen, as `setRenderLagMs` told it last. */
	get renderLagMs() {
		return this.lagMs;
	}
	/** Lets it decide on `FrameState.lightMultiplier`, in place of the one before; returns what ends that. */
	setLightModulator(modulator) {
		this.lightModulator = modulator;
		return () => {
			if (this.lightModulator === modulator) this.lightModulator = null;
		};
	}
	tellLight(atMs, light) {
		if (light !== void 0 && finite(atMs, light)) this.lightModulator?.onFaceLight(atMs, light);
	}
	/** The way the device is held now becomes the middle. */
	recenter() {
		if (this.missing) this.lose();
		this.gyro.recenter();
		this.origin = this.places.at(-1)?.at ?? null;
	}
	lose() {
		this.filter.lost();
		this.leaveAnchor();
		this.driver = this.missing = this.raw = null;
		this.heardMs = -1e400;
	}
	/** The same where the eye that was held is of the screen as it was before. */
	giveUp() {
		this.lose();
		this.filter.giveUp();
	}
	/** The eye stays where the way of the device since the last picture of the camera has brought it. */
	leaveAnchor() {
		const shift = this.shiftSince(this.anchorPlace);
		this.filter.rotate(this.gyro.turnSinceAnchor());
		if (shift) this.filter.shift(shift);
		this.gyro.releaseAnchor();
		this.anchorPlace = null;
	}
	accept(driver, eye, atMs) {
		const config = this.config.get();
		if (!drives(config, driver) || !finite(eye.x, eye.y, eye.z, atMs)) return;
		if (!(eye.z > NEAREST_MM && Math.max(Math.abs(eye.x), Math.abs(eye.y), eye.z) < FURTHEST_MM)) return;
		if (this.driver && RANK[driver] < RANK[this.driver] && atMs - this.heardMs < SILENT_MS) return;
		const before = this.driver ?? this.missing;
		if (driver === "gyro" && (before === "camera" || before === "external") && atMs - this.heardMs < 2e3) return;
		const changes = driver !== before;
		const fuses = driver === "camera" && drives(config, "gyro") && this.gyro.active;
		if (!changes && atMs <= this.heardMs) return;
		const lightMs = atMs - this.sourceLagMs(driver), place = driver === "camera" ? this.placeAt(lightMs) : null;
		const pose = fuses ? this.poseAt(lightMs, eye, place) : void 0;
		if (changes) this.leaveAnchor();
		else {
			this.filter.rotate(this.gyro.turnSinceAnchor(pose));
			const shift = this.shiftSince(this.anchorPlace, place, pose);
			if (shift) this.filter.shift(shift);
		}
		if (!this.filter.sample(eye, atMs, { fresh: changes })) return;
		if (pose) this.gyro.anchorToCamera(eye, pose);
		else this.gyro.releaseAnchor();
		this.anchorPlace = place;
		this.driver = driver;
		this.missing = null;
		this.heardMs = atMs;
		this.raw = eye;
	}
	/**
	* How the device was turned when the camera saw the eye there. A hand that trembles moves the eye in the picture, and
	* the turn as it was measured undoes that. But the sensor also takes the jerks of a hand for turns that no picture
	* shows. So that one counts, the measured or the steady one, with which the viewer has moved less.
	*/
	poseAt(ms, eye, place) {
		const measured = this.gyro.quaternionAt(ms), steady = this.gyro.steadyQuaternionAt(ms);
		const far = (pose) => this.filter.distanceTo(eye, this.gyro.turnSinceAnchor(pose), this.shiftSince(this.anchorPlace, place, pose) ?? {
			x: 0,
			y: 0,
			z: 0
		});
		return far(measured) < far(steady) ? measured : steady;
	}
	/** Told of every frame; returns what ends that. */
	subscribe(listener) {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}
	/** The tilt that is measured or set, before easing. */
	tilt() {
		const { tiltMode, tiltDeg } = this.config.get().screen;
		if (tiltMode !== "auto" || this.tiltTarget === null) return tiltDeg;
		return this.tiltTarget === "gyro" ? this.gyro.tiltDeg : this.tiltTarget;
	}
	/** Only what measures the tilt also knows how the device is rolled. */
	roll() {
		return this.config.get().screen.tiltMode === "auto" ? this.gyro.rollDeg : 0;
	}
	worldPosition() {
		const at = this.places.at(-1)?.at, { origin } = this;
		return at && origin ? {
			x: at.x - origin.x,
			y: at.y - origin.y,
			z: at.z - origin.z
		} : null;
	}
	/** The physical size of the drawn area, as far as it is known. */
	screenSize() {
		return resolveScreenSize(this.config.get().screen, {
			aspect: this.aspect,
			measured: this.measured ?? this.deviceScreenSize()
		});
	}
	/** The largest area of the drawn shape on the screen of the device, as it is held. What is drawn smaller has to be measured. */
	deviceScreenSize() {
		if (!this.device) return null;
		const { widthMm, heightMm } = this.device, { aspect } = this;
		const screen = (this.gyro.active || !aspect ? this.gyro.screenOrientationAngle % 180 !== 0 : aspect.width > aspect.height !== widthMm > heightMm) ? {
			widthMm: heightMm,
			heightMm: widthMm
		} : {
			widthMm,
			heightMm
		};
		if (!aspect) return screen;
		const scale = Math.min(screen.widthMm / aspect.width, screen.heightMm / aspect.height);
		return {
			widthMm: aspect.width * scale,
			heightMm: aspect.height * scale
		};
	}
	/** To be called once for each picture, when its drawing begins. */
	frame({ nowMs = now(), viewportWidthPx = 0, viewportHeightPx = 0, worldWindowHeight, reducedMotion = false } = {}) {
		const { screen, tracking } = this.config.get();
		if (viewportWidthPx > 0 && viewportHeightPx > 0) {
			const turned = this.aspect && this.aspect.width > this.aspect.height !== viewportWidthPx > viewportHeightPx;
			this.aspect = {
				width: viewportWidthPx,
				height: viewportHeightPx
			};
			if (turned && this.missing) this.giveUp();
		}
		const { widthMm: screenWidthMm, heightMm: screenHeightMm } = this.screenSize();
		if ((this.driver === "camera" || this.driver === "external") && nowMs - this.heardMs > STALE_DRIVER_MS) this.lose();
		if (nowMs - this.worldMs > STALE_DRIVER_MS && this.gyro.active) this.gyro.tellPosture("unknown");
		this.gyro.advance(nowMs);
		if (this.gyro.active && nowMs - this.turnedMs > SENSOR_QUIET_MS) this.seeByTurn(nowMs);
		const seconds = this.drawnMs === null ? 0 : Math.max(0, nowMs - this.drawnMs) / 1e3, target = this.tilt();
		this.drawnMs = nowMs;
		const easeSec = screen.tiltMode === "auto" && this.tiltTarget === "gyro" ? STEADY_TILT_EASE_SEC : TILT_EASE_SEC;
		this.tiltShown = this.tiltShown === null ? target : this.tiltShown + (target - this.tiltShown) * approach(seconds, easeSec);
		const tiltDeg = this.tiltShown, roll = this.roll();
		const rollDeg = this.rollShown = this.rollShown === null ? roll : this.rollShown + (roll - this.rollShown) * approach(seconds, STEADY_TILT_EASE_SEC);
		const lookaheadMs = tracking.predictionMs === "auto" ? this.lagMs + this.sourceLagMs(this.driver) : tracking.predictionMs;
		const byCamera = this.driver === "camera" || this.missing === "camera";
		const turn = byCamera && this.gyro.active ? this.gyro.turnSinceAnchor() : void 0;
		const sinceOrigin = this.shiftSince(this.origin);
		const eye = this.filter.at(nowMs + lookaheadMs, {
			screenHeightMm,
			tiltDeg,
			turn,
			shift: byCamera && this.shiftSince(this.anchorPlace) || void 0,
			idleShift: sinceOrigin ?? void 0,
			still: tracking.idle === "still" || tracking.idle === "auto" && reducedMotion
		});
		eye.z = Math.max(NEAREST_MM, eye.z);
		const { projectionMatrix, viewMatrix, glassMatrix } = computeTiltedGlassMatrices({
			eyeMm: eye,
			screenWidthMm,
			screenHeightMm,
			tiltDeg,
			rollDeg,
			maxRoomLeanDeg: screen.maxRoomLeanDeg,
			worldWindowHeight
		});
		const fused = this.driver === "camera" && this.gyro.active && drives(this.config.get(), "gyro");
		const state = {
			eye,
			rawEye: this.raw && { ...this.raw },
			tiltDeg,
			rollDeg,
			posture: this.gyro.posture,
			worldPositionMm: this.worldPosition(),
			screenShiftMm: sinceOrigin && {
				x: -sinceOrigin.x,
				y: -sinceOrigin.y,
				z: -sinceOrigin.z
			},
			ambientLight: this.ambientLight,
			screenWidthMm,
			screenHeightMm,
			seen: this.driver !== null,
			activeSource: fused ? "camera+gyro" : this.driver ?? "idle",
			lookaheadMs,
			lightMultiplier: this.lightModulator?.multiplierAt(nowMs) ?? 1,
			projectionMatrix,
			viewMatrix,
			glassMatrix,
			cssVars: computeCssParallaxVars({
				eye,
				tiltDeg,
				screenWidthMm,
				screenHeightMm
			})
		};
		for (const listener of [...this.listeners]) listener(state);
		return state;
	}
};
// src/inputs/shared.ts
function configReader(config) {
	if (!config) return () => DEFAULT_CONFIG;
	return typeof config === "function" ? config : () => config.get();
}
/** Any multiple of a quarter turn as the angle of a screen; -90 is 270. */
function toScreenOrientationAngle(degrees) {
	if (typeof degrees !== "number" || !Number.isFinite(degrees) || degrees % 90 !== 0) return void 0;
	return (degrees % 360 + 360) % 360;
}
/** How the page is held, where the browser tells it. */
function readScreenOrientationAngle() {
	const { screen, orientation } = globalThis;
	return toScreenOrientationAngle(screen?.orientation?.angle) ?? toScreenOrientationAngle(orientation);
}
/** The same object without the fields that are undefined. */
function defined(fields) {
	return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== void 0));
}
// src/inputs/device.ts
var REFRESH_FRAMES = 15, REFRESH_WITHIN_MS = 1e3;
var FAST_HZ = 90;
var browser = () => globalThis.navigator;
/** Which way up the device is made to be held, whichever way it is held now. */
function readNaturalOrientation() {
	const { type, angle } = globalThis.screen?.orientation ?? {};
	if (!type || typeof angle !== "number") return void 0;
	return type.startsWith("landscape") === (angle % 180 === 0) ? "landscape" : "portrait";
}
/**
* The inset of the notch: above an upright page and beside a turned one. Undefined where it is 0, which only says that
* the page does not reach under it.
*/
function measureNotchInset() {
	if (typeof document === "undefined" || !document.documentElement) return void 0;
	const probe = document.createElement("div");
	probe.style.cssText = "position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;width:max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px));height:env(safe-area-inset-top,0px)";
	document.documentElement.append(probe);
	const { width, height } = probe.getBoundingClientRect();
	probe.remove();
	return Math.max(width, height) || void 0;
}
var hasShape = ({ screenWidthPt = 0, screenHeightPt = 0 }, short, long) => Math.min(screenWidthPt, screenHeightPt) === short && Math.max(screenWidthPt, screenHeightPt) === long;
/** What a page can tell at once about the device that shows it. Empty outside a browser. */
function readDeviceSignals() {
	const { userAgent, platform, maxTouchPoints, userAgentData } = browser() ?? {}, { screen, devicePixelRatio } = globalThis;
	const signals = defined({
		userAgent,
		platform: userAgentData?.platform || platform,
		maxTouchPoints,
		devicePixelRatio,
		screenWidthPt: screen?.width,
		screenHeightPt: screen?.height,
		naturalOrientation: readNaturalOrientation()
	});
	const safeAreaTopPx = /iPhone/.test(userAgent ?? "") && hasShape(signals, 375, 812) ? measureNotchInset() : void 0;
	return defined({
		...signals,
		safeAreaTopPx
	});
}
/** The model that Chrome tells only when it is asked. */
async function askModel() {
	try {
		return (await browser()?.userAgentData?.getHighEntropyValues?.(["model"]))?.model || void 0;
	} catch {
		return;
	}
}
/** The rate at which the browser draws, or undefined when it does not draw now, as in a hidden tab. */
function measureRefreshHz() {
	if (typeof requestAnimationFrame !== "function") return Promise.resolve(void 0);
	return new Promise((resolve) => {
		const stamps = [];
		const finish = (hz) => {
			clearTimeout(timer);
			cancelAnimationFrame(frame);
			resolve(hz);
		};
		const timer = setTimeout(finish, REFRESH_WITHIN_MS);
		const step = (nowMs) => {
			stamps.push(nowMs);
			if (stamps.length <= REFRESH_FRAMES) frame = requestAnimationFrame(step);
			else {
				const gaps = stamps.slice(1).map((stamp, i) => stamp - stamps[i]).sort((a, b) => a - b);
				finish(1e3 / gaps[7]);
			}
		};
		let frame = requestAnimationFrame(step);
	});
}
/**
* Finds out which phone or tablet shows the page, and with it where the front camera is and how large the screen is.
* `profile` holds what is known at once. `detect()` asks for the rest, and `learn()` takes what turns up later, such as
* the label of the open camera, which `CameraInput` tells.
*/
var DeviceInput = class {
	known;
	signals;
	found;
	asked = null;
	listeners = /* @__PURE__ */ new Set();
	/** `known` is what a host knows better than the browser. */
	constructor(known = {}) {
		this.known = known;
		this.signals = {
			...readDeviceSignals(),
			...known
		};
		this.found = matchDeviceProfile(this.signals);
	}
	get profile() {
		return this.found;
	}
	/** Asks the browser once for what it does not tell at once. It asks the person nothing, and does not fail. */
	detect() {
		return this.asked ??= this.ask();
	}
	async ask() {
		const model = await askModel();
		if (model) this.learn({ model });
		if (this.found?.confidence === "ambiguous" && hasShape(this.signals, 1024, 1366)) {
			const refreshHz = await measureRefreshHz();
			if (refreshHz !== void 0 && refreshHz >= FAST_HZ) this.learn({ refreshHz });
		}
		return this.found;
	}
	/** Adds what has become known. */
	learn(signals) {
		this.signals = {
			...this.signals,
			...signals,
			...this.known
		};
		const profile = matchDeviceProfile(this.signals);
		if (JSON.stringify(profile) === JSON.stringify(this.found)) return;
		this.found = profile;
		for (const listener of [...this.listeners]) listener(profile);
	}
	/** Told after each change; returns what ends that. */
	subscribe(listener) {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}
	/** Tells the engine the device, now if it is known and at each change; returns what ends that. */
	attachToEngine(engine) {
		if (this.found) engine.setDetectedDevice?.(this.found);
		return this.subscribe((profile) => engine.setDetectedDevice?.(profile));
	}
};
/** What is known at once about the device that shows the page; null for a computer. */
function detectBrowserDeviceSync(known) {
	return new DeviceInput(known).profile;
}
/** The same with what the browser tells only when it is asked. */
function detectBrowserDevice(known) {
	return new DeviceInput(known).detect();
}
// src/components/config-attributes.ts
/** The settings that each attribute decides on. The first is the one whose value it holds. */
var CONFIG_ATTRIBUTES = {
	preset: CONFIG_SCHEMA.map(({ path }) => path),
	mode: ["tracking.mode"],
	"camera-place": ["camera.place"],
	"camera-base": ["camera.base"],
	"camera-mount": ["camera.mountFrame"],
	"tilt-mode": ["screen.tiltMode"],
	"screen-tilt": ["screen.tiltDeg"],
	"screen-diagonal": ["screen.diagonalInches", "screen.sizeMode"],
	"screen-width-mm": ["screen.widthMm", "screen.sizeMode"],
	"screen-height-mm": ["screen.heightMm", "screen.sizeMode"],
	smoothing: ["tracking.smoothing"]
};
var CONFIG_ATTRIBUTE_NAMES = Object.keys(CONFIG_ATTRIBUTES);
var isConfigAttribute = (name) => Object.hasOwn(CONFIG_ATTRIBUTES, name);
var isPresetName = (name) => name !== null && Object.hasOwn(PRESETS, name);
function parsed$1(path, text) {
	return CONFIG_SCHEMA.find((field) => field.path === path).type === "number" ? text.trim() ? Number(text) : NaN : text;
}
/** What the attributes say, whatever order they are written in: the preset, and the others on top of it. */
function configFromAttributes(read) {
	const preset = read("preset");
	let config = isPresetName(preset) ? PRESETS[preset] : DEFAULT_CONFIG;
	const set = (path, value) => {
		config = normalizeConfig(configPatch(path, value), config);
	};
	for (const name of CONFIG_ATTRIBUTE_NAMES) {
		const text = read(name);
		if (name !== "preset" && text !== null) set(CONFIG_ATTRIBUTES[name][0], parsed$1(CONFIG_ATTRIBUTES[name][0], text));
	}
	if (read("screen-width-mm") !== null && read("screen-height-mm") !== null) set("screen.sizeMode", "manual");
	else if (read("screen-diagonal") !== null) set("screen.sizeMode", "diagonal");
	return config;
}
/** What a change of the attribute `name` changes; settings that it says nothing about stay as they are. */
function patchFromAttribute(name, read) {
	const config = configFromAttributes(read), patch = {};
	for (const path of CONFIG_ATTRIBUTES[name]) {
		const [group, key] = path.split(".");
		(patch[group] ??= {})[key] = configValue(config, path);
	}
	return patch;
}
// src/components/dom.ts
/** `HTMLElement`, or a stand-in where the module is only imported, as on a server. */
var HTMLElementBase = typeof HTMLElement === "undefined" ? class {} : HTMLElement;
/** What attaches a shadow tree. Its template is parsed and its stylesheet built once, for the first element. */
function shadowTree(html, css) {
	let template, sheet;
	return (host) => {
		const root = host.attachShadow({ mode: "open" });
		if (!template) {
			template = document.createElement("template");
			template.innerHTML = html;
		}
		root.append(template.content.cloneNode(true));
		if (typeof CSSStyleSheet !== "undefined" && "replaceSync" in CSSStyleSheet.prototype) {
			if (!sheet) {
				sheet = new CSSStyleSheet();
				sheet.replaceSync(css);
			}
			root.adoptedStyleSheets = [sheet];
		} else {
			const style = document.createElement("style");
			style.textContent = css;
			root.append(style);
		}
		return root;
	};
}
/** The `:state()` of an element, which does nothing where the browser has none. */
var CustomStates = class {
	states;
	constructor(host) {
		const states = "attachInternals" in host ? host.attachInternals().states : void 0;
		try {
			states?.add("idle");
			states?.delete("idle");
			this.states = states;
		} catch {}
	}
	toggle(name, on) {
		if (on) this.states?.add(name);
		else this.states?.delete(name);
	}
};
/** Hands properties that were set before the element was defined to its accessors, which they hide. */
function upgradeProperties(element, names) {
	const properties = element;
	for (const name of names) {
		if (!Object.hasOwn(properties, name)) continue;
		const value = properties[name];
		delete properties[name];
		properties[name] = value;
	}
}
/** The nearest `lang`, across shadow roots: Japanese unless it names another language. */
function languageOf(element) {
	for (let at = element; at;) {
		const lang = at.closest("[lang]")?.getAttribute("lang");
		if (lang) return /^ja\b/i.test(lang) ? "ja" : "en";
		const root = at.getRootNode();
		at = "host" in root ? root.host : null;
	}
	return "ja";
}
// src/components/text.ts
var OWN = {
	allow: {
		ja: "カメラ・ジャイロを許可",
		en: "Allow camera and motion"
	},
	recenter: {
		ja: "正面をリセット",
		en: "Recentre"
	},
	reset: {
		ja: "既定に戻す",
		en: "Restore defaults"
	},
	angle: {
		ja: "現在の画面角度",
		en: "Screen angle now"
	},
	idle: {
		ja: "待機中",
		en: "Idle"
	},
	unbound: {
		ja: "未接続",
		en: "Not connected"
	},
	failed: {
		ja: "許可を求められませんでした",
		en: "Could not ask for permission"
	},
	camera: {
		ja: "カメラ",
		en: "Camera"
	},
	motion: {
		ja: "ジャイロ",
		en: "Motion"
	},
	granted: {
		ja: "許可されました",
		en: "allowed"
	},
	denied: {
		ja: "拒否されています",
		en: "denied"
	},
	unsupported: {
		ja: "この端末では使えません",
		en: "not available here"
	},
	"not-needed": {
		ja: "いまの設定では許可は不要です",
		en: "These settings need no permission"
	},
	input: {
		ja: "入力",
		en: "Input"
	},
	detected: {
		ja: "自動検出",
		en: "Detected"
	},
	broken: {
		ja: "使えません。もう一度お試しください",
		en: "not working, please try again"
	},
	presets: {
		ja: "端末",
		en: "Device"
	},
	"section.camera": {
		ja: "カメラの位置と向き",
		en: "Camera position and direction"
	},
	"section.screen": {
		ja: "画面の角度とサイズ",
		en: "Screen angle and size"
	},
	"section.tracking": {
		ja: "トラッキングとブレ補正",
		en: "Tracking and smoothing"
	},
	advanced: {
		ja: "詳細設定",
		en: "Advanced"
	},
	"preset.desktop-monitor": {
		ja: "デスクトップ",
		en: "Desktop"
	},
	"preset.laptop": {
		ja: "ノートPC",
		en: "Laptop"
	},
	"preset.phone-handheld": {
		ja: "スマホ手持ち",
		en: "Phone in hand"
	},
	"preset.tablet-stand": {
		ja: "タブレット台",
		en: "Tablet on a stand"
	},
	"preset.flat-table": {
		ja: "机に水平",
		en: "Flat on a table"
	}
};
var EDGES = {
	"top-left": {
		ja: "左上カメラ",
		en: "camera at the top left"
	},
	top: {
		ja: "上辺カメラ",
		en: "camera at the top edge"
	},
	"top-right": {
		ja: "右上カメラ",
		en: "camera at the top right"
	},
	left: {
		ja: "左辺カメラ",
		en: "camera at the left edge"
	},
	center: {
		ja: "中央カメラ",
		en: "camera in the middle"
	},
	right: {
		ja: "右辺カメラ",
		en: "camera at the right edge"
	},
	"bottom-left": {
		ja: "左下カメラ",
		en: "camera at the bottom left"
	},
	bottom: {
		ja: "下辺カメラ",
		en: "camera at the bottom edge"
	},
	"bottom-right": {
		ja: "右下カメラ",
		en: "camera at the bottom right"
	}
};
var TEXTS = new Map(Object.entries(OWN));
for (const { path, labelJa, labelEn, descriptionJa, descriptionEn, options = [], special } of CONFIG_SCHEMA) {
	TEXTS.set(path, {
		ja: labelJa,
		en: labelEn
	});
	TEXTS.set(`${path}?`, {
		ja: descriptionJa,
		en: descriptionEn
	});
	if (special) TEXTS.set(`${path}=${special.value}`, {
		ja: special.labelJa,
		en: special.labelEn
	});
	for (const option of options) TEXTS.set(`${path}=${option.value}`, {
		ja: option.labelJa,
		en: option.labelEn
	});
}
function text(key, language) {
	const found = TEXTS.get(key);
	if (!found) throw new Error(`No text for ${key}.`);
	return found[language];
}
var sourceText = (source, language) => text(source === "idle" ? "idle" : `tracking.mode=${source}`, language);
/** The device and where its camera is when it is held upright. */
function deviceText({ name, camera, noteJa, noteEn }, language) {
	const note = language === "ja" ? noteJa : noteEn;
	return `${text("detected", language)}: ${name} — ${EDGES[camera.place][language]}${note ? ` (${note})` : ""}`;
}
/** Only what was asked for. */
var permissionText = (results, language) => ["camera", "motion"].filter((sensor) => results[sensor] !== "not-needed").map((sensor) => `${text(sensor, language)}: ${text(results[sensor], language)}`).join(" / ") || text("not-needed", language);
var isRefusal = (error) => error instanceof Error && error.name === "NotAllowedError";
var failureText = ({ error, kind }, language) => `${kind ? sourceText(kind, language) : text("input", language)}: ${text(isRefusal(error) ? "denied" : "broken", language)}`;
// src/components/window-box.ts
var PX_PER_MM_HANDHELD = 6.2, PX_PER_MM_DESK = 4.1;
var PROPERTIES = [
	"preset",
	"mode",
	"cameraPlace",
	"cameraBase",
	"cameraMount",
	"tiltMode",
	"screenTilt",
	"screenDiagonal",
	"screenWidthMm",
	"screenHeightMm",
	"smoothing",
	"room",
	"persistKey",
	"disabled",
	"showPermissionButton"
];
var attachShadowTree$1 = shadowTree(`
<div class="viewport" part="viewport">
  <div class="stage" part="stage" data-room="box">
    <div class="room" part="room" aria-hidden="true">
      <div class="wall back"></div>
      <div class="wall ceiling"></div>
      <div class="wall floor"></div>
      <div class="wall left"></div>
      <div class="wall right"></div>
    </div>
    <slot></slot>
  </div>
  <div class="permission-bar" part="permission-bar" hidden>
    <button type="button" part="permission-button"></button>
    <p role="status"></p>
  </div>
</div>`, `
:host {
  --_wb-bg: var(--wb-bg, Canvas);
  --_wb-text: var(--wb-text, CanvasText);
  --_wb-accent: var(--wb-accent, #3b82f6);
  --_wb-radius: var(--wb-radius, 0.75rem);
  --_wb-room-bg: var(--wb-room-bg, transparent);
  --_wb-room-wall: var(--wb-room-wall, #d9d3c7);
  --_wb-room-floor: var(--wb-room-floor, #a98a68);
  --_wb-room-ceiling: var(--wb-room-ceiling, #efebe3);
  --_wb-room-back: var(--wb-room-back, #c8c1b3);
  --_wb-room-line: var(--wb-room-line, #4fd1ff);
  --_wb-room-grid-bg: var(--wb-room-grid-bg, #0b1220);
  /* In heights of the window. */
  --_wb-room-depth: var(--wb-room-depth, 0.95);
  display: block;
  position: relative;
  container-type: inline-size;
  /* Safari may make a size container in a grid as wide as the whole grid. */
  max-inline-size: 100%;
  min-block-size: var(--wb-min-height, 15rem);
}
:host([hidden]), [hidden] { display: none !important; }
.viewport { position: absolute; inset: 0; overflow: clip; container-type: size; background: var(--_wb-room-bg); }
.stage { position: absolute; inset: 0; }
.room {
  --depth: calc(var(--_wb-room-depth) * 100cqh);
  position: absolute; inset: 0; pointer-events: none;
  perspective: calc(var(--wb-perspective, 2.5) * 100cqh);
  perspective-origin: var(--wb-origin-x, 50%) var(--wb-origin-y, 50%);
  /* Without it Firefox leaves out walls that are seen edge-on in what overflow: clip cuts. */
  transform-style: preserve-3d;
}
.stage[data-room="none"] .room { display: none; }
.wall { position: absolute; inset: 0; background: var(--shade), var(--paint); }
.back { --paint: var(--_wb-room-back); --shade: radial-gradient(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.38)); transform: translateZ(calc(-1 * var(--depth))); }
.floor, .ceiling { block-size: var(--depth); }
.left, .right { inline-size: var(--depth); }
.floor { --paint: var(--_wb-room-floor); --shade: linear-gradient(to top, transparent, rgb(0 0 0 / 0.5)); inset-block-start: auto; transform-origin: bottom; transform: rotateX(90deg); }
.ceiling { --paint: var(--_wb-room-ceiling); --shade: linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.36)); inset-block-end: auto; transform-origin: top; transform: rotateX(-90deg); }
.left { --paint: var(--_wb-room-wall); --shade: linear-gradient(to right, rgb(0 0 0 / 0.06), rgb(0 0 0 / 0.42)); left: 0; right: auto; transform-origin: left; transform: rotateY(90deg); }
.right { --paint: var(--_wb-room-wall); --shade: linear-gradient(to left, rgb(0 0 0 / 0.02), rgb(0 0 0 / 0.36)); left: auto; right: 0; transform-origin: right; transform: rotateY(-90deg); }
.stage[data-room="grid"] .wall {
  --line: max(1px, 0.3cqh);
  background:
    linear-gradient(to right, var(--_wb-room-line) var(--line), transparent 0) 0 0 / calc((100% - var(--line)) / var(--columns, 8)) 100%,
    linear-gradient(to bottom, var(--_wb-room-line) var(--line), transparent 0) 0 0 / 100% calc((100% - var(--line)) / var(--rows, 5)),
    var(--_wb-room-grid-bg);
}
.stage[data-room="grid"] :is(.left, .right) { --columns: 5; }
/* A layer has the size of the window, which computeLayerTransformCss() asks for. */
::slotted([data-depth]), ::slotted(canvas) { position: absolute; inset: 0; box-sizing: border-box; }
::slotted([data-depth]) { transform-origin: center; will-change: transform; }
::slotted(canvas) { display: block; inline-size: 100%; block-size: 100%; }
.permission-bar {
  position: absolute; inset-inline: 0; inset-block-end: 0; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: stretch; gap: 0.5rem;
  padding: 1rem max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
}
.permission-bar > * {
  margin: 0; box-sizing: border-box; padding: 0.5rem 1.25rem; border-radius: var(--_wb-radius);
  background: var(--_wb-bg); color: var(--_wb-text); font: inherit; font-size: max(1rem, 1em);
}
/* Without display: none, or a screen reader would not hear of the first message. */
.permission-bar > p:empty { position: absolute; padding: 0; }
button { min-block-size: 48px; border: 2px solid var(--_wb-accent); cursor: pointer; }
button:focus-visible { outline: 3px solid var(--_wb-accent); outline-offset: 3px; }
@media (pointer: coarse) { button { min-block-size: 52px; } }
@container (min-width: 32rem) { .permission-bar { flex-direction: row; align-items: center; justify-content: center; } }
`);
/** Lets what a host or an input has measured or told win over what the element finds out by itself. */
var ElementEngine = class extends WindowBoxEngine {
	known = false;
	placed = false;
	told = false;
	/** Told when the device has changed. */
	onDevice = () => {};
	setDetectedDevice(profile) {
		this.told = true;
		super.setDetectedDevice(profile);
		this.onDevice();
	}
	guessDevice(profile) {
		if (this.told) return;
		super.setDetectedDevice(profile);
		this.onDevice();
	}
	setMeasuredScreenSize(widthMm, heightMm) {
		this.known = true;
		super.setMeasuredScreenSize(widthMm, heightMm);
	}
	setViewportBounds(bounds) {
		this.placed = true;
		super.setViewportBounds(bounds);
	}
	estimateBounds({ boxWidthMm, boxHeightMm, boxOffsetXMm, boxOffsetYMm }) {
		if (!this.known) super.setMeasuredScreenSize(boxWidthMm, boxHeightMm);
		if (!this.placed) this.setBoxOffset(boxOffsetXMm, boxOffsetYMm);
	}
};
/** As a form does with its inputs, `reset()` goes back to what the markup says. */
var ElementConfigStore = class extends ConfigStore {
	authored;
	constructor(authored) {
		super();
		this.authored = authored;
	}
	reset() {
		return this.fromJSON(this.authored());
	}
};
var storage = new BrowserLocalStorageAdapter();
var active = /* @__PURE__ */ new Set();
var defaultSources = null;
/**
* `<window-box>`: a window with depth behind it.
*
* Children with `data-depth="<mm>"` are layers that far behind the glass, or before it when negative. Attributes hold
* what the page asks for and properties what is set now, as with the `value` of an `<input>`.
*
* Events: `wb-frame`, `wb-source-change` and, when an input does not start, the cancelable `wb-source-error`.
*/
var WindowBoxElement = class extends HTMLElementBase {
	static observedAttributes = [
		...CONFIG_ATTRIBUTE_NAMES,
		"room",
		"persist-key",
		"disabled",
		"show-permission-button",
		"lang"
	];
	/** What makes the inputs of every `<window-box>`, also of those that are on the page already. */
	static registerDefaultSources(factory) {
		defaultSources = factory;
		for (const element of active) {
			element.removeSources();
			element.addSources();
		}
	}
	configStore;
	engine;
	elementEngine;
	states;
	viewport;
	stage;
	slotElement;
	permissionBar;
	permissionButton;
	permissionStatus;
	/** Made when the element is first shown. */
	device = null;
	suite = null;
	resizeObserver = null;
	reducedMotion = null;
	animationFrame = 0;
	pause;
	width = 0;
	height = 0;
	/** The key that settings are kept under, once those that were kept there are restored. */
	keptUnder = null;
	refused = false;
	permissionShown = false;
	/** What the status tells: the last failure, or else the last answers. */
	failure = null;
	answers = null;
	shown = {
		activeSource: "idle",
		seen: false
	};
	shownVars = /* @__PURE__ */ new Map();
	layers = [];
	transforms = /* @__PURE__ */ new Map();
	constructor() {
		super();
		this.configStore = new ElementConfigStore(() => configFromAttributes(this.read));
		this.configStore.subscribe((config) => {
			if (this.keptUnder) storage.setItem(this.keptUnder, JSON.stringify(config));
		});
		this.engine = this.elementEngine = new ElementEngine({
			store: this.configStore,
			onSourceError: (error, kind) => this.sourceFailed(error, kind)
		});
		this.elementEngine.onDevice = () => {
			if (active.has(this)) this.estimateBounds();
		};
		this.states = new CustomStates(this);
		this.states.toggle("idle", true);
		const root = attachShadowTree$1(this), find = (selector) => root.querySelector(selector);
		this.viewport = find(".viewport");
		this.stage = find(".stage");
		this.slotElement = find("slot");
		this.permissionBar = find(".permission-bar");
		this.permissionButton = find("button");
		this.permissionStatus = find("[role=\"status\"]");
		this.slotElement.addEventListener("slotchange", () => this.collectLayers());
		this.permissionButton.addEventListener("click", () => {
			this.requestPermissions().catch((error) => this.sourceFailed(error));
		});
	}
	read = (name) => this.getAttribute(name);
	write(name, value) {
		if (value === null) this.removeAttribute(name);
		else if (this.getAttribute(name) === String(value) && isConfigAttribute(name)) this.applyAttribute(name);
		else this.setAttribute(name, String(value));
	}
	applyAttribute(name) {
		this.configStore.update(patchFromAttribute(name, this.read));
	}
	/** The preset that the markup names. Settings may have changed since. */
	get preset() {
		const name = this.getAttribute("preset");
		return isPresetName(name) ? name : null;
	}
	set preset(value) {
		this.write("preset", value);
	}
	get mode() {
		return this.configStore.get().tracking.mode;
	}
	set mode(value) {
		this.write("mode", value);
	}
	get cameraPlace() {
		return this.configStore.get().camera.place;
	}
	set cameraPlace(value) {
		this.write("camera-place", value);
	}
	get cameraBase() {
		return this.configStore.get().camera.base;
	}
	set cameraBase(value) {
		this.write("camera-base", value);
	}
	get cameraMount() {
		return this.configStore.get().camera.mountFrame;
	}
	set cameraMount(value) {
		this.write("camera-mount", value);
	}
	get tiltMode() {
		return this.configStore.get().screen.tiltMode;
	}
	set tiltMode(value) {
		this.write("tilt-mode", value);
	}
	get screenTilt() {
		return this.configStore.get().screen.tiltDeg;
	}
	set screenTilt(value) {
		this.write("screen-tilt", value);
	}
	get screenDiagonal() {
		return this.configStore.get().screen.diagonalInches;
	}
	set screenDiagonal(value) {
		this.write("screen-diagonal", value);
	}
	get screenWidthMm() {
		return this.configStore.get().screen.widthMm;
	}
	set screenWidthMm(value) {
		this.write("screen-width-mm", value);
	}
	get screenHeightMm() {
		return this.configStore.get().screen.heightMm;
	}
	set screenHeightMm(value) {
		this.write("screen-height-mm", value);
	}
	get smoothing() {
		return this.configStore.get().tracking.smoothing;
	}
	set smoothing(value) {
		this.write("smoothing", value);
	}
	get room() {
		const room = this.getAttribute("room");
		return room === "grid" || room === "none" ? room : "box";
	}
	set room(value) {
		this.write("room", value);
	}
	get persistKey() {
		return this.getAttribute("persist-key") || null;
	}
	set persistKey(value) {
		this.write("persist-key", value);
	}
	get disabled() {
		return this.hasAttribute("disabled");
	}
	set disabled(value) {
		this.toggleAttribute("disabled", Boolean(value));
	}
	get showPermissionButton() {
		return this.hasAttribute("show-permission-button");
	}
	set showPermissionButton(value) {
		this.toggleAttribute("show-permission-button", Boolean(value));
	}
	attributeChangedCallback(name, before, value) {
		if (before === value) return;
		if (isConfigAttribute(name)) return this.applyAttribute(name);
		switch (name) {
			case "room":
				this.stage.dataset.room = this.room;
				break;
			case "persist-key":
				if (this.isConnected) this.restore();
				break;
			case "disabled":
				if (this.isConnected) this.toggle();
				break;
			case "show-permission-button":
			case "lang": this.showPermission();
		}
	}
	/** What the visitor chose last time wins over the attributes, so it waits until all of them are there. */
	restore() {
		const key = this.persistKey;
		if (key === this.keptUnder) return;
		this.keptUnder = null;
		if (key) this.configStore.fromJSON(new ConfigStore({
			initial: this.configStore.get(),
			storage,
			storageKey: key
		}).get());
		this.keptUnder = key;
	}
	connectedCallback() {
		if (!this.isConnected) return;
		upgradeProperties(this, PROPERTIES);
		this.restore();
		this.toggle();
	}
	/** `moveBefore()` keeps everything running; without this method it would be a removal and an insertion. */
	connectedMoveCallback() {}
	disconnectedCallback() {
		if (!this.isConnected) this.toggle();
	}
	toggle() {
		const wanted = this.isConnected && !this.disabled;
		if (wanted === active.has(this)) return;
		if (wanted) this.activate();
		else this.deactivate();
	}
	activate() {
		active.add(this);
		this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
		this.resizeObserver = new ResizeObserver(([entry]) => {
			if (entry) this.measure(entry.contentRect.width, entry.contentRect.height);
		});
		this.resizeObserver.observe(this.viewport);
		this.findDevice();
		this.measure(this.viewport.clientWidth, this.viewport.clientHeight);
		this.collectLayers();
		this.startSources();
		this.addSources();
		this.scheduleFrame();
	}
	deactivate() {
		active.delete(this);
		cancelAnimationFrame(this.animationFrame);
		clearTimeout(this.pause);
		this.resizeObserver?.disconnect();
		this.resizeObserver = this.reducedMotion = null;
		this.engine.stop();
		this.removeSources();
		this.showSource({
			activeSource: "idle",
			seen: false
		});
	}
	measure(widthPx, heightPx) {
		this.width = widthPx;
		this.height = heightPx;
		this.estimateBounds();
	}
	/**
	* The element may be a part of the page, but its pixels are as large as those of the whole screen. No browser tells
	* where the page is on the screen, so its middle counts as that of the screen.
	*/
	estimateBounds() {
		const { detectedDevice } = this.engine;
		const density = detectedDevice ? pxPerMmOf(detectedDevice, screen.width, screen.height) : matchMedia("(pointer: coarse)").matches ? PX_PER_MM_HANDHELD : PX_PER_MM_DESK;
		const { left, top, width, height } = this.viewport.getBoundingClientRect();
		this.elementEngine.estimateBounds({
			boxWidthMm: this.width / density,
			boxHeightMm: this.height / density,
			boxOffsetXMm: (left + width / 2 - innerWidth / 2) / density,
			boxOffsetYMm: (innerHeight / 2 - top - height / 2) / density
		});
	}
	findDevice() {
		if (this.device) return this.device;
		const device = this.device = new DeviceInput();
		device.subscribe((profile) => this.elementEngine.guessDevice(profile));
		this.elementEngine.guessDevice(device.profile);
		device.detect();
		return device;
	}
	startSources() {
		this.engine.start().catch((error) => this.sourceFailed(error));
	}
	addSources() {
		this.refused = false;
		this.failure = this.answers = null;
		this.suite = defaultSources?.({
			element: this,
			engine: this.engine,
			device: this.findDevice(),
			onSourceError: (error, kind) => this.sourceFailed(error, kind)
		}) ?? null;
		this.attach(this.suite?.sources ?? []);
		this.showPermission();
	}
	/** Starts those that do not run yet. */
	attach(sources) {
		for (const source of sources) this.engine.attachSource(source).catch((error) => this.sourceFailed(error, source.kind));
	}
	removeSources() {
		const { suite } = this;
		this.suite = null;
		for (const { kind } of suite?.sources ?? []) this.engine.detachSource(kind);
		suite?.dispose?.();
		this.showPermission();
	}
	sourceFailed(error, kind) {
		if (!active.has(this)) return;
		if (isRefusal(error)) this.refused = true;
		this.failure = {
			error,
			kind
		};
		this.showPermission();
		const event = new CustomEvent("wb-source-error", {
			detail: {
				error,
				kind
			},
			bubbles: true,
			cancelable: true
		});
		if (this.dispatchEvent(event)) console.warn(`<window-box>: ${kind ?? "an input"} did not start.`, error);
	}
	/** The way the device is held now becomes the middle. */
	recenter() {
		this.engine.recenter();
	}
	/** Asks for the camera and the motion sensors, as far as the settings need them. Call it from a click: iOS only asks then. */
	async requestPermissions() {
		this.failure = null;
		const results = await (this.suite?.requestPermissions?.() ?? {
			motion: "unsupported",
			camera: "unsupported"
		});
		this.answers = results;
		if (results.camera !== "not-needed") this.refused = results.camera === "denied";
		this.showPermission();
		if (!active.has(this)) return results;
		if (results.camera === "denied") this.attach(this.suite?.sources.filter(({ kind }) => kind !== "camera") ?? []);
		else this.startSources();
		return results;
	}
	permissionNeeded() {
		return this.refused && engineNeedsSource(this.configStore.get(), "camera") || (this.suite?.needsPermission?.() ?? false);
	}
	showPermission() {
		const needed = this.permissionShown = this.permissionNeeded();
		this.states.toggle("permission-needed", needed);
		const language = languageOf(this);
		this.permissionButton.textContent = text("allow", language);
		const status = this.failure ? failureText(this.failure, language) : this.answers ? permissionText(this.answers, language) : "";
		if (this.permissionStatus.textContent !== status) this.permissionStatus.textContent = status;
		this.permissionBar.hidden = !(needed && this.showPermissionButton);
	}
	scheduleFrame(pauseMs = 0) {
		if (pauseMs > 0) this.pause = setTimeout(() => this.scheduleFrame(), pauseMs);
		else this.animationFrame = requestAnimationFrame(this.drawFrame);
	}
	drawFrame = () => {
		const beganMs = performance.now();
		let pauseMs;
		try {
			if (this.engine.detectedDevice) this.estimateBounds();
			const state = this.engine.frame({
				nowMs: beganMs,
				viewportWidthPx: this.width,
				viewportHeightPx: this.height,
				reducedMotion: this.reducedMotion?.matches
			});
			this.showVars(state.cssVars);
			this.showLayers(state);
			this.showSource(state);
			if (this.permissionNeeded() !== this.permissionShown) this.showPermission();
			this.dispatchEvent(new CustomEvent("wb-frame", { detail: state }));
			pauseMs = this.suite?.onFrameDrawn?.(beganMs);
		} finally {
			if (active.has(this)) this.scheduleFrame(pauseMs);
		}
	};
	showVars(vars) {
		for (const [name, value] of Object.entries(vars)) {
			if (this.shownVars.get(name) === value) continue;
			this.shownVars.set(name, value);
			this.stage.style.setProperty(name, value);
		}
	}
	collectLayers() {
		this.layers = this.slotElement.assignedElements().filter((child) => "dataset" in child);
		for (const layer of this.transforms.keys()) if (!this.layers.includes(layer)) this.releaseLayer(layer);
	}
	releaseLayer(layer) {
		if (this.transforms.delete(layer)) layer.style.removeProperty("transform");
	}
	showLayers({ eye, screenWidthMm, screenHeightMm }) {
		for (const layer of this.layers) {
			const depthMm = Number.parseFloat(layer.dataset.depth ?? "");
			if (Number.isNaN(depthMm)) {
				this.releaseLayer(layer);
				continue;
			}
			const transform = computeLayerTransformCss(eye, depthMm, screenWidthMm, screenHeightMm);
			if (this.transforms.get(layer) === transform) continue;
			this.transforms.set(layer, transform);
			layer.style.transform = transform;
		}
	}
	showSource({ activeSource, seen }) {
		if (activeSource === this.shown.activeSource && seen === this.shown.seen) return;
		this.shown = {
			activeSource,
			seen
		};
		if (activeSource === "camera" || activeSource === "camera+gyro") {
			this.refused = false;
			this.failure = null;
		}
		this.states.toggle("tracking", seen);
		this.states.toggle("idle", !seen);
		this.states.toggle("gyro", activeSource === "gyro" || activeSource === "camera+gyro");
		this.dispatchEvent(new CustomEvent("wb-source-change", {
			detail: {
				activeSource,
				seen
			},
			bubbles: true
		}));
	}
};
// src/components/settings-markup.ts
var t = (key) => `data-text="${key}"`;
var field = (path) => CONFIG_SCHEMA.find(({ path: known }) => known === path);
var id = (path) => path.replace(".", "-");
var QUICK_ANGLES = [
	0,
	15,
	30,
	45,
	60,
	75,
	90
];
var only = (when) => when ? ` data-when="${when}"` : "";
var hint = (path, described) => described ? `<p class="hint" id="${id(path)}-hint" ${t(`${path}?`)}></p>` : "";
var describedBy = (...ids) => ids.some(Boolean) ? ` aria-describedby="${ids.filter(Boolean).join(" ")}"` : "";
var range = ({ min, max, step }) => `min="${min}" max="${max}" step="${step}"`;
var button = (key, attributes) => `<button type="button" ${attributes} ${t(key)}></button>`;
function choice(path, value) {
	const own = `${id(path)}-${value}`;
	return `<label class="choice" for="${own}"><input type="radio" id="${own}" name="${path}" value="${value}"><span ${t(`${path}=${value}`)}></span></label>`;
}
function radios(path, { described, when } = {}) {
	return `
<fieldset class="field"${only(when)}${describedBy(described && `${id(path)}-hint`)}>
  <legend ${t(path)}></legend>
  <div class="choices">${field(path).options.map(({ value }) => choice(path, value)).join("")}</div>
  ${hint(path, described)}
</fieldset>`;
}
/** The nine places around a screen, and before them the one that the device tells. */
function monitorMap() {
	const [auto, ...places] = field("camera.place").options.map(({ value }) => choice("camera.place", value));
	return `
<fieldset class="field" part="monitor-map">
  <legend ${t("camera.place")}></legend>
  <div class="choices">${auto}</div>
  <p class="device" part="detected-device" hidden></p>
  <div class="monitor">${places.join("")}</div>
</fieldset>`;
}
function select(path) {
	const options = field(path).options.map(({ value }) => `<option value="${value}" ${t(`${path}=${value}`)}></option>`);
	return `<div class="field"><label for="${id(path)}" ${t(path)}></label><select id="${id(path)}" name="${path}">${options.join("")}</select></div>`;
}
function number$1(path, { described, when } = {}) {
	const own = id(path), schema = field(path);
	return `
<div class="field"${only(when)}>
  <label for="${own}" ${t(path)}></label>
  <span class="entry"><input type="number" inputmode="decimal" id="${own}" name="${path}" ${range(schema)}${describedBy(`${own}-unit`, described && `${own}-hint`)}><span id="${own}-unit">${schema.unit}</span></span>
  ${hint(path, described)}
</div>`;
}
/** A number, or the special value while the box is ticked. */
function automatic(path) {
	const own = id(path), schema = field(path);
	return `
<div class="field">
  <label for="${own}" ${t(path)}></label>
  <div class="choices">
    <label class="choice" for="${own}-special"><input type="checkbox" id="${own}-special" data-special="${path}"><span ${t(`${path}=${schema.special.value}`)}></span></label>
    <span class="entry"><input type="number" inputmode="decimal" id="${own}" name="${path}" ${range(schema)}${describedBy(`${own}-unit`, `${own}-hint`)}><span id="${own}-unit">${schema.unit}</span></span>
  </div>
  ${hint(path, true)}
</div>`;
}
function slider(path) {
	const own = id(path), schema = field(path);
	return `
<div class="field">
  <div class="row"><label for="${own}" ${t(path)}></label><output for="${own}" aria-live="off" data-unit="${schema.unit}"></output></div>
  <input type="range" id="${own}" name="${path}" ${range(schema)}>
</div>`;
}
function checkbox(path) {
	return `<div class="field"><label class="choice" for="${id(path)}"><input type="checkbox" id="${id(path)}" name="${path}"${describedBy(`${id(path)}-hint`)}><span ${t(path)}></span></label>${hint(path, true)}</div>`;
}
var advanced = (content) => `<details><summary ${t("advanced")}></summary>${content}</details>`;
var section = (key, content) => `<fieldset class="section"><legend ${t(key)}></legend>${content}</fieldset>`;
// src/components/window-box-settings.ts
var attachShadowTree = shadowTree(`
<div class="bar">
  <div part="status" role="status">
    <strong class="source"></strong>
    <span class="angle" aria-live="off" hidden><span ${t("angle")}></span>: <span class="degrees"></span></span>
    <span class="outcome"></span>
  </div>
  ${button("allow", "class=\"primary\" data-action=\"allow\"")}
  ${button("recenter", "data-action=\"recenter\"")}
</div>
<form part="form" novalidate>
  <fieldset class="section wide" part="presets">
    <legend ${t("presets")}></legend>
    <div class="choices">${Object.keys(PRESETS).map((name) => button(`preset.${name}`, `data-preset="${name}" aria-pressed="false"`)).join("")}</div>
  </fieldset>
  ${section("section.camera", `
    ${monitorMap()}
    ${radios("camera.base", { described: true })}
    ${radios("camera.mountFrame")}
    ${advanced(`
      ${number$1("camera.besideMm", { described: true })}
      ${automatic("camera.offsetXMm")}
      ${automatic("camera.offsetYMm")}
      ${number$1("camera.fovDeg", { described: true })}
      ${checkbox("camera.mirror")}`)}`)}
  ${section("section.screen", `
    ${radios("screen.tiltMode")}
    ${slider("screen.tiltDeg")}
    <div class="choices angles">${QUICK_ANGLES.map((angle) => `<button type="button" data-angle="${angle}" aria-pressed="false">${angle}°</button>`).join("")}</div>
    ${radios("screen.sizeMode")}
    ${number$1("screen.diagonalInches", { when: "screen.sizeMode=diagonal" })}
    ${number$1("screen.widthMm", { when: "screen.sizeMode=manual" })}
    ${number$1("screen.heightMm", { when: "screen.sizeMode=manual" })}
    ${advanced(number$1("screen.maxRoomLeanDeg", { described: true }))}`)}
  ${section("section.tracking", `
    ${select("tracking.mode")}
    ${radios("tracking.smoothing")}
    ${number$1("tracking.easeSec", {
	described: true,
	when: "tracking.smoothing=custom"
})}
    ${number$1("tracking.briskMmPerSec", {
	described: true,
	when: "tracking.smoothing=custom"
})}
    ${number$1("tracking.goingMmPerSec", {
	described: true,
	when: "tracking.smoothing=custom"
})}
    ${slider("tracking.gyroSensitivity")}
    ${advanced(`
      ${automatic("tracking.predictionMs")}
      ${number$1("tracking.ipdMm", { described: true })}
      ${number$1("tracking.gyroRecenterSec", { described: true })}
      ${radios("tracking.idle", { described: true })}`)}
    ${button("reset", "data-action=\"reset\"")}`)}
</form>`, `
:host {
  --_wb-bg: var(--wb-bg, Canvas);
  --_wb-text: var(--wb-text, CanvasText);
  --_wb-accent: var(--wb-accent, #3b82f6);
  --_wb-border: var(--wb-border, color-mix(in srgb, var(--_wb-text) 50%, transparent));
  --_wb-quiet: color-mix(in srgb, var(--_wb-text) 72%, var(--_wb-bg));
  --_wb-chosen: color-mix(in srgb, var(--_wb-accent) 18%, var(--_wb-bg));
  --_wb-radius: var(--wb-radius, 0.75rem);
  display: block;
  container-type: inline-size;
  /* Safari may make a size container in a grid as wide as the whole grid. */
  max-inline-size: 100%;
  background: var(--_wb-bg);
  color: var(--_wb-text);
  accent-color: var(--_wb-accent);
}
:host([hidden]), [hidden] { display: none !important; }
*, ::before { box-sizing: border-box; }
.bar { display: grid; gap: 0.5rem; padding: 1rem; border-block-end: 1px solid var(--_wb-border); }
[part~="status"] { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 1rem; min-block-size: 1.5em; }
.angle, output { font-variant-numeric: tabular-nums; }
.outcome { flex-basis: 100%; }
.outcome:empty { display: none; }
form { display: grid; gap: 2rem; padding: 1rem; }
fieldset { min-inline-size: 0; margin: 0; padding: 0; border: 0; }
legend { padding: 0; }
.section > legend { margin-block-end: 0.75rem; font-size: 1.125em; font-weight: 700; }
.field { margin-block-end: 1.25rem; }
.field > legend, .field > label:not(.choice), .row { margin-block-end: 0.5rem; font-weight: 600; }
.field > label:not(.choice) { display: block; }
.row { display: flex; justify-content: space-between; gap: 1rem; }
.hint { margin-block: 0.5rem 0; color: var(--_wb-quiet); font-size: 0.875em; }
input, select, button { margin: 0; font: inherit; font-size: max(1rem, 1em); color: inherit; }
button, select, summary, .choice, input:not([type="radio"], [type="checkbox"]) { min-block-size: 48px; }
button, select, .choice, input[type="number"] { border: 1px solid var(--_wb-border); border-radius: var(--_wb-radius); background: var(--_wb-bg); }
button, .choice { padding: 0.5rem 0.875rem; cursor: pointer; touch-action: manipulation; }
button.primary { border: 2px solid var(--_wb-accent); font-weight: 600; }
button[aria-pressed="true"], .choice:has(:checked) { border-color: var(--_wb-accent); background: var(--_wb-chosen); box-shadow: inset 0 0 0 1px var(--_wb-accent); }
/* Safari gives its own menu no height. */
select {
  appearance: none; inline-size: 100%; padding-inline: 0.75rem 2.5rem;
  background-image: linear-gradient(45deg, transparent 50%, currentColor 0), linear-gradient(-45deg, transparent 50%, currentColor 0);
  background-position: right 1.25rem center, right 0.875rem center; background-size: 0.375rem 0.375rem; background-repeat: no-repeat;
}
input[type="range"] { display: block; inline-size: 100%; }
input[type="radio"], input[type="checkbox"] { flex: none; inline-size: 1.25rem; block-size: 1.25rem; }
.entry { display: flex; align-items: center; gap: 0.5rem; }
.entry > input { inline-size: 8rem; padding-inline: 0.75rem; }
.entry:has(:disabled) { opacity: 0.5; }
details { margin-block-end: 1.25rem; }
:is(button, input, select, summary):focus-visible { outline: 3px solid var(--_wb-accent); outline-offset: 2px; }
.choice:has(:focus-visible) { outline: 3px solid var(--_wb-accent); outline-offset: 2px; }
.choice > :focus-visible { outline: none; }
fieldset:disabled { opacity: 0.5; }
fieldset fieldset:disabled { opacity: 1; }
.choices { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.choice { display: inline-flex; align-items: center; gap: 0.5rem; }
.device { margin-block: 0.75rem 0; }
.angles { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.25rem; margin-block-end: 1.25rem; }
.angles > button { padding-inline: 0; }
/* The frame of a screen that runs through the middle of the outer cells: each spot sits where the lens would. */
.monitor { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem 0.5rem; max-inline-size: 26rem; margin-block-start: 1rem; }
.monitor::before { content: ""; position: absolute; inset: 24px calc(100% / 6); border: 3px solid var(--_wb-text); border-radius: 0.5rem; background: color-mix(in srgb, var(--_wb-text) 8%, transparent); }
.monitor > .choice { position: relative; justify-self: center; padding-inline: 0.625rem; white-space: nowrap; }
summary { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-weight: 600; }
summary::before { content: "▸"; }
details[open] > summary::before { content: "▾"; }
summary::-webkit-details-marker { display: none; }
@media (pointer: coarse) {
  button, select, summary, .choice, input:not([type="radio"], [type="checkbox"]) { min-block-size: 52px; }
  .monitor::before { inset-block: 26px; }
}
@container (min-width: 32rem) {
  .bar { grid-template-columns: 1fr auto auto; align-items: center; }
}
@container (min-width: 48rem) {
  form { grid-template-columns: 1fr 1fr; column-gap: 3rem; }
  .wide { grid-column: 1 / -1; }
}
@container (min-width: 76rem) { form { grid-template-columns: repeat(3, 1fr); } }
`);
/** The preset that every setting agrees with. */
function matchingPreset(config) {
	return Object.keys(PRESETS).find((name) => CONFIG_SCHEMA.every(({ path }) => configValue(config, path) === configValue(PRESETS[name], path))) ?? null;
}
/** Whoever sets an angle by hand wants to see it, also on a device that would measure another one. */
var anglePatch = (tiltDeg) => ({ screen: {
	tiltDeg,
	tiltMode: "fixed"
} });
function valueOf(control) {
	if (control.type === "checkbox") return control.checked;
	if (control.type !== "number" && control.type !== "range") return control.value;
	return control.value === "" ? NaN : Number(control.value);
}
var specialOf = (path) => CONFIG_SCHEMA.find((field) => field.path === path)?.special?.value;
/**
* `<window-box-settings>`: the settings of the `<window-box>` that `for` names in the same tree, or of a `target`,
* `engine` or `store` that a script sets.
*/
var WindowBoxSettingsElement = class extends HTMLElementBase {
	static observedAttributes = ["for", "lang"];
	root;
	controls;
	source;
	angle;
	degrees;
	outcome;
	device;
	ownTarget = null;
	ownEngine = null;
	ownStore = null;
	bound = {
		target: null,
		engine: null,
		store: null
	};
	release = [];
	awaited = null;
	/** `null` before the first frame. */
	lookaheadMs = null;
	shownSource = "idle";
	permissions = null;
	failure = null;
	shownDevice = null;
	constructor() {
		super();
		this.root = attachShadowTree(this);
		const find = (selector) => this.root.querySelector(selector);
		this.controls = [...this.root.querySelectorAll("[name]")];
		this.source = find(".source");
		this.angle = find(".angle");
		this.degrees = find(".degrees");
		this.outcome = find(".outcome");
		this.device = find(".device");
		const form = find("form");
		form.addEventListener("submit", (event) => event.preventDefault());
		form.addEventListener("input", (event) => {
			if (event.target.type === "range") this.edit(event.target);
		});
		form.addEventListener("change", (event) => this.edit(event.target));
		this.root.addEventListener("click", (event) => {
			const button = event.target.closest("button");
			if (button) this.press(button.dataset);
		});
	}
	get htmlFor() {
		return this.getAttribute("for") ?? "";
	}
	set htmlFor(value) {
		this.setAttribute("for", value);
	}
	get target() {
		return this.ownTarget ?? this.lookUp();
	}
	set target(value) {
		this.ownTarget = value;
		this.bind();
	}
	get engine() {
		return this.ownEngine ?? this.target?.engine ?? null;
	}
	set engine(value) {
		this.ownEngine = value;
		this.bind();
	}
	get store() {
		return this.ownStore ?? this.engine?.config ?? null;
	}
	set store(value) {
		this.ownStore = value;
		this.bind();
	}
	lookUp() {
		const root = this.getRootNode(), found = this.htmlFor && "getElementById" in root ? root.getElementById(this.htmlFor) : null;
		return found && "configStore" in found ? found : null;
	}
	connectedCallback() {
		if (!this.isConnected) return;
		upgradeProperties(this, [
			"htmlFor",
			"target",
			"engine",
			"store"
		]);
		this.localize();
		this.bind();
	}
	/** `moveBefore()` keeps the bindings, unless `for` now names another element. */
	connectedMoveCallback() {
		this.bind();
	}
	disconnectedCallback() {
		this.bind();
	}
	attributeChangedCallback(name, before, value) {
		if (before === value) return;
		if (name === "for") this.bind();
		else this.localize();
	}
	/** Listens to what it belongs to now, while it is on the page. */
	bind() {
		const { target, engine, store } = this.isConnected ? this : {
			target: null,
			engine: null,
			store: null
		};
		this.awaitTarget();
		if (this.isConnected && target === this.bound.target && engine === this.bound.engine && store === this.bound.store) return this.showBound();
		for (const release of this.release.splice(0)) release();
		this.bound = {
			target,
			engine,
			store
		};
		this.lookaheadMs = null;
		if (!this.isConnected) return;
		if (store) this.release.push(store.subscribe((config, previous) => this.showConfig(config, previous)));
		if (engine) this.release.push(engine.subscribe((state) => this.showFrame(state)));
		if (target) {
			const changed = ({ detail: { activeSource } }) => {
				this.showSource(activeSource);
				if (!this.failure || activeSource !== "camera" && activeSource !== "camera+gyro") return;
				this.failure = null;
				this.showOutcome();
			};
			target.addEventListener("wb-source-change", changed);
			const failed = (event) => {
				this.failure = event.detail;
				this.showOutcome();
			};
			target.addEventListener("wb-source-error", failed);
			this.release.push(() => {
				target.removeEventListener("wb-source-change", changed);
				target.removeEventListener("wb-source-error", failed);
			});
		}
		this.permissions = this.failure = null;
		this.angle.hidden = true;
		this.showBound();
		this.showOutcome();
		this.showSource("idle");
		if (store) this.showConfig(store.get());
	}
	/** The element that `for` names may come later, go, or be replaced by another of that name, as frameworks do. */
	awaitTarget() {
		this.awaited?.disconnect();
		this.awaited = null;
		if (!this.isConnected || this.ownTarget || !this.htmlFor) return;
		this.awaited = new MutationObserver(() => {
			if (this.lookUp() !== this.bound.target) this.bind();
		});
		this.awaited.observe(this.getRootNode(), {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["id"]
		});
	}
	edit(control) {
		const { store } = this.bound, special = control.dataset.special;
		if (store && special) store.update(configPatch(special, control.checked ? specialOf(special) : this.inEffect(special, store.get())));
		const path = control.name;
		if (!store || !path) return;
		const value = valueOf(control);
		store.update(path === "screen.tiltDeg" ? anglePatch(value) : configPatch(path, value));
		this.showControl(control, store.get());
	}
	/** The number that a special value stands for now, so that nothing jumps when somebody takes over from it. */
	inEffect(path, config) {
		const { engine } = this.bound;
		if (path === "tracking.predictionMs") return Math.round(this.lookaheadMs ?? engine?.renderLagMs ?? 43);
		const { widthMm, heightMm } = engine?.screenSize() ?? resolveScreenSize(config.screen);
		const angle = engine?.gyro.active ? engine.gyro.screenOrientationAngle : readScreenOrientationAngle() ?? 0;
		const turned = config.camera.base === "auto" && angle % 180 !== 0;
		const lens = lensPosition({
			camera: config.camera,
			screenWidthMm: turned ? heightMm : widthMm,
			screenHeightMm: turned ? widthMm : heightMm,
			screenTiltDeg: 0,
			detectedDevice: engine?.detectedDevice
		});
		return Math.round(path === "camera.offsetXMm" ? lens.x : lens.y);
	}
	press({ action, preset, angle }) {
		const { target, engine, store } = this.bound;
		if (preset !== void 0 && isPresetName(preset)) store?.applyPreset(preset);
		if (angle !== void 0) store?.update(anglePatch(Number(angle)));
		if (action === "reset") store?.reset();
		if (action === "recenter") (target ?? engine)?.recenter();
		if (action !== "allow" || !target) return;
		this.failure = null;
		target.requestPermissions().then((results) => {
			this.permissions = results;
			this.showOutcome();
		}, (error) => {
			this.permissions = "failed";
			this.showOutcome();
			console.warn("<window-box-settings>: asking for permission failed.", error);
		});
	}
	localize() {
		const language = languageOf(this);
		for (const element of this.root.querySelectorAll("[data-text]")) element.textContent = text(element.dataset.text, language);
		this.showSourceText();
		this.showOutcome();
		this.showDevice();
	}
	showBound() {
		const { target, engine, store } = this.bound;
		for (const fieldset of this.root.querySelectorAll(".section")) fieldset.disabled = !store;
		for (const button of this.root.querySelectorAll(".bar button")) button.hidden = !(button.dataset.action === "allow" ? target : engine);
	}
	showConfig(config, previous) {
		for (const control of this.controls) {
			const path = control.name;
			if (!previous || configValue(config, path) !== configValue(previous, path)) this.showControl(control, config);
		}
		for (const field of this.root.querySelectorAll("[data-when]")) {
			const [path, value] = field.dataset.when.split("=");
			field.hidden = configValue(config, path) !== value;
		}
		this.showDevice();
		const preset = matchingPreset(config), angle = config.screen.tiltMode === "fixed" ? String(config.screen.tiltDeg) : null;
		for (const button of this.root.querySelectorAll("[aria-pressed]")) button.setAttribute("aria-pressed", String(button.dataset.preset ? button.dataset.preset === preset : button.dataset.angle === angle));
	}
	showControl(control, config) {
		const path = control.name, value = configValue(config, path), special = specialOf(path);
		if (special !== void 0) {
			const automatic = value === special;
			this.root.querySelector(`[data-special="${path}"]`).checked = automatic;
			control.disabled = automatic;
			control.value = automatic ? "" : String(value);
			return;
		}
		if (control.type === "radio") control.checked = control.value === value;
		else if (control.type === "checkbox") control.checked = value === true;
		else if (control.value !== String(value)) control.value = String(value);
		if (control.type !== "range") return;
		const output = this.root.querySelector(`output[for="${control.id}"]`);
		output.textContent = output.dataset.unit === "×" ? `×${value}` : `${value}${output.dataset.unit}`;
		control.setAttribute("aria-valuetext", output.textContent);
	}
	showFrame({ activeSource, tiltDeg, lookaheadMs }) {
		this.lookaheadMs = lookaheadMs;
		this.showSource(activeSource);
		if (this.bound.engine?.detectedDevice !== this.shownDevice) this.showDevice();
		const degrees = `${Math.round(tiltDeg) || 0}°`;
		if (this.degrees.textContent !== degrees) this.degrees.textContent = degrees;
		this.angle.hidden = false;
	}
	/** What "automatic" stands for, also while another place is chosen, so that it can be compared. */
	showDevice() {
		const device = this.shownDevice = this.bound.engine?.detectedDevice ?? null;
		this.device.hidden = !device;
		this.device.textContent = device ? deviceText(device, languageOf(this)) : "";
	}
	showSource(source) {
		this.shownSource = source;
		this.showSourceText();
	}
	showSourceText() {
		const language = languageOf(this);
		const shown = this.bound.engine ? sourceText(this.shownSource, language) : this.bound.store ? "" : text("unbound", language);
		if (this.source.textContent !== shown) this.source.textContent = shown;
	}
	showOutcome() {
		const { permissions, failure } = this, language = languageOf(this);
		this.outcome.textContent = failure ? failureText(failure, language) : permissions === null ? "" : permissions === "failed" ? text("failed", language) : permissionText(permissions, language);
	}
};
// src/components/index.ts
/** Defines both elements, unless they are or nothing can be defined here, as on a server. */
function defineWindowBoxElements() {
	if (typeof customElements === "undefined") return;
	if (!customElements.get("window-box")) customElements.define("window-box", WindowBoxElement);
	if (!customElements.get("window-box-settings")) customElements.define("window-box-settings", WindowBoxSettingsElement);
}
defineWindowBoxElements();
// src/inputs/bridge.ts
var KINDS = [
	"camera",
	"gyro",
	"camera+gyro",
	"external",
	"pointer",
	"idle"
];
var POSTURES = [
	"handheld",
	"table",
	"stand",
	"unknown"
];
var OLDEST_MS = 500;
var isObject = (value) => typeof value === "object" && value !== null;
var string = (value) => typeof value === "string" ? value : void 0;
var number = (value) => typeof value === "number" && Number.isFinite(value) ? value : void 0;
/** When it was so. A stamp that cannot be of this page's clock counts as now: one in the future would shut out all others. */
function stampOf(ageMs, timestampMs) {
	const now = performance.now(), age = number(ageMs), stamp = number(timestampMs);
	if (age !== void 0) return now - Math.max(0, Math.min(OLDEST_MS, age));
	return stamp !== void 0 && stamp <= now && stamp >= now - OLDEST_MS ? stamp : now;
}
function point(value) {
	if (!isObject(value)) return null;
	const x = number(value.x), y = number(value.y), z = number(value.z);
	return x === void 0 || y === void 0 || z === void 0 ? null : {
		x,
		y,
		z
	};
}
function quaternion(value) {
	const axes = point(value), w = isObject(value) ? number(value.w) : void 0;
	return axes && w !== void 0 ? {
		...axes,
		w
	} : void 0;
}
/** Hands on eyes, their loss and the screen in the way that both inputs of this file need. */
var ExternalSink = class {
	sink;
	tiltDeg;
	constructor(sink) {
		this.sink = sink;
	}
	eyes(data, timestampMs, tiltDeg) {
		const eye = point(data);
		if (!eye) return false;
		this.sink.pushScreenEyes(defined({
			...eye,
			timestampMs,
			tiltDeg: number(tiltDeg) ?? this.tiltDeg,
			confidence: number(data.confidence),
			light: number(data.light),
			source: "external"
		}));
		return true;
	}
	screen(widthMm, heightMm, tiltDeg) {
		const tilt = number(tiltDeg);
		if (tilt !== void 0) {
			this.tiltDeg = tilt;
			this.sink.setMeasuredScreenTilt?.(tilt);
		}
		const width = number(widthMm), height = number(heightMm);
		if (width === void 0 || height === void 0) return false;
		this.sink.setMeasuredScreenSize(width, height);
		return true;
	}
};
/**
* Lets the app around the page drive it: Flutter, WKWebView, Android's WebView and React Native send a `BridgeMessage`,
* or its JSON, with `window.postMessage`; a page around an iframe does the same, and scripts may call `receive`.
*/
var AppBridgeInput = class {
	kind = "external";
	/** The settings and the size of the screen reach the page in every tracking mode. */
	alwaysOn = true;
	host;
	options;
	out = null;
	listening = null;
	constructor(options = {}) {
		this.options = options;
		this.host = options.targetWindow ?? (typeof window === "undefined" ? void 0 : window);
	}
	start(sink) {
		this.stop();
		this.out = new ExternalSink(sink);
		this.listening = new AbortController();
		const { signal } = this.listening, hear = (event) => {
			if (this.trusts(event)) this.receive(event.data);
		};
		this.host?.addEventListener("message", hear, { signal });
		this.host?.document?.addEventListener("message", hear, { signal });
	}
	stop() {
		this.listening?.abort();
		this.listening = this.out = null;
	}
	dispose() {
		this.stop();
	}
	/** Takes a message without the detour over the window. False if it is not understood or the input does not run. */
	receive(message) {
		const data = typeof message === "string" ? parsed(message) : message;
		if (!this.out || !isObject(data)) return false;
		const { sink } = this.out;
		switch (data.type) {
			case "window-box:eyes": return this.out.eyes(data, stampOf(data.ageMs, data.timestampMs), data.tiltDeg);
			case "window-box:camera-eyes": {
				const rightEyeCamMm = point(data.rightEyeCamMm), leftEyeCamMm = point(data.leftEyeCamMm);
				if (!rightEyeCamMm || !leftEyeCamMm) return false;
				sink.pushCameraEyes(defined({
					rightEyeCamMm,
					leftEyeCamMm,
					timestampMs: stampOf(data.ageMs, data.timestampMs),
					gimbalPanDeg: number(data.gimbalPanDeg),
					gimbalTiltDeg: number(data.gimbalTiltDeg),
					light: number(data.light),
					screenOrientationAngle: toScreenOrientationAngle(data.screenOrientationAngle) ?? readScreenOrientationAngle(),
					pictureUpright: typeof data.pictureUpright === "boolean" ? data.pictureUpright : void 0
				}));
				return true;
			}
			case "window-box:gyro": {
				const beta = number(data.beta), gamma = number(data.gamma);
				if (beta === void 0 || gamma === void 0) return false;
				sink.pushGyro(defined({
					alpha: number(data.alpha) ?? null,
					beta,
					gamma,
					timestampMs: stampOf(data.ageMs, data.timestampMs),
					screenOrientationAngle: toScreenOrientationAngle(data.screenOrientationAngle) ?? readScreenOrientationAngle(),
					rotationRateDegPerSec: number(data.rotationRateDegPerSec),
					linearAcceleration: number(data.linearAcceleration)
				}));
				return true;
			}
			case "window-box:world-pose": {
				const pose = defined({
					positionMm: point(data.positionMm) ?? void 0,
					quaternion: quaternion(data.quaternion),
					tiltDeg: number(data.tiltDeg),
					posture: POSTURES.includes(data.posture) ? data.posture : void 0,
					ambientLight: number(data.ambientLight)
				});
				if (Object.keys(pose).length === 0) return false;
				sink.pushWorldPose?.({
					...pose,
					timestampMs: stampOf(data.ageMs, data.timestampMs)
				});
				return true;
			}
			case "window-box:lost":
				if (data.source !== void 0 && !KINDS.includes(data.source)) return false;
				sink.pushLost(data.source);
				return true;
			case "window-box:screen": return this.out.screen(data.widthMm, data.heightMm, data.tiltDeg);
			case "window-box:device": {
				const { naturalOrientation } = data, profile = matchDeviceProfile({
					appleMachineId: string(data.appleMachineId),
					model: string(data.model),
					naturalOrientation: naturalOrientation === "portrait" || naturalOrientation === "landscape" ? naturalOrientation : void 0,
					screenWidthPt: number(data.screenWidthPt),
					screenHeightPt: number(data.screenHeightPt)
				});
				if (!profile) return false;
				sink.setDetectedDevice?.(profile);
				return true;
			}
			case "window-box:config":
				if (!this.options.configStore || !isObject(data.patch)) return false;
				this.options.configStore.update(data.patch);
				return true;
		}
		return false;
	}
	/**
	* Tells the native app something: through a `WindowBoxHost` that it has added to the page, its WebKit message handler
	* or React Native, whichever is there first. WebKit gets the object, the others its JSON. False without such an app.
	*/
	notifyHost(message) {
		const { WindowBoxHost, webkit, ReactNativeWebView } = globalThis;
		const handler = webkit?.messageHandlers?.[this.options.channelName ?? "WindowBoxHost"];
		if (WindowBoxHost?.postMessage) WindowBoxHost.postMessage(JSON.stringify(message));
		else if (handler) handler.postMessage(message);
		else if (ReactNativeWebView?.postMessage) ReactNativeWebView.postMessage(JSON.stringify(message));
		else return false;
		return true;
	}
	trusts({ source, origin }) {
		const { allowedOrigins } = this.options, page = this.host;
		if (source && source === this.host) return true;
		if (allowedOrigins) return allowedOrigins.includes("*") || allowedOrigins.includes(origin);
		if (!source && !origin) return true;
		return !!source && source === page.parent || origin !== "null" && origin === page.location?.origin;
	}
};
/** The value of a JSON text, or null for the strings that others send around. */
function parsed(text) {
	try {
		return JSON.parse(text);
	} catch (error) {
		if (error instanceof SyntaxError) return null;
		throw error;
	}
}
var RETRY_MS = 1e3, LONGEST_RETRY_MS = 3e4, CLOSED = 2;
/** Listens to a server that tracks the viewer with a camera of its own. */
var StreamInput = class {
	kind = "external";
	options;
	out = null;
	stream = null;
	listening = null;
	retry;
	retryMs = RETRY_MS;
	seen = false;
	constructor(options) {
		this.options = options;
	}
	start(sink) {
		this.stop();
		this.out = new ExternalSink(sink);
		this.retryMs = RETRY_MS;
		this.connect();
		const { seekUrl, target = typeof window === "undefined" ? void 0 : window } = this.options;
		if (!seekUrl) return;
		this.listening = new AbortController();
		target?.addEventListener("pointerdown", () => {
			if (!this.seen) this.seek(seekUrl);
		}, {
			capture: true,
			passive: true,
			signal: this.listening.signal
		});
	}
	stop() {
		clearTimeout(this.retry);
		this.stream?.close();
		this.listening?.abort();
		this.stream = this.listening = this.out = null;
		this.seen = false;
	}
	dispose() {
		this.stop();
	}
	connect() {
		const Source = this.options.EventSource ?? EventSource;
		const stream = this.stream = new Source(this.options.url, { withCredentials: this.options.withCredentials ?? false });
		stream.onopen = () => {
			this.retryMs = RETRY_MS;
		};
		stream.onmessage = ({ data }) => {
			if (stream === this.stream) this.receive(JSON.parse(data));
		};
		stream.onerror = () => {
			if (stream !== this.stream) return;
			this.lose();
			if (stream.readyState !== CLOSED) return;
			clearTimeout(this.retry);
			this.retry = setTimeout(() => this.connect(), this.retryMs);
			this.retryMs = Math.min(LONGEST_RETRY_MS, this.retryMs * 2);
		};
	}
	receive(data) {
		if (!this.out || !isObject(data)) return;
		if (data.type === "eyes") {
			const serverMs = number(data.at_ms), local = serverMs === void 0 ? void 0 : this.options.toLocalTime?.(serverMs);
			if (this.out.eyes(data, stampOf(data.ageMs ?? data.age, local), data.tiltDeg ?? data.tilt)) this.seen = true;
		} else if (data.type === "lost") this.lose();
		else if (data.type === "screen") this.out.screen(data.widthMm ?? data.width, data.heightMm ?? data.height, data.tiltDeg ?? data.tilt);
	}
	lose() {
		this.seen = false;
		this.out?.sink.pushLost("external");
	}
	async seek(url) {
		const { fetch = globalThis.fetch, onError = (error) => console.warn("window-box: the camera was not asked to look.", error) } = this.options;
		try {
			const response = await fetch(url, {
				method: "POST",
				credentials: this.options.withCredentials ? "include" : "same-origin"
			});
			if (!response.ok) throw new Error(`${url} answered ${response.status}.`);
		} catch (error) {
			onError(error);
		}
	}
};
// src/inputs/asset-cache.ts
/** Where the browser keeps large files between visits, also on pages for which Safari keeps nothing in its HTTP cache. */
var ASSET_CACHE = "window-box-assets-v1";
var versionOf = ({ headers }) => headers.get("etag") ?? headers.get("last-modified");
var isMissing = (response) => response.status === 404 || (response.headers.get("content-type") ?? "").includes("text/html");
async function lookUp(url) {
	try {
		if (typeof caches === "undefined") return {};
		const cache = await caches.open(ASSET_CACHE);
		return {
			cache,
			kept: await cache.match(url)
		};
	} catch (error) {
		console.warn("window-box: files are not kept between visits.", error);
		return {};
	}
}
/** Whether the server has the version that is kept; false also when the file is gone. `untold` is for one that tells none. */
async function isCurrent(url, kept, untold) {
	let head;
	try {
		head = await fetch(url, {
			method: "HEAD",
			cache: "no-cache"
		});
	} catch {
		return true;
	}
	if (isMissing(head)) return false;
	const version = head.ok ? versionOf(head) : null;
	return version === null ? untold : version === versionOf(kept);
}
async function readBytes({ body, headers }, onProgress) {
	const totalBytes = headers.has("content-encoding") ? null : Number(headers.get("content-length")) || null;
	const chunks = [];
	let cameBytes = 0;
	if (body) for (const reader = body.getReader();;) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		cameBytes += value.length;
		onProgress?.({
			cameBytes,
			totalBytes,
			cached: false
		});
	}
	return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
/** The file at `url`, from the browser's `CacheStorage` if it was loaded before, or null when there is none. */
async function fetchCachedBytes(url, { revalidate = false, strict = false, onProgress } = {}) {
	const { cache, kept } = await lookUp(url);
	if (kept && (!revalidate || await isCurrent(url, kept, !strict))) {
		const bytes = new Uint8Array(await kept.arrayBuffer());
		onProgress?.({
			cameBytes: bytes.length,
			totalBytes: bytes.length,
			cached: true
		});
		return bytes;
	}
	const response = await fetch(url, { cache: revalidate ? "no-cache" : "default" });
	if (isMissing(response)) {
		await cache?.delete(url);
		return null;
	}
	if (!response.ok) throw new Error(`${url} did not load (${response.status}).`);
	const bytes = await readBytes(response, onProgress);
	const headers = Object.fromEntries(["etag", "last-modified"].flatMap((name) => response.headers.has(name) ? [[name, response.headers.get(name)]] : []));
	try {
		await cache?.put(url, new Response(bytes, { headers }));
	} catch (error) {
		console.warn(`window-box: ${url} is not kept for the next visit.`, error);
	}
	return bytes;
}
// src/inputs/camera.ts
var DEFAULT_FACE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
var LOST_MS = 400;
var CAPTURE_WITHIN_MS = 500;
var FAILURES_IN_A_ROW = 3;
var stopTracks = (stream) => stream.getTracks().forEach((track) => track.stop());
var cameraGone = () => /* @__PURE__ */ new Error("The camera was taken away.");
async function loadModel(urls) {
	for (const url of urls) {
		const bytes = await fetchCachedBytes(url);
		if (bytes) return bytes;
	}
	throw new Error(`There is no face model at ${urls.join(" or ")}.`);
}
function importMediaPipe(moduleUrl) {
	if (moduleUrl === void 0) return import("@mediapipe/tasks-vision");
	return import(
		/* @vite-ignore */
		/* webpackIgnore: true */
		new URL(moduleUrl, globalThis.document?.baseURI).href
);
}
/** MediaPipe's binary from the cache, or null where MediaPipe has to load it by itself. */
async function loadWasm(url) {
	try {
		const bytes = await fetchCachedBytes(url, {
			revalidate: true,
			strict: true
		});
		return bytes && new Blob([bytes], { type: "application/wasm" });
	} catch (error) {
		console.warn(`window-box: ${url} is not kept between visits.`, error);
		return null;
	}
}
/** Whether the policy of the page lets it load from a blob URL. */
var isReadable = (blobUrl) => fetch(blobUrl).then(({ body }) => body?.cancel()).then(() => true, () => false);
async function loadMediaPipe({ mediaPipeModuleUrl, wasmBaseUrl, modelAssetUrl = DEFAULT_FACE_MODEL_URL }) {
	const loadFiles = async () => {
		const { FaceLandmarker, FilesetResolver } = await importMediaPipe(mediaPipeModuleUrl);
		const files = await FilesetResolver.forVisionTasks(wasmBaseUrl);
		return {
			FaceLandmarker,
			files,
			wasm: wasmBaseUrl === void 0 ? null : await loadWasm(files.wasmBinaryPath)
		};
	};
	const [{ FaceLandmarker, files, wasm }, modelAssetBuffer] = await Promise.all([loadFiles(), loadModel(typeof modelAssetUrl === "string" ? [modelAssetUrl] : modelAssetUrl)]);
	const wasmUrl = wasm && URL.createObjectURL(wasm);
	let landmarker;
	try {
		const fileset = wasmUrl && await isReadable(wasmUrl) ? {
			...files,
			wasmBinaryPath: wasmUrl
		} : files;
		const create = (delegate) => FaceLandmarker.createFromOptions(fileset, {
			baseOptions: {
				modelAssetBuffer,
				delegate
			},
			runningMode: "VIDEO",
			numFaces: 1,
			outputFacialTransformationMatrixes: true
		});
		landmarker = await create("GPU").catch(() => create("CPU"));
	} finally {
		if (wasmUrl) URL.revokeObjectURL(wasmUrl);
	}
	return {
		detect(source, timestampMs) {
			const { faceLandmarks: [landmarks], facialTransformationMatrixes } = landmarker.detectForVideo(source, timestampMs);
			return landmarks ? {
				landmarks,
				headTransform: facialTransformationMatrixes?.[0]?.data
			} : null;
		},
		dispose: () => landmarker.close()
	};
}
function createHiddenVideo() {
	const video = document.createElement("video");
	video.muted = video.playsInline = video.autoplay = true;
	video.setAttribute("playsinline", "");
	video.setAttribute("muted", "");
	video.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1";
	video.setAttribute("aria-hidden", "true");
	document.body?.append(video);
	return video;
}
var scheduleVideoFrame = (video, callback) => {
	if (typeof video.requestVideoFrameCallback === "function") {
		const id = video.requestVideoFrameCallback(callback);
		return () => video.cancelVideoFrameCallback(id);
	}
	const shown = video.currentTime;
	const look = (nowMs) => {
		if (video.currentTime !== shown) callback(nowMs);
		else id = requestAnimationFrame(look);
	};
	let id = requestAnimationFrame(look);
	return () => cancelAnimationFrame(id);
};
async function isCameraGranted() {
	try {
		return (await navigator.permissions.query({ name: "camera" })).state === "granted";
	} catch {
		return false;
	}
}
/** The mean brightness of the face, of 255. */
var LightMeter = class LightMeter {
	static SIDE = 16;
	context = typeof OffscreenCanvas === "undefined" ? null : new OffscreenCanvas(LightMeter.SIDE, LightMeter.SIDE).getContext("2d", { willReadFrequently: true });
	measure(video, landmarks) {
		if (!this.context) return void 0;
		const range = (values, size) => {
			const from = Math.max(0, Math.min(...values)) * size;
			return [from, Math.min(1, Math.max(...values)) * size - from];
		};
		const [left, width] = range(landmarks.map(({ x }) => x), video.videoWidth);
		const [top, height] = range(landmarks.map(({ y }) => y), video.videoHeight);
		if (!(width >= 1 && height >= 1)) return void 0;
		const side = LightMeter.SIDE;
		this.context.drawImage(video, left, top, width, height, 0, 0, side, side);
		const { data } = this.context.getImageData(0, 0, side, side);
		let sum = 0;
		for (let i = 0; i < data.length; i += 4) sum += .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2];
		return sum / (side * side);
	}
};
var newSession = (sink, state, canAsk = false) => ({
	sink,
	state,
	canAsk,
	opened: null,
	unwatch() {},
	stream: null,
	video: null,
	detector: null,
	detecting: false,
	failures: 0,
	cancelFrame() {},
	lookedMs: -1e400,
	lastDetectorMs: -1e400,
	seenMs: null,
	range: new HeadRange()
});
/**
* Finds the viewer's eyes in the pictures of a webcam, or of the front camera of a phone.
*
* There is one session and one question to the browser at a time. Whoever wants the camera while it is asked for, be it
* a start, a tap or a change of the settings, waits for the same answer, and the session that is there then gets the stream.
*/
var CameraInput = class {
	kind = "camera";
	options;
	config;
	meter;
	/** Null while stopped. */
	session = null;
	question = null;
	allowed = false;
	constructor(options = {}) {
		this.options = options;
		this.config = configReader(options.config);
		this.meter = options.measureLight ? new LightMeter() : null;
	}
	get state() {
		return this.session?.state ?? "stopped";
	}
	get activeStream() {
		return this.session?.stream ?? null;
	}
	/**
	* Whether the input waits for `requestPermission()`: for the first time, or after a failure. False while the browser is
	* asked, and without a camera.
	*/
	get needsPermission() {
		return this.waits(this.session) && this.session.canAsk;
	}
	/**
	* Asks for the camera. An input that waits for it goes on with the camera that this has opened; one that is not started
	* lets go of it at once. Throws when it is allowed but does not open.
	*/
	async requestPermission() {
		if (this.activeStream) return "granted";
		if (!this.mediaDevices()) return "unsupported";
		if (this.waits(this.session)) this.begin(this.session, { asker: "tap" });
		try {
			await this.ask();
			return "granted";
		} catch (error) {
			const name = error?.name;
			if (name === "NotAllowedError" || name === "SecurityError") return "denied";
			if (name === "NotFoundError") return "unsupported";
			throw error;
		}
	}
	/** A start for the sink that it already opens or runs for joins that. */
	async start(sink) {
		if (this.session?.sink === sink && !this.waits(this.session)) return this.session.opened;
		this.stop();
		const defers = this.options.deferUntilGranted && !this.allowed && !this.question && this.config().tracking.mode === "auto";
		const session = this.wait(sink, "deferred");
		if (defers) {
			const granted = await isCameraGranted();
			if (this.session !== session || session.state !== "deferred") return;
			if (!granted) {
				session.canAsk = this.mediaDevices() !== void 0;
				return;
			}
		}
		await this.begin(session);
	}
	stop() {
		const { session } = this;
		if (!session) return;
		this.session = null;
		this.release(session);
	}
	dispose() {
		this.stop();
	}
	waits(session) {
		return session?.state === "deferred" || session?.state === "failed";
	}
	/** A new session that opens when the person is asked for the camera, or when the settings name it. */
	wait(sink, state, canAsk = false) {
		const session = this.session = newSession(sink, state, canAsk), { config } = this.options;
		if (config && typeof config !== "function") session.unwatch = config.subscribe(({ tracking: { mode } }, before) => {
			if (this.session !== session || !this.waits(session)) return;
			if (mode !== before.tracking.mode && (mode === "camera" || mode === "camera+gyro")) this.begin(session);
		});
		return session;
	}
	/** The one question to the browser, which everybody shares who asks before it is answered. */
	ask() {
		return this.question ??= this.open().then((stream) => {
			this.question = null;
			this.allowed = true;
			if (this.session?.state === "opening") this.session.stream = stream;
			else stopTracks(stream);
		}, (error) => {
			this.question = null;
			throw error;
		});
	}
	/**
	* Opens a session that waits. A failure leaves another one waiting, and goes to `onError`, or else rejects the promise.
	* Only a refused tap is told to nobody here: `requestPermission()` answers it.
	*/
	begin(session, { asker } = {}) {
		session.state = "opening";
		session.unwatch();
		return session.opened = this.run(session).catch((error) => {
			if (this.session !== session) return;
			const answered = asker === "tap" && !session.stream;
			this.waitAgain(session, error);
			if (!answered) this.report(error);
		});
	}
	async run(session) {
		await this.ask();
		const { stream } = session;
		if (this.session !== session || !stream) return;
		const cameraTrackLabel = stream.getTracks()[0]?.label;
		if (cameraTrackLabel) this.options.device?.learn({ cameraTrackLabel });
		for (const track of stream.getTracks()) track.onended = () => this.fail(session, cameraGone());
		const video = session.video = (this.options.createVideo ?? createHiddenVideo)();
		video.srcObject = stream;
		await Promise.all([video.play(), this.equip(session)]);
		if (this.session !== session) return;
		if (stream.getTracks().some(({ readyState }) => readyState === "ended")) throw cameraGone();
		if (video.videoWidth === 0) await this.firstPicture(session, video);
		if (this.session !== session) return;
		session.state = "running";
		if (this.options.cameraLagMs !== void 0) session.sink.setRenderLagMs(NaN, this.options.cameraLagMs);
		this.next(session);
	}
	/** Loads the detector of a session, which may be over by then. */
	async equip(session) {
		session.detector = await this.loadDetector();
		if (this.session !== session) this.dropDetector(session);
	}
	/** Waits until the video has a size, or the session ends. */
	firstPicture(session, video) {
		return new Promise((resolve) => {
			session.cancelFrame = resolve;
			for (const type of ["loadeddata", "resize"]) video.addEventListener(type, () => {
				if (video.videoWidth > 0) resolve();
			});
		});
	}
	/** Breaks a session that has its stream. */
	fail(session, error) {
		if (this.session !== session) return;
		session.sink.pushLost("camera");
		this.waitAgain(session, error);
		this.report(error);
	}
	waitAgain(session, error) {
		this.stop();
		this.wait(session.sink, "failed", this.mediaDevices() !== void 0 && error?.name !== "NotFoundError");
	}
	report(error) {
		if (!this.options.onError) throw error;
		this.options.onError(error);
	}
	release(session) {
		session.unwatch();
		session.cancelFrame();
		if (session.stream) stopTracks(session.stream);
		session.stream = null;
		if (session.video) session.video.srcObject = null;
		if (!this.options.createVideo) session.video?.remove();
		if (!session.detecting) this.dropDetector(session);
	}
	mediaDevices() {
		return this.options.mediaDevices ?? (typeof navigator === "undefined" ? void 0 : navigator.mediaDevices);
	}
	async open() {
		const devices = this.mediaDevices();
		if (!devices) throw new Error("There is no camera access here. Browsers give it to pages served over HTTPS only.");
		return devices.getUserMedia({
			audio: false,
			video: {
				facingMode: "user",
				width: { ideal: 640 },
				height: { ideal: 480 },
				frameRate: { ideal: 60 },
				...this.options.videoConstraints
			}
		});
	}
	async loadDetector() {
		const { detector } = this.options;
		if (!detector) return loadMediaPipe(this.options);
		return typeof detector === "function" ? detector() : detector;
	}
	dropDetector(session) {
		if (session.detector !== this.options.detector) session.detector?.dispose?.();
		session.detector = null;
	}
	next(session) {
		session.cancelFrame = (this.options.scheduleFrame ?? scheduleVideoFrame)(session.video, (nowMs, metadata) => {
			this.look(session, nowMs, metadata).catch((error) => this.fail(session, error));
		});
	}
	async look(session, nowMs, { captureTime = nowMs } = {}) {
		const stampMs = Math.abs(captureTime - nowMs) < CAPTURE_WITHIN_MS ? captureTime : nowMs, video = session.video;
		if (video.videoWidth > 0 && stampMs > session.lookedMs) {
			session.lookedMs = stampMs;
			session.detecting = true;
			session.lastDetectorMs = Math.max(session.lastDetectorMs + 1, Math.floor(stampMs));
			let face;
			try {
				face = await session.detector.detect(video, session.lastDetectorMs);
				session.failures = 0;
			} catch (error) {
				if (this.session !== session) return;
				if (!session.stream.getTracks().every(({ readyState }) => readyState !== "ended") || ++session.failures > FAILURES_IN_A_ROW) throw error;
				console.warn("window-box: a picture of the camera was not understood.", error);
			} finally {
				session.detecting = false;
				if (this.session !== session) this.dropDetector(session);
			}
			if (this.session !== session) return;
			if (face !== void 0) this.tell(session, face && "landmarks" in face ? face : { landmarks: face ?? [] }, stampMs);
		}
		this.next(session);
	}
	tell(session, { landmarks, headTransform }, timestampMs) {
		this.options.onLandmarks?.(landmarks.length ? landmarks : null);
		const { camera, tracking } = this.config(), video = session.video;
		const eyes = solveEyesFromLandmarks(landmarks, {
			widthPx: video.videoWidth,
			heightPx: video.videoHeight,
			fovDeg: resolveCameraRig(camera, this.options.device?.profile).fovDeg,
			ipdMm: tracking.ipdMm,
			headTransform
		});
		if (eyes) {
			session.seenMs = timestampMs;
			const { rightEyeCamMm: right, leftEyeCamMm: left, stabilizedEyeCamMm: eye, headCenterCamMm: head, facingShare } = eyes;
			const range = Math.hypot(head.x, head.y, head.z), nearer = 1 - session.range.hold(range, facingShare, timestampMs) / range;
			const moved = (point) => {
				const along = (axis) => point[axis] + eye[axis] - head[axis] * nearer - (right[axis] + left[axis]) / 2;
				return {
					x: along("x"),
					y: along("y"),
					z: along("z")
				};
			};
			session.sink.pushCameraEyes(defined({
				rightEyeCamMm: moved(right),
				leftEyeCamMm: moved(left),
				timestampMs,
				pictureUpright: this.options.pictureUpright ?? camera.base === "auto",
				screenOrientationAngle: readScreenOrientationAngle(),
				light: this.meter?.measure(video, landmarks)
			}));
		} else if (session.seenMs !== null && timestampMs - session.seenMs >= (this.options.lostTimeoutMs ?? LOST_MS)) {
			session.seenMs = null;
			session.sink.pushLost("camera");
		}
	}
};
// src/inputs/gyro.ts
var orientationEvent = () => globalThis.DeviceOrientationEvent;
/** How long an axis is; undefined for a sensor that is not there. */
function magnitude(...axes) {
	return axes.every(Number.isFinite) && axes.length > 0 ? Math.hypot(...axes) : void 0;
}
/** Without `devicemotion` a little less is known of whether the device lies still. That is no reason to go without the turn. */
async function askForMotion() {
	try {
		await globalThis.DeviceMotionEvent?.requestPermission?.();
	} catch (error) {
		console.warn("window-box: the motion of the device is not told.", error);
	}
}
/** The gyroscope of the device that shows the page. */
var GyroInput = class GyroInput {
	kind = "gyro";
	target;
	angle;
	answer = null;
	sink = null;
	listening = null;
	last = null;
	motion = {};
	constructor({ target, getScreenOrientationAngle } = {}) {
		this.target = target ?? (typeof window === "undefined" ? void 0 : window);
		this.angle = getScreenOrientationAngle ?? (() => readScreenOrientationAngle() ?? 0);
	}
	/** Whether the browser knows the event. A computer without the sensor may know it too and never tell anything. */
	static isSupported(target = globalThis) {
		return typeof target?.DeviceOrientationEvent !== "undefined";
	}
	/** Whether the person may have to be asked first, as on iOS and in newer versions of Chrome. */
	static needsPermission() {
		return typeof orientationEvent()?.requestPermission === "function";
	}
	get permissionState() {
		if (!GyroInput.isSupported()) return "unsupported";
		return GyroInput.needsPermission() ? this.answer ?? "prompt" : "granted";
	}
	/**
	* Asks where that is needed; to be called while a tap is handled. An input that was started before listens from then
	* on. Outside a tap the browser does not ask: that gives `'denied'`, and `permissionState` stays `'prompt'`.
	*/
	async requestPermission() {
		if (!GyroInput.isSupported()) return "unsupported";
		if (GyroInput.needsPermission()) {
			try {
				const [answer] = await Promise.all([orientationEvent().requestPermission(), askForMotion()]);
				if (answer === "prompt") return "denied";
				this.answer = answer;
			} catch (error) {
				if (error?.name !== "NotAllowedError") throw error;
				return "denied";
			}
			if (this.answer !== "granted") return "denied";
		}
		this.listen();
		return "granted";
	}
	/**
	* Without permission no readings come until `requestPermission()`. A browser that remembers it from an earlier visit
	* sends them at once.
	*/
	start(sink) {
		this.stop();
		this.sink = sink;
		this.listen();
	}
	stop() {
		this.listening?.abort();
		this.listening = this.sink = this.last = null;
		this.motion = {};
	}
	dispose() {
		this.stop();
	}
	listen() {
		this.listening?.abort();
		if (!this.sink || !this.target) return;
		this.listening = new AbortController();
		const { signal } = this.listening;
		this.target.addEventListener("deviceorientation", (event) => this.receive(event), { signal });
		this.target.addEventListener("devicemotion", (event) => {
			const { rotationRate: turn, acceleration: push } = event;
			this.motion = {
				rotationRateDegPerSec: magnitude(turn?.alpha, turn?.beta, turn?.gamma),
				linearAcceleration: magnitude(push?.x, push?.y, push?.z)
			};
		}, { signal });
		const turned = () => {
			if (this.last) this.push(this.last);
		};
		this.target.addEventListener("orientationchange", turned, { signal });
		if (typeof screen !== "undefined") screen.orientation?.addEventListener?.("change", turned, { signal });
	}
	receive({ alpha, beta, gamma, timeStamp }) {
		if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;
		this.answer = "granted";
		this.push(defined({
			alpha,
			beta,
			gamma,
			timestampMs: timeStamp,
			...this.motion
		}));
		this.motion = {};
	}
	push(sample) {
		this.last = sample;
		this.sink?.pushGyro({
			...sample,
			screenOrientationAngle: this.angle()
		});
	}
};
// src/inputs/lag.ts
var PANEL_MS = 10;
var USUAL_MS = 33;
var LONGEST_MS = 100;
var QUEUE_MS = 41;
var PAUSE_MS = 60;
var PATIENCE_MS = 4e3, LONGEST_PATIENCE_MS = 12e4;
var median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
/**
* Measures how late what the page draws is seen, and helps to keep that short. A browser lets finished pictures wait in
* a queue that never empties by itself while one picture follows another: a single late one makes all that follow a
* frame later.
*/
var LagMonitor = class {
	box = null;
	observer = null;
	sinks = /* @__PURE__ */ new Map();
	count = 0;
	asked = null;
	nextMs = 0;
	late = [];
	pausedMs = -1e400;
	patienceMs = PATIENCE_MS;
	vain = 0;
	constructor() {
		if (typeof document === "undefined" || typeof PerformanceObserver === "undefined") return;
		if (!PerformanceObserver.supportedEntryTypes?.includes("element")) return;
		this.box = document.createElement("div");
		this.box.setAttribute("aria-hidden", "true");
		this.box.style.cssText = "position:fixed;inset:0 auto auto 0;z-index:1;pointer-events:none;font:12px sans-serif;color:#888;opacity:.02";
		(document.body ?? document.documentElement).append(this.box);
		this.observer = new PerformanceObserver((list) => this.told(list.getEntries()));
		this.observer.observe({ type: "element" });
	}
	/** From the beginning of the drawing until the picture is seen. */
	get ms() {
		return (this.late.length ? Math.min(LONGEST_MS, median(this.late)) : USUAL_MS) + PANEL_MS;
	}
	/** Pausing does not help: the pictures take too long to draw. */
	get stuck() {
		return this.vain >= 3;
	}
	/** To be called after each picture, with the time at which its drawing began. */
	drawn(beganMs) {
		if (!this.box || beganMs < this.nextMs) return;
		this.nextMs = beganMs + (this.late.length > 2 && median(this.late) < QUEUE_MS ? 2500 : 300);
		this.asked = {
			name: `window-box-lag-${++this.count}`,
			beganMs
		};
		const mark = document.createElement("div");
		mark.setAttribute("elementtiming", this.asked.name);
		mark.textContent = ".";
		this.box.replaceChildren(mark);
	}
	/** How long to draw nothing now, so that the waiting pictures get through; mostly 0. */
	pause() {
		if (this.late.length < 3) return 0;
		if (median(this.late) < QUEUE_MS) {
			this.vain = 0;
			this.patienceMs = PATIENCE_MS;
			return 0;
		}
		const now = performance.now();
		if (now - this.pausedMs < this.patienceMs) return 0;
		this.pausedMs = now;
		this.vain++;
		this.patienceMs = Math.min(LONGEST_PATIENCE_MS, this.patienceMs * 2);
		this.remember([]);
		return PAUSE_MS;
	}
	/** Tells the sink the lag, now and whenever it changes; returns what ends that. */
	attachToEngine(sink, cameraLagMs) {
		this.sinks.set(sink, cameraLagMs);
		sink.setRenderLagMs(this.ms, cameraLagMs);
		return () => {
			this.sinks.delete(sink);
		};
	}
	dispose() {
		this.observer?.disconnect();
		this.box?.remove();
		this.sinks.clear();
	}
	told(entries) {
		for (const { identifier, renderTime } of entries) {
			if (!this.asked || identifier !== this.asked.name) continue;
			const lateMs = renderTime - this.asked.beganMs;
			this.asked = null;
			this.remember([...this.late.slice(-4), lateMs]);
		}
	}
	remember(late) {
		const before = this.ms;
		this.late = late;
		if (this.ms !== before) for (const [sink, cameraLagMs] of this.sinks) sink.setRenderLagMs(this.ms, cameraLagMs);
	}
};
var GLOW_MS = 3600, GLOW_EDGE_MS = 300, GLOW = .032;
var WAVES = [
	[2.1, 0],
	[3.3, 1],
	[4.9, 2]
];
var LONGEST_CAMERA_MS = 120;
var TRIES = 3, REST_MS = 2e4;
var QUIET_MS = 1500, GAP_MS = 200;
function glowAt(ms) {
	if (ms < 0 || ms > GLOW_MS) return 1;
	return 1 + GLOW * WAVES.reduce((sum, [hertz, phase]) => sum + Math.sin(2 * Math.PI * hertz * ms / 1e3 + phase), 0) * Math.min(1, ms / GLOW_EDGE_MS, (GLOW_MS - ms) / GLOW_EDGE_MS);
}
/**
* How long after a picture is drawn the camera's stamp says that its light fell on the face: the lag of the screen and
* that of the camera in one number. `drawnLightAt(ms)` is the light of what was drawn at that time. `null` when the face
* does not follow the screen clearly.
*/
function estimateGlowDelayMs(drawnLightAt, faceSamples) {
	if (faceSamples.length < 60) return null;
	const half = faceSamples.length >> 1;
	const [all, first, second] = [
		faceSamples,
		faceSamples.slice(0, half),
		faceSamples.slice(half)
	].map((samples) => bestDelay(drawnLightAt, samples));
	return all != null && first != null && second != null && Math.abs(first - second) <= 16 ? all : null;
}
function bestDelay(drawnLightAt, samples) {
	const from = samples[0][0], lights = samples.map(([, light]) => light);
	const drift = samples.map(([at]) => {
		const t = (at - from) / 1e3;
		return [
			1,
			t,
			t * t,
			t * t * t
		];
	});
	const without = fit(drift, lights).error;
	let found = null;
	for (let delay = 20; delay <= 260; delay += 2) {
		const { error, values } = fit(drift.map((row, i) => [...row, drawnLightAt(samples[i][0] - delay)]), lights);
		if (values[4] > 0 && (!found || error < found.error)) found = {
			delay,
			error
		};
	}
	return found && found.error < without * .7 ? found.delay : null;
}
/** Least squares by the normal equations. */
function fit(rows, targets) {
	const n = rows[0].length;
	const a = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, k) => rows.reduce((sum, row) => sum + row[i] * row[k], i === k ? 1e-9 : 0)), rows.reduce((sum, row, r) => sum + row[i] * targets[r], 0)]);
	for (let i = 0; i < n; i++) {
		let pivot = i;
		for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[pivot][i])) pivot = k;
		[a[i], a[pivot]] = [a[pivot], a[i]];
		for (let k = 0; k < n; k++) {
			if (k === i || !a[i][i]) continue;
			const share = a[k][i] / a[i][i];
			for (let m = i; m <= n; m++) a[k][m] -= share * a[i][m];
		}
	}
	const values = a.map((row, i) => row[i] ? row[n] / row[i] : 0);
	return {
		values,
		error: rows.reduce((sum, row, r) => sum + (targets[r] - row.reduce((s, value, k) => s + value * values[k], 0)) ** 2, 0)
	};
}
/**
* Measures that delay with the viewer's face, once it has been there quietly for a moment. It tries three times.
*
* Nothing uses it by itself. `attachToEngine()` connects it: the pictures then have to be drawn
* `FrameState.lightMultiplier` times as bright, and an input has to tell the `light` of the face, as `CameraInput` does
* with `measureLight`.
*/
var GlowCalibrator = class {
	listeners = /* @__PURE__ */ new Set();
	found = null;
	faces = [];
	beganMs = null;
	sinceMs = 0;
	lastMs = -1e400;
	triesLeft = TRIES;
	constructor(onDelay) {
		if (onDelay) this.listeners.add(onDelay);
	}
	/** See `estimateGlowDelayMs`; null until it is found. Without `LagMonitor.ms` it is the lag of the camera. */
	get delayMs() {
		return this.found;
	}
	/**
	* Modulates the light of the engine's pictures, and once the delay is found tells the engine what of it is the
	* camera's, also where a host tells the eyes: all but `getRenderLagMs()`, which is what the engine was told last if
	* left out. With a `LagMonitor` that is `() => lag.ms`. Returns what ends that; the engine keeps the lag.
	*/
	attachToEngine(engine, getRenderLagMs = () => engine.renderLagMs) {
		const tell = (delayMs) => {
			const renderLagMs = getRenderLagMs();
			engine.setRenderLagMs(renderLagMs);
			engine.setCalibratedSourceLagMs(Math.max(0, Math.min(LONGEST_CAMERA_MS, delayMs - renderLagMs)));
		};
		const release = engine.setLightModulator(this);
		this.listeners.add(tell);
		if (this.found !== null) tell(this.found);
		return () => {
			release();
			this.listeners.delete(tell);
		};
	}
	multiplierAt(nowMs) {
		return this.beganMs === null ? 1 : glowAt(nowMs - this.beganMs);
	}
	onFaceLight(timestampMs, light) {
		if (this.triesLeft <= 0 || !Number.isFinite(light)) return;
		if (timestampMs - this.lastMs > GAP_MS) this.sinceMs = timestampMs;
		this.lastMs = timestampMs;
		if (this.beganMs === null) {
			if (timestampMs - this.sinceMs < QUIET_MS) return;
			this.beganMs = performance.now();
			this.faces = [];
			return;
		}
		const began = this.beganMs;
		if (timestampMs > began + 200) this.faces.push([timestampMs, light]);
		if (timestampMs < began + GLOW_MS + 250 && this.sinceMs < began) return;
		this.beganMs = null;
		this.sinceMs = timestampMs + REST_MS;
		this.triesLeft--;
		const delay = estimateGlowDelayMs((ms) => glowAt(ms - began), this.faces);
		if (delay === null) return;
		this.triesLeft = 0;
		this.found = delay;
		for (const listener of [...this.listeners]) listener(delay);
	}
	/** Measures anew. */
	reset() {
		this.found = this.beganMs = null;
		this.faces = [];
		this.lastMs = -1e400;
		this.triesLeft = TRIES;
	}
	/** Leaves the light alone from now on. */
	dispose() {
		this.reset();
		this.triesLeft = 0;
	}
};
// src/inputs/pointer.ts
var share = (value) => Math.max(0, Math.min(1, value));
/** Puts the eye straight before the pointer, for a screen without any sensor. */
var PointerInput = class {
	kind = "pointer";
	target;
	bounds;
	config;
	loseOnLeave;
	allowTouch;
	listening = null;
	constructor({ element, getBounds, config, loseOnLeave = false, allowTouch = false } = {}) {
		this.target = element ?? (typeof document === "undefined" ? void 0 : document.documentElement);
		this.bounds = getBounds ?? (element && "getBoundingClientRect" in element ? () => element.getBoundingClientRect() : () => ({
			left: 0,
			top: 0,
			width: innerWidth,
			height: innerHeight
		}));
		this.config = configReader(config);
		this.loseOnLeave = loseOnLeave;
		this.allowTouch = allowTouch;
	}
	start(sink) {
		this.stop();
		this.listening = new AbortController();
		const options = {
			passive: true,
			signal: this.listening.signal
		};
		const listen = (type, told) => this.target?.addEventListener(type, (event) => {
			if (this.allowTouch || event.pointerType !== "touch") told(event);
		}, options);
		listen("pointermove", (event) => this.follow(sink, event));
		listen("pointerdown", (event) => this.follow(sink, event));
		if (this.loseOnLeave) listen("pointerleave", () => sink.pushLost("pointer"));
	}
	stop() {
		this.listening?.abort();
		this.listening = null;
	}
	dispose() {
		this.stop();
	}
	follow(sink, { clientX, clientY, timeStamp }) {
		const bounds = this.bounds();
		if (!(bounds.width > 0 && bounds.height > 0)) return;
		const { widthMm, heightMm } = resolveScreenSize(this.config().screen, { aspect: bounds });
		sink.pushScreenEyes({
			x: (share((clientX - bounds.left) / bounds.width) - .5) * widthMm,
			y: (.5 - share((clientY - bounds.top) / bounds.height)) * heightMm,
			z: restViewingDistanceMm(heightMm),
			timestampMs: timeStamp,
			source: "pointer"
		});
	}
};
// src/inputs/index.ts
/** Everything in a browser that can tell where the viewer is. */
function createBrowserSources({ config, device = new DeviceInput(), ...options } = {}) {
	const camera = new CameraInput({
		config,
		device,
		...options.camera
	}), gyro = new GyroInput(options.gyro);
	const bridge = new AppBridgeInput({
		configStore: config,
		...options.bridge
	}), pointer = new PointerInput({
		config,
		...options.pointer
	});
	const lag = new LagMonitor(), sources = [
		camera,
		gyro,
		bridge,
		pointer
	];
	const settings = configReader(config), needs = (kind) => engineNeedsSource(settings(), kind);
	const needsMotionPermission = () => needs("gyro") && gyro.permissionState === "prompt";
	device.detect();
	return {
		camera,
		gyro,
		bridge,
		pointer,
		lag,
		device,
		sources,
		async requestPermissions() {
			const [motion, seen] = await Promise.all([needs("gyro") ? gyro.requestPermission() : "not-needed", needs("camera") ? camera.requestPermission() : "not-needed"]);
			return {
				motion,
				camera: seen
			};
		},
		needsMotionPermission,
		needsPermission: () => needsMotionPermission() || needs("camera") && camera.needsPermission,
		dispose() {
			for (const source of sources) source.dispose();
			lag.dispose();
		}
	};
}
// src/index.ts
WindowBoxElement.registerDefaultSources(({ element, engine, device, onSourceError }) => {
	const suite = createBrowserSources({
		config: engine.config,
		device,
		pointer: { element },
		camera: {
			deferUntilGranted: true,
			onError: (error) => onSourceError(error, "camera")
		}
	});
	const detach = suite.lag.attachToEngine(engine);
	return {
		sources: suite.sources,
		needsPermission: suite.needsPermission,
		requestPermissions: () => suite.requestPermissions(),
		onFrameDrawn(beganMs) {
			suite.lag.drawn(beganMs);
			return suite.lag.pause();
		},
		dispose() {
			detach();
			suite.dispose();
		}
	};
});
// src/three/gaze.ts
var MAX_PUPIL_X = .5, MAX_PUPIL_Y = .4;
var UPWARD_SHARE = .65;
var OVERHEAD_SHARE = .4;
var DEG = 180 / Math.PI;
var clamp = (value, most) => Math.max(-most, Math.min(most, value));
/**
* Lets a companion look the viewer in the eye: the eyes go there at once, the head comes after them and not all the way.
* It needs neither Three.js nor a VRM, only the two places in the same world, whose `+z` is the way out of the window.
*/
var CompanionGazeController = class {
	options;
	eyeYaw = 0;
	eyePitch = 0;
	headYaw = 0;
	headPitch = 0;
	constructor({ headYawShare = .62, maxHeadYawDeg = 28, headPitchShare = .5, maxHeadPitchDeg = 16, maxHeadPitchUpDeg = 38, eyeRatePerSec = 16, headRatePerSec = 4.5, eyeYawRangeDeg = 65, eyePitchRangeDeg = 55, eyeLineOffset = .05 } = {}) {
		this.options = {
			headYawShare,
			maxHeadYawDeg,
			headPitchShare,
			maxHeadPitchDeg,
			maxHeadPitchUpDeg,
			eyeRatePerSec,
			headRatePerSec,
			eyeYawRangeDeg,
			eyePitchRangeDeg,
			eyeLineOffset
		};
	}
	/** To be called for each frame, with the time since the last one. */
	update(headWorldPos, viewerEyeWorldPos, dtSec) {
		const { options } = this, aside = viewerEyeWorldPos.x - headWorldPos.x;
		const ahead = Math.max(0, viewerEyeWorldPos.z - headWorldPos.z);
		const up = viewerEyeWorldPos.y - headWorldPos.y - options.eyeLineOffset;
		const targetYawDeg = Math.atan2(aside, Math.max(ahead, Math.abs(up) * OVERHEAD_SHARE, .001)) * DEG;
		const targetPitchDeg = Math.atan2(up, Math.hypot(ahead, aside)) * DEG;
		const headPitchDeg = targetPitchDeg > 0 ? Math.min(options.maxHeadPitchUpDeg, targetPitchDeg * Math.max(options.headPitchShare, UPWARD_SHARE)) : Math.max(-options.maxHeadPitchDeg, targetPitchDeg * options.headPitchShare);
		const seconds = Math.max(0, dtSec), quick = 1 - Math.exp(-options.eyeRatePerSec * seconds), slow = 1 - Math.exp(-options.headRatePerSec * seconds);
		this.eyeYaw += (targetYawDeg - this.eyeYaw) * quick;
		this.eyePitch += (targetPitchDeg - this.eyePitch) * quick;
		this.headYaw += (clamp(targetYawDeg * options.headYawShare, options.maxHeadYawDeg) - this.headYaw) * slow;
		this.headPitch += (headPitchDeg - this.headPitch) * slow;
		return {
			targetYawDeg,
			targetPitchDeg,
			headYawDeg: this.headYaw,
			headPitchDeg: this.headPitch,
			headYawRad: this.headYaw / DEG,
			headPitchRad: this.headPitch / DEG,
			pupilX: clamp((this.eyeYaw - this.headYaw) / options.eyeYawRangeDeg, MAX_PUPIL_X),
			pupilY: clamp((this.eyePitch - this.headPitch) / options.eyePitchRangeDeg, MAX_PUPIL_Y)
		};
	}
	/** Looks straight ahead again, for instance when another companion takes its place. */
	reset() {
		this.eyeYaw = this.eyePitch = this.headYaw = this.headPitch = 0;
	}
};
export { AppBridgeInput, BrowserLocalStorageAdapter, CONFIG_SCHEMA, CameraInput, CompanionGazeController, ConfigStore, DEFAULT_CONFIG, DEFAULT_FACE_MODEL_URL, DeviceInput, EyeFilter, GlowCalibrator, GyroInput, GyroTracker, HOLD_LOST_SEC, HeadRange, IDENTITY, LagMonitor, MM_PER_INCH, MemoryStorageAdapter, PRESETS, PointerInput, SMOOTHING_PRESETS, StreamInput, USUAL_RENDER_LAG_MS, WORLD_TO_EARTH, WindowBoxElement, WindowBoxEngine, WindowBoxSettingsElement, approach, cameraToScreen, computeCssParallaxVars, computeLayerShift, computeLayerTransformCss, computeOffAxisPerspective, computeRoomSize, computeScreenTiltFromOrientation, computeTiltedGlassMatrices, configPatch, configValue, createBrowserSources, defineWindowBoxElements, detectBrowserDevice, detectBrowserDeviceSync, deviceOrientationToQuaternion, dimensionsFromDiagonal, engineNeedsSource, estimateGlowDelayMs, invertQuaternion, lensPosition, limitAside, matchDeviceProfile, mountRollDegrees, multiplyQuaternions, normalizeConfig, pxPerMmOf, readDeviceSignals, resolveCameraRig, resolveScreenSize, resolveSmoothing, restOffsetY, restViewingDistanceMm, rollFromUp, rotateVector, sensorToUpright, slerpQuaternions, solveEyesFromLandmarks, toBaseFrame, uprightToSensor, worldToEarth };
