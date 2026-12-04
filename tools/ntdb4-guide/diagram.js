/*************************************************************************************************
* NTDB4 使用说明：生成“系统连接图”SVG（assets/img/system.svg）
* 用法：node src/diagram.js zh（生成 system.svg）/ node src/diagram.js en（生成 system_en.svg）
* 开发板（Wokwi ESP32-S3-DevKitC-1 图样）、辉光管、冒号管的画法直接取自 Omnixie X/diyhw.html，和时钟网页里的连接图一致
* NTDB4 板子按 Resources/NTDB4.pdf 的平面图画（140×30mm），引脚和接口按官方原理图（v1.0）
* NCH6300HV 按它的平面轮廓图画（45×30mm，元件位置取自 3D 模型），方向和图纸一致（输入端子在左、输出端子在右）
*************************************************************************************************/
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

// ---------- 语言 ----------
const LANG = process.argv[2] === "en" ? "en" : "zh";
const L = {
	zh: { cap: [["Tube1", "时·十位"], ["Tube2", "时·个位"], ["Tube3", "分·十位"], ["Tube4", "分·个位"]], colon: "冒号", adapter: "12V 电源适配器",
		nch: "NCH6300HV 高压模块", ntdb: "NTDB4 辉光管驱动板", esp: "ESP32-S3 N16R8 开发板（DevKitC-1）" },
	en: { cap: [["Tube1", "Hour tens"], ["Tube2", "Hour ones"], ["Tube3", "Minute tens"], ["Tube4", "Minute ones"]], colon: "Colon", adapter: "12V power adapter",
		nch: "NCH6300HV HV module", ntdb: "NTDB4 nixie tube driver board", esp: "ESP32-S3 N16R8 board (DevKitC-1)" },
}[LANG];

// ---------- 从 diyhw.html 取出开发板、辉光管的画法 ----------
const SRC = path.resolve(__dirname, "../../../Omnixie X/diyhw.html");
const html = fs.readFileSync(SRC, "utf8");
const a = html.indexOf("var WOKWI_PINS"), b = html.indexOf("\tfunction wiringSvg()");
if (a < 0 || b < 0) throw new Error("diyhw.html 里找不到开发板 / 辉光管的画法");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(html.slice(a, b), ctx);
const { WOKWI_PINS, WOKWI_ART, NX, NX_DEFS, nxDigit, nxColon, r1 } = ctx;

// ---------- 通用 ----------
const W = 1720, H = 770;
const out = [], wires = [], ends = [];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function txt(x, y, s, o) {
	o = o || {};
	return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + (o.size || 12) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : "") +
		(o.weight ? ' font-weight="' + o.weight + '"' : "") + ' fill="' + (o.fill || "#1f2937") + '"' + (o.mono ? ' font-family="ui-monospace,Menlo,Consolas,monospace"' : "") +
		(o.rot ? ' transform="rotate(' + o.rot + " " + r1(x) + " " + r1(y) + ')"' : "") + ">" + esc(s) + "</text>";
}
function mark(n, x, y) { return '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="11" fill="#0f172a"/>' + txt(x, y + 4.5, String(n), { anchor: "middle", size: 12, weight: 700, fill: "#fff" }); }
function roundPath(pts, r) {
	let d = "M" + r1(pts[0][0]) + "," + r1(pts[0][1]);
	for (let i = 1; i < pts.length - 1; i++) {
		const p = pts[i - 1], q = pts[i], n = pts[i + 1];
		const l1 = Math.hypot(q[0] - p[0], q[1] - p[1]), l2 = Math.hypot(n[0] - q[0], n[1] - q[1]), k = Math.min(r, l1 / 2, l2 / 2);
		const p1 = [q[0] - (q[0] - p[0]) / (l1 || 1) * k, q[1] - (q[1] - p[1]) / (l1 || 1) * k], p2 = [q[0] + (n[0] - q[0]) / (l2 || 1) * k, q[1] + (n[1] - q[1]) / (l2 || 1) * k];
		d += " L" + r1(p1[0]) + "," + r1(p1[1]) + " Q" + r1(q[0]) + "," + r1(q[1]) + " " + r1(p2[0]) + "," + r1(p2[1]);
	}
	const e = pts[pts.length - 1];
	return d + " L" + r1(e[0]) + "," + r1(e[1]);
}
// 一根导线（深色描边 + 彩色线芯，和时钟网页的连接图同样的风格）
function wire(pts, color, w, r) {
	const d = roundPath(pts, r || 14);
	wires.push('<path d="' + d + '" fill="none" stroke="#0f172a" stroke-opacity=".35" stroke-width="' + ((w || 4) + 2) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
		'<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>');
}
function dupont(x, y, dir) {		// 杜邦线头：dir 1 朝右插、-1 朝左插、2 朝下插
	if (dir === 2) ends.push('<rect x="' + r1(x - 4) + '" y="' + r1(y - 15) + '" width="8" height="14" rx="1.5" fill="#1f2937"/>');
	else ends.push('<rect x="' + r1(dir > 0 ? x - 14 : x) + '" y="' + r1(y - 4) + '" width="14" height="8" rx="1.5" fill="#1f2937"/>');
}
function dot(x, y) { return '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="3.6" fill="#fbbf24" stroke="#92400e"/>'; }

