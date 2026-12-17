/* Размеры и допустимые варианты окна для формы калькулятора и 3D-модели. Цена считается на сервере (/calc/api.php). */
(function (root) {
	'use strict';
	var OSV = 70, EURO = 78, D_TIMBER = 15, MIN_BLANK = 200, MIN_SASH_HEIGHT = 240, MIN_DOOR_HEIGHT = 1650;
	var MATERIALS = ['Сосна сращенная', 'Сосна цельноламельная', 'Лиственница сращенная', 'Лиственница цельноламельная', 'Дуб цельноламельный', 'Липа'];
	var MATERIALS_BY_TYPE = {
		78: ['Сосна сращенная', 'Сосна цельноламельная', 'Лиственница сращенная', 'Лиственница цельноламельная', 'Дуб цельноламельный'],
		70: ['Сосна сращенная', 'Липа']
	};
	var HANDLE_COLORS = ['Белый', 'Коричневый', 'Бронза', 'Серебро', 'Титан', 'Шампань'];
	var HANDLE_TYPES = ['Нет', 'Есть', 'С обратной стороны', 'С двух сторон', 'Нажимной гарнитур', 'Нажимной гарнитур от личинки', 'Замок с личинкой'];
	var SASH_TYPES = ['Глухая', 'Поворотная', 'Поворотно-откидная', 'Откидная', 'С форточкой', 'Форточка/Глухая', 'Портальная', 'Штульповая', 'Балконная дверь', 'Балконная дверь штульповая', 'Входная дверь', 'Входная дверь штульповая'];
	var BEADS = ['Софтлайн', 'Рим', 'Венеция', 'Калевка'];
	var DOOR_UPS = ['Стеклопакет', 'Сэндвич', 'Имитация филенки', 'Филенка'], DOOR_DOWNS = ['Стеклопакет', 'Сэндвич', 'Имитация филенки', 'Филенка', 'Заполнение брусом'];
	function isDoor(t) { return t > 7; }
	var HINGE_TYPES = ['MACO', 'Скрытые', 'Усиленные', 'ВАКА'];
	function hingeTypes(T, types) { return types.some(isDoor) ? (T === EURO ? [0, 2, 3] : [0, 2]) : [0]; }
	function hingeColors(hg, portal) { var C = HANDLE_COLORS; return portal ? C.slice(0, 2) : (hg === 2 ? C.slice(0, 2) : (hg === 3 ? C.slice(0, 4) : C.slice(0, 5))); }
	function handleTypes(types) { return types.some(isDoor) ? [0, 1, 2, 3, 4, 6] : (types.indexOf(6) >= 0 ? [0, 1, 2, 3, 6] : [0, 1, 2, 3]); }
	function rnd(x) {
		var f = Math.floor(x), d = x - f;
		if (Math.abs(d - 0.5) < 1e-9) return (f % 2 === 0) ? f : f + 1;
		return Math.round(x);
	}
	function glassOptions(timber, tOut, tIn, ft) {
		tOut = tOut || 4; tIn = tIn || 4;
		var k = ['', 'Ar', 'TSS', 'TSS Ar'];
		function one(f) { return k.map(function (x) { return '-' + f + x + '-'; }); }
		function two(a, m, b) { return k.map(function (x) { return '-' + a + x + '-' + m + '-' + b + x + '-'; }); }
		if (timber === EURO) {
			if (tIn > 6 && tOut > 6) return one(40 - tOut - tIn);
			if (tIn > 4 && tOut > 4) return two(18 - tOut, 6, 16 - tIn);
			return two(18 - tOut, 4, 18 - tIn);
		}
		if ((ft == null ? 3 : ft) > 4 || tIn > 4 || tOut > 4) return one(28 - tOut - tIn);
		return one(28 - tOut - tIn).concat(two(12 - tOut, 4, 12 - tIn).slice(0, 2));
	}
	function glassThick(list, code) { var r = list.filter(function (x) { return x[0] === code; })[0]; return r ? r[3] : 0; }
	function glassList(list, big) { return list.filter(function (x) { return x[3] >= (big || 4); }).map(function (x) { return x[0]; }); }
	function bigGlass(sqrMax) { return sqrMax < 2.2 ? 4 : (sqrMax < 4.8 ? 6 : (sqrMax < 8 ? 8 : 10)); }
	function allowedConfigs(timber, width) {
		if (width < MIN_BLANK * 2 + timber * 3) return 1;
		if (width < MIN_BLANK * 3 + timber * 4) return 2;
		if (width < MIN_BLANK * 4 + timber * 5) return 3;
		return 4;
	}
	function sashCheck(h, w) {
		if (h < MIN_SASH_HEIGHT || w < MIN_SASH_HEIGHT) return false;
		if (h < 700 && w < 700) return true;
		return (h < 871 && w < h * 1.58 - 74) || (h > 870 && h < 1801 && w < 1300) || (h > 1800 && h < 2500 && w < 2108 - h * 0.45);
	}
	function tooSmall(h, w) { return h < MIN_SASH_HEIGHT || w < MIN_SASH_HEIGHT; }
	function typeOk(T, DH, sw, i, t) {
		var w = sw[i];
		if (t === 1 || t === 2) return sashCheck(DH, w);
		if (t === 3) return sashCheck(w, DH);
		if (t === 7) return sashCheck(DH, w) && [i - 1, i + 1].some(function (j) { return j >= 0 && j < sw.length && sashCheck(DH, sw[j]); });
		if (t === 4 || t === 5) return sashCheck((DH - impFort(T)) / 2, w);
		if (t === 6) return sashCheck(DH, w) && DH > 840 && DH < 2450 && w > 620 && w < 1650 && DH / w < 2.5;
		if (t > 7) return sashCheck(DH, w) && DH > MIN_DOOR_HEIGHT && (t === 8 || t === 10 || sw.length > 1);
		return true;
	}
	function doorOptions(T, DH, t) {
		var ex = t > 9 ? D_TIMBER * 4 : 0, dsh = T > OSV ? 67 : 82, mx = DH + dsh - T * 2 - ex, max = Math.floor(mx / 50) * 50, list = [], h;
		if (max > MIN_BLANK) { for (h = MIN_BLANK; h <= max; h += 50) list.push(h); if (mx > max) list.push(mx); }
		function fix(v) { var x = Math.round(+v) || 0; if (x < MIN_BLANK) x = MIN_BLANK; if (x > mx - 55) x = mx; return x; }
		return { heights: list, def: fix(rnd((DH + dsh - T * 3 - ex) * 0.62 / 10) * 10), fix: fix, solid: function (v) { return v > DH + dsh - T * 3 - ex - MIN_BLANK; } };
	}
	function impFort(T) { return T + D_TIMBER * (T === EURO ? 1 : 2); }
	function fortOptions(T, DH, t, w) {
		var IF = impFort(T), dh = DH - IF, low = t === 4 ? MIN_SASH_HEIGHT : MIN_BLANK, hh;
		var ck = function (h) { return sashCheck(h, w) && (t !== 4 || sashCheck(dh - h, w)); };
		var min = Math.ceil(MIN_SASH_HEIGHT / 100) * 100, max = Math.floor((dh - low) / 50) * 50, list = [];
		if (max > min) for (hh = min; hh <= max; hh += 50) list.push(hh);
		if (max > min && dh - low > max) list.push(dh - low);
		list = list.filter(ck);
		for (hh = dh - low; hh >= MIN_SASH_HEIGHT; hh--) if (ck(hh)) { if (list.indexOf(hh) < 0) list.push(hh); break; }
		list.sort(function (a, b) { return a - b; });
		function fix(v) {
			var h = Math.max(Math.round(+v) || 0, MIN_SASH_HEIGHT), mid = rnd(dh / 2), k;
			if (dh - h < low) h = dh - low;
			if (!ck(h)) {
				var found = false;
				if (h >= mid) { for (k = h; k >= MIN_SASH_HEIGHT; k--) if (ck(k)) { h = k; found = true; break; } }
				else { for (k = h; k <= mid; k++) if (ck(k)) { h = k; found = true; break; } }
				if (!found) h = mid;
			}
			return h;
		}
		return { ok: sashCheck(dh / 2, w), heights: list, def: fix(rnd((DH + (T > OSV ? 67 : 82) - T * 3) * 0.38 / 10) * 10), fix: fix, imp: IF };
	}
	function calc(o, P) {
		var T = o.type, euro = T === EURO, TH = euro ? 78 : 60;
		var W = o.width | 0, H = o.height | 0, cfg = o.sashes.length;
		var st = [0], dir = [false];
		for (var s = 0; s < cfg; s++) { st.push(o.sashes[s].type); dir.push(o.sashes[s].type === 3 ? true : !!o.sashes[s].left); }
		st.push(0); dir.push(false);
		var fan = o.fan && o.fan.type ? o.fan.type | 0 : 0, fanOpen = fan === 2 || fan === 4;
		var blankDown = st.slice(1, cfg + 1).every(function (t) { return t === 0; }), portal = st.indexOf(6) >= 0;
		var imp0 = fan ? T + D_TIMBER * ((fanOpen ? 1 : 0) * (blankDown ? (euro ? 0 : 1) : (euro ? 1 : 3)) + (portal ? 2 : 0)) : 0;
		var h0 = fan ? (o.fan.height | 0) : 0;
		var Yc = fan ? T + h0 + imp0 / 2 : 0;
		var HL = H - Yc;
		var imp = [0, 0, 0, 0, 0];
		for (var i = 1; i <= cfg - 1; i++) {
			var a = st[i], b = st[i + 1];
			var v = T + D_TIMBER * ((a + b) === 0 ? 0 : 1) * (a * b === 0 ? (dir[i + 1] ? 1 : (!dir[i] ? ((a === 0 || a === 3 || a === 6) ? 0 : 1) : 0)) : 2);
			if (fan === 4 && v < T + D_TIMBER * (euro ? 1 : 2)) v = T + D_TIMBER * (euro ? 1 : 2);
			if ((a === 6 && b === 6) || (o.sashes[i - 1].stulp && dir[i]) || (o.sashes[i].stulp && !dir[i + 1])) v = 56;
			if (!dir[i] && dir[i + 1] && b !== 0 && b !== 3 && a !== 0 && a !== 3) v += D_TIMBER * (euro ? 1 : 2);
			if (!euro && b !== 0 && b !== 3 && a !== 0 && a !== 3 && dir[i] === dir[i + 1]) v += D_TIMBER;
			if ((o.hingeType | 0) > 1 && !dir[i]) v += D_TIMBER;
			imp[i] = v;
		}
		if (cfg === 3 && euro && imp[1] !== imp[2] && imp[1] !== 56 && imp[2] !== 56) { imp[1] = Math.max(imp[1], imp[2]); imp[2] = imp[1]; }
		var ig = imp;
		var sw = [0, 0, 0, 0, 0];
		sw[1] = Math.trunc((W - T * 2 - ig[1] - ig[2] - ig[3]) / cfg);
		if (cfg === 2) sw[2] = sw[1];
		if (cfg === 3) { sw[3] = sw[1]; sw[2] = sw[1]; }
		if (cfg === 4) { sw[4] = sw[1]; sw[3] = sw[1]; sw[2] = sw[1]; }
		var custom = false, u = o.sashWidths;
		if (cfg > 1 && u && u.length === cfg) {
			var cw = sw.slice();
			for (var k = 1; k <= cfg; k++) if (k !== 2) cw[k] = Math.max(MIN_BLANK, +u[k - 1] | 0);
			cw[2] = W - T * 2 - ig[1] - ig[2] - ig[3] - cw[1] - cw[3] - cw[4];
			if (cw[2] >= MIN_BLANK) { sw = cw; custom = true; }
		}
		var DH = H - T * 2 - imp0 - h0, IF = impFort(T), fortH = [0], fUp = [0], fDn = [0];
		for (i = 1; i <= cfg; i++) {
			var fo4 = st[i] === 4 || st[i] === 5 ? fortOptions(T, DH, st[i], sw[i]) : null, fh4 = fo4 ? fo4.fix(o.sashes[i - 1].h || fo4.def) : 0, yf = T + h0 + imp0 + fh4 + IF / 2;
			fortH.push(fh4); fUp.push(fo4 ? yf - Yc : 0); fDn.push(fo4 ? H - yf : 0);
		}
		var doorH = [0], dUp = [0], dDn = [0], DD = o.doorDown == null ? 1 : o.doorDown | 0;
		for (i = 1; i <= cfg; i++) {
			var dO = isDoor(st[i]) ? doorOptions(T, DH, st[i]) : null, dh8 = dO ? dO.fix(o.sashes[i - 1].h || dO.def) : 0, yd = T + h0 + imp0 + dh8 + IF / 2;
			if (dO && dO.solid(dh8)) DD = 4;
			doorH.push(dh8); dUp.push(dO ? yd - Yc : 0); dDn.push(dO ? H - yd : 0);
		}
		function impX(k) {
			if (k <= 0) return 0;
			if (k >= cfg) return W;
			var x = T;
			for (var j = 1; j < k; j++) x += sw[j] + ig[j];
			return x + sw[k] + ig[k] / 2;
		}
		var FT = o.falseType == null ? 3 : o.falseType | 0, GR = (P.grilling || [])[FT], FH = GR ? +GR[euro ? 3 : 4] : 0; if (o.alum && euro && FH === 56) FH = 48; /* с накладками узкий импост — 48 мм */
		var nH = Math.max(1, o.falseHor | 0), nV = Math.max(1, o.falseVert | 0), nFH = Math.max(1, o.falseFanHor | 0), nFV = Math.max(1, o.falseFanVert | 0);
		var blankExist = false; for (i = 1; i <= cfg; i++) if (st[i] === 0 || st[i] === 5) blankExist = true;
		var stepBad = function (s) { return (FH > 40 && s < MIN_BLANK) || (FH <= 40 && s < MIN_BLANK / 2); };
		var xOff = function (k) { var x = 0; for (var m = 1; m < k; m++) x += sw[m] + ig[m]; return x; };
		var FFan = [null], FSash = [null];
		for (var fk = 1; fk <= cfg; fk++) {
			var ys = [], xs = [], sF, dF, jF, A, t = st[fk], r0 = 0, r1 = 0;
			sF = (h0 - (fanOpen ? T * 2 - (euro ? 67 : 82) : 0) + FH) / nFH;
			if (!stepBad(sF - FH)) { dF = T - FH / 2 + (fanOpen ? T - 41 : 0); for (jF = 1; jF < nFH; jF++) ys.push(dF + sF * jF); }
			A = (fan > 2 || (fan > 0 && st[1] > 0 && cfg === 1)) && nFV === nV;
			sF = A ? (sw[fk] - (t === 0 ? 0 : T * 2 - 82) + FH) / nV : ((fan < 3 ? W - T * 2 : sw[fk]) - (fanOpen && !blankDown ? T * 2 - 82 : 0) + FH) / nFV;
			if (!stepBad(sF - FH)) { dF = T - FH / 2 + (A ? (t === 0 ? 0 : T - 41) : (fanOpen && !blankDown ? T - 41 : 0)) + xOff(fk); if (fan > 2 || fk === 1) for (jF = 1; jF < nFV; jF++) xs.push(dF + sF * jF); }
			FFan.push({ ys: ys, xs: xs });
			ys = []; xs = [];
			sF = (DH - (blankExist ? (blankDown || !euro ? 0 : 18) : T * 2 - (euro ? 67 : 82)) + FH) / nH;
			if (!stepBad(sF - FH - (t > 0 ? T - (euro ? 26 : 41) : 0))) {
				dF = T + h0 + imp0 - FH / 2 + (blankExist ? 0 : T - 41);
				if (t === 3 || t === 4 || t > 7) { r0 = T + h0 + imp0 + (t === 4 ? fortH[fk] : (t > 7 ? doorH[fk] : 0)) + (t === 3 || t === 4 ? (euro ? 26 : 41) - T : T + (t > 9 ? 30 : 0) - 41) - MIN_BLANK / (FH > 40 ? 1 : 2) - FH / 2; r1 = r0 + (t > 7 ? T : T * 3 - 41 - (euro ? 26 : 41 - 60)) + MIN_BLANK * (FH > 40 ? 2 : 1) + FH; }
				for (jF = 1; jF < nH; jF++) { var yF = dF + sF * jF; if (yF < r0 || yF > r1) ys.push(yF); }
			}
			sF = (sw[fk] - (t === 0 ? 0 : T * 2 - 82) + FH) / nV;
			if (!stepBad(sF - FH)) { dF = T - FH / 2 + (t === 0 ? 0 : T - 41) + xOff(fk); for (jF = 1; jF < nV; jF++) xs.push(dF + sF * jF); }
			FSash.push({ ys: ys, xs: xs });
		}
		var cells = [];
		for (i = 1; i <= cfg; i++) cells.push(impX(i) - impX(i - 1));
		var SqrMax = 0;
		function fill(w1, h1, part) { if (!(part === 2 && DD !== 0)) SqrMax = Math.max(SqrMax, w1 * h1 / 1e6); }
		function fillF(x0, x1, y0, y1, F, part) {
			if (!(FH > 30)) return fill(x1 - x0, y1 - y0, part);
			var ys = F.ys.concat([0]), xs = F.xs, h2 = Math.max(FH - 78, 0) / 2, xa = function (k) { return k >= 1 && k <= xs.length ? xs[k - 1] : 0; };
			for (var j = 1; j <= ys.length; j++) {
				var yv = ys[j - 1], yA = j === 1 ? -100 : ys[j - 2] + h2, yB = yv === 0 ? 1e5 : yv - h2;
				if (y1 > yA && y0 < yB) for (var ii = 1; ii <= xs.length + 1; ii++) {
					var X1 = ii === 1 ? -100 : xa(ii - 1) + h2, X2 = xa(ii) === 0 ? 1e5 : xa(ii) - h2, a0 = y0, a1 = y1, c0 = x0, c1 = x1;
					if (a0 < yB) a1 = Math.min(a1, yB); if (a1 > yA) a0 = Math.max(a0, yA); if (c1 > X1) c0 = Math.max(c0, X1); if (c0 < X2) c1 = Math.min(c1, X2);
					fill(c1 - c0, a1 - a0, part);
					if (xa(ii) === 0) break;
				}
				if (yv === 0) break;
			}
		}
		if (fan === 1 || fan === 2) fillF(0, W, 0, Yc, FFan[1]);
		if (fan >= 3) for (i = 1; i <= cfg; i++) fillF(impX(i - 1), impX(i), 0, Yc, FFan[i]);
		for (i = 1; i <= cfg; i++) {
			if (st[i] === 4 || st[i] === 5) { fillF(impX(i - 1), impX(i), Yc, Yc + fUp[i], FSash[i]); fillF(impX(i - 1), impX(i), Yc + fUp[i], H, FSash[i]); }
			else if (isDoor(st[i])) {
				fillF(impX(i - 1), impX(i), Yc, Yc + dUp[i], FSash[i], 1); fillF(impX(i - 1), impX(i), Yc + dUp[i], H, FSash[i], 2);
			}
			else fillF(impX(i - 1), impX(i), Yc, H, FSash[i]);
		}
		var warnings = [];
		for (i = 1; i <= cfg; i++) {
			if (st[i] === 0) { if (sw[i] < MIN_BLANK) warnings.push('Створка ' + i + ' слишком маленькая.'); continue; }
			if (st[i] === 4 || st[i] === 5) {
				var fl = DH - IF - fortH[i];
				if (!sashCheck(fortH[i], sw[i])) warnings.push('Форточка створки ' + i + ' слишком ' + (tooSmall(fortH[i], sw[i]) ? 'маленькая' : 'большая') + ' для открывания.');
				else if (st[i] === 4 && !sashCheck(fl, sw[i])) warnings.push('Створка ' + i + ' под форточкой слишком ' + (tooSmall(fl, sw[i]) ? 'маленькая' : 'большая') + ' для открывания.');
				continue;
			}
			var sh = H - T * 2 - imp0 - h0;
			if (!sashCheck(sh, sw[i])) warnings.push('Створка ' + i + (tooSmall(sh, sw[i]) ? ' слишком маленькая для открывания — увеличьте размер окна, уменьшите число створок или сделайте её глухой.' : ' слишком большая для открывания — увеличьте число створок или сделайте её глухой.'));
		}
		if (fan === 2 && !sashCheck(W - T * 2, h0)) warnings.push(tooSmall(W - T * 2, h0) ? 'Фрамуга слишком маленькая для открывания — увеличьте её или сделайте глухой.' : 'Фрамуга слишком большая для открывания — сделайте её глухой или раздельной.');
		if (fan === 4) for (i = 1; i <= cfg; i++) if (!sashCheck(sw[i], h0)) { warnings.push('Фрамуга над створкой ' + i + ' слишком ' + (tooSmall(sw[i], h0) ? 'маленькая' : 'большая') + ' для открывания.'); break; }
		return { fan: { type: fan, height: h0, imp: imp0, yc: Yc }, square: Math.round(W * H / 1e4) / 100, sashWidths: sw.slice(1, cfg + 1), sashCustom: custom, fortH: fortH.slice(1), doorH: doorH.slice(1), doorDown: DD, downHeight: DH, bigGlass: bigGlass(SqrMax), imp0: imp0, impF: IF, imps: [1, 2, 3].slice(0, cfg - 1).map(function (k) { return imp[k]; }),  impSum: ig[1] + ig[2] + ig[3], axes: [1, 2, 3].slice(0, cfg - 1).map(impX), fl: { f: FFan.slice(1), s: FSash.slice(1) } , warnings: warnings };
	}
	function fanOptions(T, W, H, sashTypes, sw) {
		var cfg = sashTypes.length, blankDown = sashTypes.every(function (t) { return t === 0; }), euro = T === EURO;
		var types = [0], downMin = blankDown ? MIN_BLANK : MIN_SASH_HEIGHT;
		if (H - T * 3 - downMin > MIN_BLANK) { types.push(1); if (cfg > 1) types.push(3); }
		var hOk = H - T * 3 - (T > OSV ? 0 : D_TIMBER) - downMin > MIN_SASH_HEIGHT;
		if (sashCheck(W - T * 2, MIN_SASH_HEIGHT) && hOk) types.push(2);
		if (cfg > 1 && hOk && sw.every(function (w) { return sashCheck(w, MIN_SASH_HEIGHT); })) types.push(4);
		types.sort();
		function heights(fan) {
			if (!fan) return [];
			var open = fan === 2 || fan === 4, min = open ? Math.ceil(MIN_SASH_HEIGHT / 100) * 100 : MIN_BLANK;
			var max = Math.trunc((H - T * 3 - D_TIMBER * (open ? 1 : 0) * (blankDown ? (euro ? 0 : 1) : (euro ? 1 : 3)) - downMin) / 50) * 50;
			var r = []; for (var h = min; h <= max; h += 50) r.push(h); return r;
		}
		function defHeight(fan) { var h = rnd((H - T * 3) / 150) * 50; if ((fan === 2 || fan === 4) && h < MIN_SASH_HEIGHT) h = MIN_SASH_HEIGHT; return h; }
		return { types: types, heights: heights, defHeight: defHeight };
	}
	root.SvCalc = { HANDLE_TYPES: HANDLE_TYPES, calc: calc, fanOptions: fanOptions, fortOptions: fortOptions, doorOptions: doorOptions, typeOk: typeOk, handleTypes: handleTypes, HINGE_TYPES: HINGE_TYPES, hingeTypes: hingeTypes, hingeColors: hingeColors, SASH_TYPES: SASH_TYPES, DOOR_UPS: DOOR_UPS, DOOR_DOWNS: DOOR_DOWNS, BEADS: BEADS, FAN_TYPES: ['Нет', 'Глухая', 'Открывная', 'Глухая раздельная', 'Открывная раздельная'], glassOptions: glassOptions, glassThick: glassThick, glassList: glassList, allowedConfigs: allowedConfigs, MATERIALS_BY_TYPE: MATERIALS_BY_TYPE, HANDLE_COLORS: HANDLE_COLORS, EURO: EURO, OSV: OSV };
})(typeof window !== 'undefined' ? window : globalThis);