// 扁平风格的方块：先画往下错开的侧面，再画顶面（px 坐标）
function block(x, y, w, h, top, side, rx, dz, stroke) {
	return '<rect x="' + r1(x) + '" y="' + r1(y + (dz || 2)) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (rx || 1) + '" fill="' + side + '"/>' +
		'<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (rx || 1) + '" fill="' + top + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width=".7"' : "") + "/>";
}

// =============================================================================================
// NTDB4 驱动板（140×30mm；坐标单位 mm，左上角为原点）
// =============================================================================================
const BX = 420, BY = 130, S = 7;
const P = (x) => BX + x * S, Q = (y) => BY + y * S;
const NT = {
	tube: [56.1, 74, 108.4, 126.6], colon: 92,					// 管座 Tube1~Tube4、冒号插座的中心
	res: [47, 64.6, 98.7, 117], resColon: [82.5, 85.2],			// 阳极电阻 R1~R4（自己焊）、冒号的 100K
	hdrX: 130.2, hdrY0: 1.8, pitch: 2.54,						// 右端 8 针排针：GND DC5V DATA OE STCP SHCP COLON ON/OFF
	hdr: ["GND", "DC5V", "DATA", "OE", "STCP", "SHCP", "COLON", "ON/OFF"],
	t2: [[1.8, 6.1, "#ea7317", "170V"], [6.1, 10.4, "#8b8f96", "GND"]],				// 2 位端子：HV 170V 输入
	t3: [[16.4, 20.4, "#8b8f96", "GND"], [20.4, 24.4, "#ececee", "SHDN"], [24.4, 28.4, "#ea7317", "12V"]],	// 3 位端子：DC 12V 输出
	tx0: 2.2, tx1: 14.3,
};
function ntdb() {
	let o = "";
	const PAD = "#e2c25b";
	o += '<rect x="' + P(0) + '" y="' + r1(Q(0) + 3) + '" width="' + 140 * S + '" height="' + 30 * S + '" rx="8" fill="#0d2346"/>';
	o += '<rect x="' + P(0) + '" y="' + Q(0) + '" width="' + 140 * S + '" height="' + 30 * S + '" rx="8" fill="#1d4382" stroke="#0b1d3a" stroke-width=".8"/>';
	// 接线端子（按压式）：圆孔是接线口（朝左），方块是按压口
	function term(rows) {
		let t = "";
		rows.forEach((r) => {
			const y0 = Q(r[0]), h = (r[1] - r[0]) * S, side = r[2] === "#ea7317" ? "#9a4a0e" : r[2] === "#ececee" ? "#a1a1aa" : "#52565c";
			t += block(P(NT.tx0), y0, (NT.tx1 - NT.tx0) * S, h, r[2], side, 1.5, 3, "#3f3f46");
			t += '<circle cx="' + r1(P(5.4)) + '" cy="' + r1(y0 + h / 2) + '" r="' + r1(1.35 * S) + '" fill="#111827"/>';
			t += '<rect x="' + r1(P(9.9)) + '" y="' + r1(y0 + h / 2 - 1.3 * S) + '" width="' + r1(2.6 * S) + '" height="' + r1(2.6 * S) + '" rx="1" fill="#3f3f46"/>' +
				'<path d="M' + r1(P(10.2)) + "," + r1(y0 + h / 2 + S) + " L" + r1(P(12.2)) + "," + r1(y0 + h / 2 - S) + '" stroke="#a1a1aa" stroke-width="1.4"/>';
		});
		return t;
	}
	o += term(NT.t2) + term(NT.t3);
	// 丝印：端子名称
	o += txt(P(15.2), Q(3.4), "HV 170V", { size: 7.5, fill: "#e5e7eb", mono: 1 }) + txt(P(15.2), Q(8.7), "GND", { size: 7.5, fill: "#e5e7eb", mono: 1 });
	// 电源开关、两个电解电容、电感、DC 插座、降压芯片
	o += block(P(15.2), Q(10), 3.8 * S, 4.6 * S, "#1f1f1f", "#000", 1.5, 2) + block(P(16.3), Q(11.3), 1.6 * S, 2 * S, "#52525b", "#27272a", .8, 1);
	o += txt(P(15.2), Q(16.3), "ON/OFF", { size: 6.5, fill: "#e5e7eb", mono: 1 });
	[[24.4, 8.9], [24.4, 15.9]].forEach((c) => {
		o += block(P(c[0] - 3.4), Q(c[1] - 3.4), 6.8 * S, 6.8 * S, "#2a2a2a", "#0a0a0a", 3, 2);
		const cx = P(c[0]), cy = Q(c[1]), r = 3 * S;
		o += '<circle cx="' + r1(cx) + '" cy="' + r1(cy + 3) + '" r="' + r1(r) + '" fill="#6b7280"/><circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="#d5d9de" stroke="#9aa1aa" stroke-width=".6"/>' +
			'<path d="M' + r1(cx) + "," + r1(cy - r) + " A" + r1(r) + "," + r1(r) + " 0 0 1 " + r1(cx) + "," + r1(cy + r) + ' Z" fill="#1f2937"/>';
	});
	o += '<path d="M' + r1(P(32.6)) + "," + r1(Q(3)) + " H" + r1(P(39)) + " L" + r1(P(39.9)) + "," + r1(Q(3.9)) + " V" + r1(Q(10.1)) + " L" + r1(P(39)) + "," + r1(Q(11)) +
		" H" + r1(P(32.6)) + " L" + r1(P(31.7)) + "," + r1(Q(10.1)) + " V" + r1(Q(3.9)) + ' Z" fill="#3f3f46" stroke="#1f2937" stroke-width=".8"/>';
	o += block(P(32.4), Q(13.4), 2.4 * S, 1.8 * S, "#1f1f1f", "#000", .5, 1);
	o += block(P(30.5), Q(18), 10 * S, 5.6 * S, "#262626", "#0d0d0d", 1, 2) + block(P(30.8), Q(23.4), 9.4 * S, 6.9 * S, "#c4c8cc", "#8b9096", 1, 2, "#9ca3af");
	o += txt(P(35.5), Q(17.2), "DC 12V", { size: 7.5, fill: "#e5e7eb", mono: 1, anchor: "middle" });
	// 面板开关、面板电源插座的焊盘
	[[16.9, 24.5], [16.9, 28.4], [43.3, 24.5], [43.3, 28.4]].forEach((p) => { o += '<circle cx="' + r1(P(p[0])) + '" cy="' + r1(Q(p[1])) + '" r="4" fill="' + PAD + '" stroke="#a16207" stroke-width=".6"/><circle cx="' + r1(P(p[0])) + '" cy="' + r1(Q(p[1])) + '" r="1.6" fill="#1d4382"/>'; });
	// 5V 输出排针（2×6）和 DOUT（1×4，接第二块 NTDB4）
	function pin(x, y) { return block(P(x - 1.2), Q(y - 1.2), 2.4 * S, 2.4 * S, "#1f2937", "#0b0f14", 1, 1.5) + '<rect x="' + r1(P(x - .4)) + '" y="' + r1(Q(y - .4)) + '" width="' + r1(.8 * S) + '" height="' + r1(.8 * S) + '" fill="' + PAD + '"/>'; }
	for (let k = 0; k < 6; k++) { o += pin(44.9, 1.8 + k * 2.54) + pin(47.44, 1.8 + k * 2.54); if (k < 4) o += pin(49.98, 1.8 + k * 2.54); }
	o += txt(P(46.2), Q(17.4), "DC 5V", { size: 6.5, fill: "#e5e7eb", mono: 1, anchor: "middle" }) + txt(P(50), Q(12.6), "DOUT", { size: 6, fill: "#e5e7eb", mono: 1, anchor: "middle" });
	// 5 片 74HC595（SOIC16）、排阻
	[57.2, 72.8, 88.4, 104, 119.6].forEach((cx) => {
		for (let k = 0; k < 8; k++) {
			const lx = cx - 4.45 + k * 1.27;
			o += '<rect x="' + r1(P(lx - .22)) + '" y="' + r1(Q(1.9)) + '" width="' + r1(.44 * S) + '" height="' + r1(1.3 * S) + '" fill="#c4c8cc"/><rect x="' + r1(P(lx - .22)) + '" y="' + r1(Q(5.8)) + '" width="' + r1(.44 * S) + '" height="' + r1(1.3 * S) + '" fill="#c4c8cc"/>';
		}
		o += block(P(cx - 4.9), Q(3), 9.8 * S, 3 * S, "#262626", "#0d0d0d", 1, 2) + '<circle cx="' + r1(P(cx - 4.2)) + '" cy="' + r1(Q(5.3)) + '" r="1.6" fill="#525252"/>';
		[-4.4, 2.9].forEach((dx) => {
			const x0 = cx + dx - 1.1;
			for (let k = 0; k < 4; k++) o += '<rect x="' + r1(P(x0 + .15 + k * .55)) + '" y="' + r1(Q(9.6)) + '" width="' + r1(.3 * S) + '" height="' + r1(1.6 * S) + '" fill="' + PAD + '"/>';
			o += block(P(x0), Q(9.9), 2.2 * S, 1 * S, "#1f1f1f", "#000", .4, 1);
		});
	});
	// 40 个 A42 三极管（SOT23，两排）
	for (let row = 0; row < 2; row++) for (let k = 0; k < 20; k++) {
		const cx = 51.4 + k * 3.93, cy = row ? 18.3 : 14.5;
		o += '<rect x="' + r1(P(cx - .2)) + '" y="' + r1(Q(cy - 1.5)) + '" width="' + r1(.4 * S) + '" height="' + r1(.8 * S) + '" fill="#c4c8cc"/>' +
			'<rect x="' + r1(P(cx - 1.1)) + '" y="' + r1(Q(cy + .6)) + '" width="' + r1(.4 * S) + '" height="' + r1(.8 * S) + '" fill="#c4c8cc"/><rect x="' + r1(P(cx + .7)) + '" y="' + r1(Q(cy + .6)) + '" width="' + r1(.4 * S) + '" height="' + r1(.8 * S) + '" fill="#c4c8cc"/>';
		o += block(P(cx - 1.4), Q(cy - .8), 2.8 * S, 1.5 * S, "#262626", "#0d0d0d", .5, 1);
	}
	// 右端 8 针排针（接 ESP32）
	NT.hdr.forEach((n, k) => {
		const y = NT.hdrY0 + k * NT.pitch;
		o += pin(NT.hdrX, y) + txt(P(NT.hdrX - 2), Q(y) + 3, n, { size: 6.8, fill: "#e5e7eb", mono: 1, anchor: "end" });
	});
	// 阳极电阻（色环电阻，竖着焊）
	function res(x, col) {
		const cx = P(x), y0 = Q(21.6), y1 = Q(27.4);
		return '<path d="M' + r1(cx) + "," + r1(y0 - 3) + " V" + r1(y1 + 3) + '" stroke="#9ca3af" stroke-width="1.6"/>' + '<circle cx="' + r1(cx) + '" cy="' + r1(y0 - 3) + '" r="2.6" fill="' + PAD + '"/><circle cx="' + r1(cx) + '" cy="' + r1(y1 + 3) + '" r="2.6" fill="' + PAD + '"/>' +
			'<rect x="' + r1(cx - 4) + '" y="' + r1(y0 + 4) + '" width="8" height="' + r1(y1 - y0 - 8) + '" rx="3.5" fill="' + col + '" stroke="#a8875a" stroke-width=".7"/>' +
			["#8b4513", "#111827", "#f97316", "#c9a227"].map((c, i) => '<rect x="' + r1(cx - 4) + '" y="' + r1(y0 + 8 + i * 6 + (i === 3 ? 3 : 0)) + '" width="8" height="2.4" fill="' + c + '"/>').join("");
	}
	NT.res.forEach((x) => { o += res(x, "#e7cf9c"); });
	NT.resColon.forEach((x) => { o += res(x, "#9ec5e8"); });
	// 管座（DF13 2×6，米白色）和冒号插座（1.25mm 3P）
	function conn(cx, w, n2, rows) {
		const x0 = P(cx - w / 2), y0 = Q(rows === 2 ? 23 : 25), h = (rows === 2 ? 5.6 : 3.3) * S;
		let t = "";
		for (let k = 0; k < n2; k++) {
			const lx = cx - (n2 - 1) / 2 * (rows === 2 ? 1.25 : 1.25) + k * 1.25;
			t += '<rect x="' + r1(P(lx - .25)) + '" y="' + r1(Q(rows === 2 ? 21.4 : 23.9)) + '" width="' + r1(.5 * S) + '" height="' + r1(1.8 * S) + '" fill="#c4c8cc"/>';
		}
		t += block(x0, y0, w * S, h, "#efe8d6", "#b9ae93", 1.5, 2.5, "#a39678");
		t += '<rect x="' + r1(x0 + 1.4 * S) + '" y="' + r1(y0 + .9 * S) + '" width="' + r1((w - 2.8) * S) + '" height="' + r1(h - 1.8 * S) + '" rx="2" fill="#d6cdb5"/>';
		for (let r = 0; r < rows; r++) for (let k = 0; k < n2; k++) {
			const lx = cx - (n2 - 1) / 2 * 1.25 + k * 1.25;
			t += '<circle cx="' + r1(P(lx)) + '" cy="' + r1(y0 + (rows === 2 ? (r ? 3.7 : 1.9) : 1.65) * S) + '" r="2" fill="#6b7280"/>';
		}
		return t;
	}
	NT.tube.forEach((x, i) => { o += conn(x, 12, 6, 2) + txt(P(x), Q(22.4) - 6, "Tube" + (i + 1), { size: 8, fill: "#fde68a", mono: 1, anchor: "middle", weight: 700 }); });
	o += conn(NT.colon, 8.8, 3, 1) + txt(P(NT.colon), Q(23.6) - 4, "Colon", { size: 8, fill: "#fde68a", mono: 1, anchor: "middle", weight: 700 });
	o += txt(P(97), Q(12.9), "NTDB4", { size: 9, fill: "#cbd5e1", mono: 1, anchor: "middle", weight: 700 });
	return o;
}

// =============================================================================================
// NCH6300HV 高压模块（0°：输入端子在左、输出端子在右，和图纸一致）
// 模型坐标 (x, y)（mm，原点在板子中心，y 朝上）→ 图上 (HX + (x + 22.5)·S2, HY + (15 − y)·S2)
// =============================================================================================
const S2 = 5.5, HX = 110, HY = 126, HW = 45 * S2, HH = 30 * S2;
const X = (x) => HX + (x + 22.5) * S2, Y = (y) => HY + (15 - y) * S2;
function nch() {
	let o = "";
	function blk(x0, x1, y0, y1, h, top, side, rx, stroke) {
		const px = Math.min(X(x0), X(x1)), py = Math.min(Y(y0), Y(y1)), w = Math.abs(x1 - x0) * S2, hh = Math.abs(y1 - y0) * S2, dz = Math.max(1, Math.min(4, h * .5));
		return '<rect x="' + r1(px) + '" y="' + r1(py + dz) + '" width="' + r1(w) + '" height="' + r1(hh) + '" rx="' + (rx || .6) + '" fill="' + side + '"/>' +
			'<rect x="' + r1(px) + '" y="' + r1(py) + '" width="' + r1(w) + '" height="' + r1(hh) + '" rx="' + (rx || .6) + '" fill="' + top + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width=".6"' : "") + "/>";
	}
	function smd(cx, cy, vert, cap) {
		const L = .8, Wd = .45, body = cap ? "#b8916a" : "#1c1c1c", bs = cap ? "#8a6a4a" : "#000";
		return vert ? blk(cx - Wd, cx + Wd, cy - L, cy + L, .5, "#d1d5db", "#8b9096") + blk(cx - Wd, cx + Wd, cy - .5, cy + .5, .5, body, bs)
			: blk(cx - L, cx + L, cy - Wd, cy + Wd, .5, "#d1d5db", "#8b9096") + blk(cx - .5, cx + .5, cy - Wd, cy + Wd, .5, body, bs);
	}
	function capBase(x0, x1, y0, y1, ch, chamferTop) {		// chamferTop：切角在模型的上边（y 大的一边）
		const c0 = ch * S2, l = X(x0), r = X(x1), tp = Y(y1), bt = Y(y0);
		const pth = (dy) => chamferTop ? "M" + r1(l + c0) + "," + r1(tp + dy) + " H" + r1(r - c0) + " L" + r1(r) + "," + r1(tp + c0 + dy) + " V" + r1(bt + dy) + " H" + r1(l) + " V" + r1(tp + c0 + dy) + " Z"
			: "M" + r1(l) + "," + r1(tp + dy) + " H" + r1(r) + " V" + r1(bt - c0 + dy) + " L" + r1(r - c0) + "," + r1(bt + dy) + " H" + r1(l + c0) + " L" + r1(l) + "," + r1(bt - c0 + dy) + " Z";
		return '<path d="' + pth(1.5) + '" fill="#0a0a0a"/><path d="' + pth(0) + '" fill="#2a2a2a" stroke="#111" stroke-width=".5"/>';
	}
	function canTop(cx, cy, d, minusDown) {
		const r = d / 2 * S2, x0 = X(cx), y0 = Y(cy);
		let t = '<circle cx="' + r1(x0) + '" cy="' + r1(y0 + 4) + '" r="' + r1(r) + '" fill="#6b7280"/><circle cx="' + r1(x0) + '" cy="' + r1(y0) + '" r="' + r1(r) + '" fill="#d5d9de" stroke="#9aa1aa" stroke-width=".6"/>';
		if (minusDown) t += '<path d="M' + r1(x0 - r) + "," + r1(y0) + " A" + r1(r) + "," + r1(r) + " 0 0 0 " + r1(x0 + r) + "," + r1(y0) + ' Z" fill="#1f2937"/>';
		return t + '<circle cx="' + r1(x0) + '" cy="' + r1(y0) + '" r="' + r1(r - 1.6) + '" fill="none" stroke="#b4bac1" stroke-width=".8"/>';
	}
	o += '<rect x="' + HX + '" y="' + r1(HY + 3) + '" width="' + HW + '" height="' + HH + '" rx="8" fill="#0d2346"/>';
	o += '<rect x="' + HX + '" y="' + HY + '" width="' + HW + '" height="' + HH + '" rx="8" fill="#1d4382" stroke="#0b1d3a" stroke-width=".8"/>';
	for (let q = 0; q < 5; q++) {
		const p = -5.08 + q * 2.54;
		o += blk(p - .45, p + .45, 10.15, 14.2, .4, "#e5e7eb", "#9aa0a8", .3, "#6b7280");
		if (q !== 2) o += blk(p - .45, p + .45, -7.7, -4.85, .4, "#e5e7eb", "#9aa0a8", .3, "#6b7280");
	}
	o += blk(-7.5, 7.5, -4.85, 10.15, 6, "#b9bcc2", "#7d828a", .8, "#6b7280") + blk(-5.6, 5.6, -2.6, 8.4, 5, "#1a1a1a", "#0a0a0a", .4);
	let wl = "";
	for (let q = 0; q < 22; q++) { const wx = X(-4.6) + q * (9.2 * S2 / 21); wl += "M" + r1(wx) + "," + r1(Y(7.6)) + " V" + r1(Y(-1.8)); }
	o += '<path d="' + wl + '" stroke="#6b7280" stroke-width=".55"/>';
	o += blk(-5.6, 5.6, 7.7, 8.4, 5, "#4b5563", "#1f2937", .2) + blk(-5.6, 5.6, -2.6, -1.9, 5, "#4b5563", "#1f2937", .2);
	o += blk(-2.98, 3.02, -9.74, -4.74, 1, "#3f3f46", "#18181b", .5) + blk(-2.5, 2.5, -4.74, -4.2, .3, "#d1d5db", "#8b9096", .2);
	o += capBase(-21.04, -12.74, -7.45, 1.65, 1.2, true) + canTop(-16.89, -2.9, 7.6, true);
	o += blk(-11.76, -8.56, -3.39, 1.11, 1.2, "#8a5a2b", "#5c3b1c", .5) + blk(-11.76, -8.56, .5, 1.11, 1.2, "#d1d5db", "#8b9096", .3) + blk(-11.76, -8.56, -3.39, -2.8, 1.2, "#d1d5db", "#8b9096", .3);
	o += capBase(8.06, 21.66, -11.39, 3.01, 1.6, false) + canTop(14.86, -4.19, 12.4, false);
	o += '<rect x="' + r1(X(12.9)) + '" y="' + r1(Y(-7.6)) + '" width="' + r1(3.9 * S2) + '" height="' + r1(1.6 * S2) + '" rx="1" fill="#1f2937"/>';
	for (let q = 0; q < 4; q++) { const ly = -12.4 + q * .65; o += blk(-14.57, -8.29, ly - .14, ly + .14, .2, "#d1d5db", "#8b9096", .1); }
	o += blk(-13.63, -9.23, -12.91, -9.91, .9, "#1f1f1f", "#000", .4);
	o += blk(-11.0, -9.8, -8.82, -5.92, .2, "#d1d5db", "#8b9096", .2) + blk(-11.6, -9.2, -8.2, -6.5, .9, "#1f1f1f", "#000", .3);
	o += blk(-21.6, -19.4, -13.91, -11.41, .2, "#d1d5db", "#8b9096", .2) + blk(-22.01, -19.01, -13.3, -12.0, .9, "#1f1f1f", "#000", .3);
	o += blk(6.33, 7.13, 2.65, 6.35, .3, "#d1d5db", "#8b9096", .2) + blk(5.93, 7.53, 3.3, 5.7, .9, "#1f1f1f", "#000", .3) + blk(5.93, 7.53, 5.1, 5.5, .9, "#9ca3af", "#6b7280", .1);
	o += blk(-2.41, 2.41, -14.48, -10.54, 3, "#f1f2f4", "#a7abb2", .6, "#9ca3af");
	o += '<circle cx="' + r1(X(-1.1)) + '" cy="' + r1(Y(-12.7)) + '" r="' + r1(1.15 * S2) + '" fill="#fff" stroke="#4b5563" stroke-width=".9"/><path d="M' + r1(X(-1.1)) + "," + r1(Y(-11.7)) + " V" + r1(Y(-13.7)) + '" stroke="#374151" stroke-width="1.4"/>';
	[[-17.22, -9.27, 0], [4.8, -10.92, 0], [-20.45, -9.02, 1], [8.89, -12.18, 0], [-17.22, -13.97, 0], [8.89, -13.97, 0], [4.8, -12.44, 0], [-5.16, -10.92, 0]].forEach((r) => { o += smd(r[0], r[1], r[2], false); });
	[[4.8, -13.95, 0], [-5.16, -12.44, 0], [-17.22, -12.4, 0], [-17.22, -10.84, 0], [-7.62, -7.37, 1]].forEach((r) => { o += smd(r[0], r[1], r[2], true); });
	function termPos(x0, x1, y0, y1, col, holeLeft) {
		let t = blk(x0, x1, y0, y1, 4, col, col === "#ea7317" ? "#9a4a0e" : col === "#ececee" ? "#a1a1aa" : "#52565c", .5, "#3f3f46");
		const hx = holeLeft ? x0 + 1.9 : x1 - 1.9, bx = holeLeft ? x1 - 3.4 : x0 + 3.4, yc = (y0 + y1) / 2;
		t += '<circle cx="' + r1(X(hx)) + '" cy="' + r1(Y(yc)) + '" r="' + r1(1.25 * S2) + '" fill="#111827"/>';
		t += '<rect x="' + r1(X(bx - 1.3)) + '" y="' + r1(Y(yc + 1.3)) + '" width="' + r1(2.6 * S2) + '" height="' + r1(2.6 * S2) + '" rx=".8" fill="#3f3f46"/>' +
			'<path d="M' + r1(X(bx - 1)) + "," + r1(Y(yc + 1)) + " L" + r1(X(bx + 1)) + "," + r1(Y(yc - 1)) + '" stroke="#a1a1aa" stroke-width="1.2"/>';
		return t;
	}
	o += blk(-20.1, -8.1, 13.25, 14.76, 4, "#8b8f96", "#4b5563", .5);
	o += termPos(-20.1, -8.1, 9.75, 13.25, "#8b8f96", true) + termPos(-20.1, -8.1, 6.25, 9.75, "#ececee", true) + termPos(-20.1, -8.1, 2.75, 6.25, "#ea7317", true);
	o += termPos(8.1, 20.1, 9.75, 13.25, "#8b8f96", false) + termPos(8.1, 20.1, 6.25, 9.75, "#ea7317", false) + blk(8.1, 20.1, 4.75, 6.25, 4, "#ea7317", "#9a4a0e", .5);
	return o;
}

// =============================================================================================
// 组装
// =============================================================================================
// ---- NCH6300HV ↔ NTDB4：同色端子对接 ----
const C = { hv: "#dc2626", gnd: "#111827", shdn: "#b4b9c1", v12: "#ea580c", v5: "#dc2626", data: "#2563eb", clock: "#eab308", latch: "#16a34a", oe: "#9333ea", colon: "#f97316", tube: "#2563eb" };
const ntIn = (mm) => [P(NT.tx0), Q(mm)];				// NTDB4 端子接线口（朝左）
// 输出端子（右侧，朝右）：HV → 170V，GND → GND
const nOut = { gnd: [X(20.1), Y(11.5)], hv: [X(20.1), Y(8)] };
const t170 = ntIn(3.95), t2g = ntIn(8.25), t3g = ntIn(18.4), t3s = ntIn(22.4), t3v = ntIn(26.4);
wire([nOut.hv, [nOut.hv[0] + 30, nOut.hv[1]], [t170[0] - 34, t170[1]], t170], C.hv, 4, 16);
wire([nOut.gnd, [nOut.gnd[0] + 18, nOut.gnd[1]], [t2g[0] - 22, t2g[1]], t2g], C.gnd, 4, 16);
// 输入端子（左侧，朝左）：绕到模块下方，再接到 NTDB4 的 3 位端子
const nIn = { gnd: [X(-20.1), Y(11.5)], shdn: [X(-20.1), Y(8)], vin: [X(-20.1), Y(4.5)] };
[["vin", t3v, C.v12, 0], ["shdn", t3s, C.shdn, 1], ["gnd", t3g, C.gnd, 2]].forEach((w) => {
	const s = nIn[w[0]], k = w[3], lx = HX - 22 - k * 11, ly = HY + HH + 22 + k * 12, vx = P(NT.tx0) - 44 + k * 11;
	wire([s, [lx, s[1]], [lx, ly], [vx, ly], [vx, w[1][1]], w[1]], w[2], 4, 14);
});
[nOut.hv, nOut.gnd, nIn.gnd, nIn.shdn, nIn.vin, t170, t2g, t3g, t3s, t3v].forEach((p) => ends.push(dot(p[0], p[1])));

// ---- ESP32 开发板 ----
const PX = 8.661, EX = 1470, EY = 64, EW = 25.527 * PX, EH = 70.057 * PX;
const pinXY = (g) => { const p = WOKWI_PINS[g]; return [EX + p[0] * PX, EY + p[1] * PX]; };
const board = '<g transform="translate(' + EX + " " + EY + ") scale(" + r1(PX / 2.8347 * 1000) / 1000 + ')">' + WOKWI_ART + "</g>";
// NTDB4 排针 → ESP32：GND DC5V DATA OE STCP SHCP COLON ON/OFF
const hp = (k) => [P(NT.hdrX), Q(NT.hdrY0 + k * NT.pitch)];
const used = {};
function link(k, g, color, lane) {
	const s = hp(k), e = pinXY(g), xv = P(NT.hdrX) + 30 + lane * 10;
	used[g] = color;
	if (e[0] < EX + 40) {			// 左边一排：从排针往右，下到同一高度，接到引脚
		wire([s, [xv, s[1]], [xv, e[1]], [e[0] - 6, e[1]]], color, 3.6, 12);
		dupont(e[0] - 6, e[1], 1);
	} else {						// 右边一排（GPIO1、G）：从开发板上方绕过去
		const ty = EY - 14 - lane * 2;
		wire([s, [xv, s[1]], [xv, ty], [e[0] + 26, ty], [e[0] + 26, e[1]], [e[0] + 6, e[1]]], color, 3.6, 12);
		dupont(e[0] + 6, e[1], -1);
	}
	ends.push(dot(s[0], s[1]));
}
link(0, "GND.2", C.gnd, 8);			// GND 接开发板右上角的 G（从上方走，不和信号线交叉）
link(7, "1", C.shdn, 7);			// ON/OFF → GPIO1（高压开关）
link(2, "10", C.data, 5);			// DATA → GPIO10
link(3, "9", C.oe, 6);				// OE → GPIO9
link(4, "11", C.latch, 4);			// STCP → GPIO11
link(5, "12", C.clock, 3);			// SHCP → GPIO12
link(6, "14", C.colon, 2);			// COLON → GPIO14
link(1, "5V", C.v5, 0);				// DC5V → 5V（NTDB4 给开发板供电）
const boardRings = Object.keys(used).map((g) => { const p = pinXY(g); return '<circle cx="' + r1(p[0]) + '" cy="' + r1(p[1]) + '" r="9" fill="none" stroke="' + used[g] + '" stroke-width="2.5"/>'; }).join("");

// ---- 辉光管和冒号（在 NTDB4 下方，排线从管座接到管子底部） ----
const sc = 1.2, TY = 440, digits = [1, 2, 3, 4], baseY = TY + NX.boardTop * sc;
let tubes = "";
NT.tube.forEach((x, i) => {
	const cx = P(x), cy0 = Q(28.6) + 2;
	// 排线：10 根阴极（蓝）+ 1 根阳极（红），从管座往右下走，绕到管子底部
	const side = cx + 40;
	wire([[cx + 6, cy0], [side, cy0 + 26], [side, baseY + 24], [cx + 2, baseY + 24], [cx + 2, baseY + 2]], C.tube, 7, 12);
	wire([[cx - 3, cy0], [side - 9, cy0 + 26], [side - 9, baseY + 15], [cx - 7, baseY + 15], [cx - 7, baseY + 2]], C.hv, 2.6, 10);
	tubes += '<g transform="translate(' + r1(cx - 34 * sc) + " " + TY + ") scale(" + sc + ')">' + nxDigit(34, digits[i]) + "</g>";
});
{	// 冒号：2 根阳极（红）+ 1 根公共阴极（蓝）
	const cx = P(NT.colon), cy0 = Q(28.3) + 2, side = cx + 26;
	wire([[cx + 3, cy0], [side, cy0 + 22], [side, baseY + 22], [cx + 2, baseY + 22], [cx + 2, baseY + 2]], C.tube, 3.4, 10);
	wire([[cx - 3, cy0], [side - 8, cy0 + 22], [side - 8, baseY + 13], [cx - 4, baseY + 13], [cx - 4, baseY + 2]], C.hv, 2.6, 10);
	tubes += '<g transform="translate(' + r1(cx - 10 * sc) + " " + TY + ") scale(" + sc + ')">' + nxColon(10) + "</g>";
}
const tubeCap = L.cap;
let caps = "";
NT.tube.forEach((x, i) => { caps += txt(P(x), baseY + 50, tubeCap[i][0], { anchor: "middle", size: 12, weight: 700, mono: 1 }) + txt(P(x), baseY + 66, tubeCap[i][1], { anchor: "middle", size: 11, fill: "#475569" }); });
caps += txt(P(NT.colon), baseY + 50, "Colon", { anchor: "middle", size: 12, weight: 700, mono: 1 }) + txt(P(NT.colon), baseY + 66, L.colon, { anchor: "middle", size: 11, fill: "#475569" });

// ---- 12V 电源适配器：放在下方，左边和 NTDB4 的左边缘对齐 ----
const jx = P(35.5), jy = Q(30.2), AX = BX, AY = baseY + 26, AW = 150, AH = 64;
wire([[jx, jy + 12], [jx, AY + AH / 2], [AX + AW, AY + AH / 2]], "#1f2937", 6, 30);
let adp = block(jx - 8, jy, 16, 14, "#4b5563", "#1f2937", 2, 2) + block(jx - 5, jy + 13, 10, 10, "#111827", "#000", 2, 1);
adp += block(AX, AY, AW, AH, "#262626", "#0d0d0d", 8, 4) + txt(AX + AW / 2, AY + 28, L.adapter, { anchor: "middle", size: 12, fill: "#f8fafc", weight: 700 }) +
	txt(AX + AW / 2, AY + 46, "≥ 1A · 5.5×2.1mm", { anchor: "middle", size: 10.5, fill: "#cbd5e1", mono: 1 });

// ---- 标注 ----
const labels = [
	txt(HX + HW / 2, HY - 12, L.nch, { anchor: "middle", size: 13, weight: 700 }),
	txt(P(70), BY - 14, L.ntdb, { anchor: "middle", size: 13, weight: 700 }),
	txt(EX + EW / 2, EY + EH + 26, L.esp, { anchor: "middle", size: 12, weight: 600, fill: "#374151" }),
	txt(X(20.1) + 8, Y(11.5) - 6, "GND", { size: 9.5, mono: 1, fill: "#374151" }), txt(X(20.1) + 8, Y(8) + 14, "HV", { size: 9.5, mono: 1, fill: C.hv, weight: 700 }),
	txt(HX - 50, Y(11.5) + 3.5, "GND", { size: 9.5, mono: 1, anchor: "end", fill: "#374151" }), txt(HX - 50, Y(8) + 3.5, "SHDN", { size: 9.5, mono: 1, anchor: "end", fill: "#374151" }),
	txt(HX - 50, Y(4.5) + 3.5, "VIN", { size: 9.5, mono: 1, anchor: "end", fill: C.v12, weight: 700 }),
	mark(1, AX - 18, AY + AH / 2), mark(2, HX + HW + 30, HY - 16), mark(3, P(NT.hdrX) + 40, BY - 16), mark(4, P(NT.tube[0]) - 40, TY + 20), mark(5, P(NT.colon) - 26, TY + 20),
	mark(6, P(NT.res[0]) - 6, Q(30) + 22),
];

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" font-family="Inter,-apple-system,Segoe UI,Roboto,&quot;PingFang SC&quot;,&quot;Microsoft YaHei&quot;,sans-serif">' +
	"<defs>" + NX_DEFS + "</defs>" + '<rect width="' + W + '" height="' + H + '" fill="#e8eaee"/>' +
	board + boardRings + nch() + ntdb() + wires.join("") + tubes + adp + ends.join("") + caps + labels.join("") + "</svg>";
const OUT = path.resolve(__dirname, "../assets/img/" + (LANG === "en" ? "system_en.svg" : "system.svg"));
fs.writeFileSync(OUT, svg);
console.log("写入 " + OUT + "（" + Math.round(svg.length / 1024) + " KB）");
