(function () {
	'use strict';
	var P = window.SV_PRICES, C = window.SvCalc;
	if (!P || !C) return;
	var $ = function (id) { return document.getElementById(id); };
	var SASH_TYPES = C.SASH_TYPES;
	var PAIR = {7:[1,2],9:[8],11:[10]};
	var originalPictures = window.SV_PICT;
	var originalColors = window.PriceData.bundled.colors;
	function remapPictures(prices) {
		window.SV_PICT = {
			wood: prices.colors.map(function (row) {
				var index = originalColors.findIndex(function (original) { return original[0] === row[0]; });
				return originalPictures.wood[index] || '#FFF8E7';
			}),
			line: prices.colors.map(function (row) {
				var index = originalColors.findIndex(function (original) { return original[0] === row[0]; });
				return originalPictures.line[index] || '#808080';
			}),
			handles: originalPictures.handles
		};
	}
	remapPictures(P);
	var state = { type: 78, material: 'Сосна сращенная', cfg: 1, sashes: [], glass: '', gout: '4', gin: '4И', cin: 1, cout: 1, handle: 'Бронза', fanType: 0, fanH: 0, prof: 0, seal: 2, ht: 1, du: 0, dd: 1, gs: true, gd: true, bot: 0, rev: false, sw: null, swKey: '', big: 0, bead: 0, hg: 0, hgc: '', hgcSet: false, fp: null, nc: null, fanNet: false, flh: 1, flw: 1, ffh: 1, ffw: 1, ft: 3 };
	var lastR = null;
	var SEALS = [['Белый', '#FFFFFF'], ['Коричневый', '#44322D'], ['Бежевый', '#D1BC8A'], ['Светло-серый', '#6B716F'], ['Темно-серый', '#474A50']];
	function optionIndex(value, count, fallback) {
		if (value === undefined || value === null || value === '') return fallback;
		var index = Number(value);
		return Number.isInteger(index) && index >= 0 && index < count ? index : fallback;
	}
	function automaticProfile() {
		var outside = P.colors[state.cout - 1];
		return state.cout === 1 ? 0 : (outside && outside[3] === 0 ? 1 : 2);
	}
	function automaticSeal() {
		var inside = P.colors[state.cin - 1];
		return optionIndex(inside && inside[3], SEALS.length, 2);
	}
	function autoProf() { state.prof = automaticProfile(); $('svc-prof').value = state.prof; }
	function autoSeal() { state.seal = automaticSeal(); $('svc-seal').value = state.seal; }


	function fmt(n) { return n.toLocaleString('ru-RU') + ' ₽'; }
	function opt(sel, items, val) {
		sel.innerHTML = '';
		items.forEach(function (it) {
			var o = document.createElement('option');
			o.value = it[0]; o.textContent = it[1];
			if (String(it[0]) === String(val)) o.selected = true;
			sel.appendChild(o);
		});
	}
	function glassLabel(g) {
		var two = (g.split('-').length - 1) > 2;
		var s = (two ? 'Двухкамерный ' : 'Однокамерный ') + state.gout + g.replace(/ /g, '') + state.gin;
		var x = [];
		if (g.indexOf('Ar') >= 0) x.push('аргон');
		if (g.indexOf('TSS') >= 0) x.push('тёплая рамка');
		return s + (x.length ? ' (' + x.join(', ') + ')' : '');
	}
	function setPressed(group, v) {
		var buttons = Array.from(group.querySelectorAll('button'));
		var selected = buttons.findIndex(function (button) { return button.dataset.v === String(v); });
		group.style.setProperty('--slots', buttons.length);
		group.style.setProperty('--slot', selected);
		buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(v) ? 'true' : 'false'); });
	}
	function defaultSashes(n) {
		return Array.from({ length: n }, function (_, i) {
			return { type: 0, left: n > 1 && i === 0, net: false };
		});
	}

	function stulpFix(i) {
		var S = state.sashes, n = S.length, s = S[i];
		if (PAIR[s.type] && n < 2) { s.type = 0; delete s.h; return; }
		if (PAIR[s.type]) {
			if (i === 0 && !s.left) s.left = true; if (i === n - 1 && s.left) s.left = false;
			var p = s.left ? S[i + 1] : S[i - 1]; if (p) { if (PAIR[s.type].indexOf(p.type) < 0) { p.type = PAIR[s.type][0]; delete p.h; } p.left = !s.left; }
			return;
		}
		[i - 1, i + 1].forEach(function (j) { var q = S[j]; if (!q || !PAIR[q.type] || q.left !== (j < i)) return; if (PAIR[q.type].indexOf(s.type) < 0 || s.left === q.left) { q.type = 0; delete q.h; } });
	}
	// портальные рядом — пара: левая сдвигается влево, правая вправо (как в программе), третья подряд — глухая
	function portalFix() { var S = state.sashes; for (var k = 0; k + 1 < S.length; k++) if (S[k].type === 6 && S[k + 1].type === 6) { if (S[k + 2] && S[k + 2].type === 6) S[k + 2].type = 0; S[k].left = true; S[k + 1].left = false; k++; } }
	function hasH(s) { return s.type === 4 || s.type === 5 || s.type > 7; } // высота форточки / верха двери
	function engineConfig(config) {
		return Object.assign({}, config, { sashes: config.sashes.map(function (s) {
			return { type: s.type === 7 ? 1 : s.type, left: !!s.left, stulp: !!PAIR[s.type], h: s.h, net: !!s.net && netOk(s) };
		}) });
	}
	function botOk(n) {
        var S = state.sashes, euro = state.type === 78;
        var open = S.length && S.every(function(s){return s.type > 0 && !isFort(s) && s.type !== 6;});
        var pair = S.length === 2 && S[0].left && !S[1].left && (PAIR[S[0].type] || PAIR[S[1].type]);
        var tilt = S.some(function(s){return s.type === 3;});
        var row = (euro?1:0) | (open?2:0) | (S.length===1?4:0) | (pair?8:0) | (tilt?16:0);
        var masks = P.bottomMasks;
        if (Array.isArray(masks) && masks.length === 64 && Number.isInteger(masks[row]))
            return !!(masks[row] & (1 << n));
        // Offline first run: svokna.com/calc/ui.js v258, without aluminium cladding.
        var threshold = open && (S.length === 1 || pair);
        return !n || (euro ? threshold : n === 1 || (n === 2 && threshold && !tilt));
    }
	function netOk(s) { return s.type >= 1 && s.type <= 5; }
	function fanNetOn() { return !!state.fanNet && (state.fanType === 2 || state.fanType === 4); }
	function anyNet() { return fanNetOn() || state.sashes.some(function (s) { return s.net && netOk(s); }); }
	function ncOn() { return state.nc == null ? (P.colors[state.cout - 1][3] === 0 ? 0 : 1) : state.nc; }
	function ftOn() { return state.ft; }
	function fpOn() { return state.fp == null ? state.type === 78 : state.fp; }
	function flAny() { return state.flh > 1 || state.flw > 1 || state.ffh > 1 || state.ffw > 1; }
	function division(value) { var n = Number(value); return Number.isInteger(n) && n >= 1 && n <= 10 ? n : 1; }
	function renderHinges() {
		var types = C.hingeTypes(state.type, state.sashes.map(function (s) { return s.type; }));
		if (types.indexOf(state.hg) < 0) state.hg = types[0];
		var colors = C.hingeColors(state.hg, state.sashes.some(function (s) { return s.type === 6; }));
		if (!state.hgcSet || colors.indexOf(state.hgc) < 0) state.hgc = !state.hgcSet && colors.indexOf(state.handle) >= 0 ? state.handle : colors.indexOf(state.hgc) >= 0 ? state.hgc : colors[colors.length - 1];
		opt($('svc-hg'), types.map(function (type) { return [type, C.HINGE_TYPES[type]]; }), state.hg);
		opt($('svc-hgc'), colors.map(function (color) { return [color,color]; }), state.hgc);
		$('svc-hg').disabled = types.length < 2;
	}
	function renderOptions() {
		$('svc-beadbox').hidden = state.type !== 78; $('svc-bead').value = state.bead;
		$('svc-fp').checked = fpOn(); $('svc-ncbox').hidden = !anyNet();
		opt($('svc-nc'), P.profile.slice(1).map(function (row, index) { return [index,row[0]]; }), ncOn());
		$('svc-fannetbox').hidden = state.fanType !== 2 && state.fanType !== 4; $('svc-fannet').checked = !!state.fanNet;
		$('svc-ffrow').hidden = !state.fanType; $('svc-fltbox').hidden = !flAny();
		opt($('svc-flt'), P.grilling.map(function (row, index) { return [index,row[0]]; }), ftOn());
		[['flh',state.flh],['flw',state.flw],['ffh',state.ffh],['ffw',state.ffw]].forEach(function (pair) { $('svc-' + pair[0]).value = pair[1]; });
	}
	function botOn() { return botOk(state.bot) ? state.bot : 0; }
	function typeOk(i, t) { return !lastR || C.typeOk(state.type, lastR.downHeight, lastR.sashWidths, i, t); }
	function fortOk(i) { return !lastR || C.fortOptions(state.type, lastR.downHeight, 4, lastR.sashWidths[i]).ok; }
	function isFort(s) { return s.type === 4 || s.type === 5; }
	function renderHandleTypes() {
		var types = C.handleTypes(state.sashes.map(function (s) { return s.type; }));
		if (types.indexOf(state.ht) < 0) state.ht = state.ht > 3 && types.indexOf(6) >= 0 ? 6 : 1;
		opt($('svc-ht'), types.map(function (type) { return [type, C.HANDLE_TYPES[type]]; }), state.ht);
	}

	function renderSashes() {
		var box = $('svc-sashes'); box.innerHTML = '';
		state.sashes.forEach(function (s, i) {
			var d = document.createElement('div'); d.className = 'svc__sashbox';
			var b = document.createElement('b'); b.textContent = 'Створка ' + (i + 1); d.appendChild(b);
			var l1 = document.createElement('label'); l1.textContent = 'Открывание';
			var s1 = document.createElement('select');
			opt(s1, SASH_TYPES.map(function (t, k) { return [k, t]; }).filter(function (row) { var type = row[0]; if (type === s.type || type < 4) return true; if (type === 7) return state.sashes.length > 1; if (type === 4 || type === 5) return fortOk(i); return typeOk(i, type); }), s.type);
			s1.addEventListener('change', function () { var previous = s.type; s.type = +s1.value; if (s.type === 3) s.left = true; if (!hasH(s) || (previous > 7) !== (s.type > 7) || isFort(s) !== (previous === 4 || previous === 5)) delete s.h; stulpFix(i); portalFix(); renderSashes(); update(); });
			var row = document.createElement('div'); row.className = 'sash-dimensions';
			l1.appendChild(s1); row.appendChild(l1); d.appendChild(row);
			if (s.type === 1 || s.type === 2 || s.type === 6 || s.type > 6 || isFort(s)) {
				var l2 = document.createElement('label'); l2.textContent = s.type === 6 ? 'Направление сдвига' : 'Петли';
				var s2 = document.createElement('select');
				opt(s2, s.type === 6 ? [['1', 'Влево'], ['0', 'Вправо']] : [['1', 'Слева'], ['0', 'Справа']], s.left ? '1' : '0');
				s2.addEventListener('change', function () { s.left = s2.value === '1'; stulpFix(i); renderSashes(); update(); });
				l2.appendChild(s2); d.appendChild(l2);
			}
			if (netOk(s)) {
				var netRow = document.createElement('div'); netRow.className = 'checkbox-field';
				var netControl = document.createElement('input'); netControl.type = 'checkbox'; netControl.id = 'svc-net-' + i; netControl.checked = !!s.net;
				var netLabel = document.createElement('label'); netLabel.htmlFor = netControl.id; netLabel.textContent = 'Москитная сетка';
				netControl.addEventListener('change', function () { s.net = netControl.checked; update(); });
				netRow.appendChild(netControl); netRow.appendChild(netLabel); d.appendChild(netRow);
			}
			// ширина по просвету — как в программе (cmbW1..4): 2-я — остаток (только чтение), у одной створки — не меняется
			var l3 = document.createElement('label'); l3.textContent = 'Ширина, мм';
			var w3 = document.createElement('input'); w3.type = 'number'; w3.id = 'svc-sw' + i; w3.step = 1; w3.inputMode = 'numeric'; w3.min = 1;
			w3.readOnly = state.sashes.length < 2 || i === 1; if (w3.readOnly) w3.tabIndex = -1;
			w3.addEventListener('change', function () {
				if (w3.readOnly || !lastR) return;
				var v = Number(w3.value);
				if (!w3.value || !Number.isFinite(v)) { w3.value = lastR.sashWidths[i]; return; }
				state.sw = lastR.sashWidths.slice(); state.sw[i] = Math.max(200, Math.round(v)); state.swKey = '';
				update(); w3.value = lastR.sashWidths[i];
			});
			l3.appendChild(w3); row.appendChild(l3);
			if (hasH(s)) {
				var heightLabel = document.createElement('label'); heightLabel.textContent = isFort(s) ? 'Высота форточки, мм' : 'Высота верха, мм';
				var heightField = document.createElement('input'); heightField.type = 'number'; heightField.id = 'svc-fh' + i;
				heightField.step = 1; heightField.min = 1; heightField.inputMode = 'numeric'; if (s.h) heightField.value = s.h;
				heightField.addEventListener('change', function () {
					var value = Math.round(Number(heightField.value));
					if (value > 0 && Number.isFinite(value)) {
						s.h = value;
						[state.sashes[i - 1], state.sashes[i + 1]].forEach(function (other) { if (other && s.type > 7 && other.type > 7 && (PAIR[other.type] || PAIR[s.type]) && other.left !== s.left) other.h = value; });
					}
					update();
				});
				heightLabel.appendChild(heightField); d.appendChild(heightLabel);
			}
			box.appendChild(d);
		});
	}

	function renderType() {
		setPressed($('svc-type'), state.type);
		var mats = C.MATERIALS_BY_TYPE[state.type];
		if (mats.indexOf(state.material) < 0) state.material = mats[0];
		opt($('svc-material'), mats.map(function (m) { return [m, m]; }), state.material);
		if (state.type !== 78) state.bead = 0;
		renderGlass();
	}
	// стёкла как в программе: толщина — не меньше state.big (по наибольшему заполнению), формула — по толщинам наружного и внутреннего стекла; что не подходит — первое из списка
	function renderGlass() {
		var big = state.big || 4;
		[['svc-gout', P.glassOut, 'gout'], ['svc-gin', P.glassIn, 'gin']].forEach(function (a) {
			var l = C.glassList(a[1], big); if (l.indexOf(state[a[2]]) < 0) state[a[2]] = l[0];
			opt($(a[0]), a[1].filter(function (g) { return g[3] >= big; }).map(function (g) { return [g[0], g[1].replace(/\.$/, '')]; }), state[a[2]]);
		});
		var gl = C.glassOptions(state.type, C.glassThick(P.glassOut, state.gout), C.glassThick(P.glassIn, state.gin), ftOn());
		if (gl.indexOf(state.glass) < 0) state.glass = gl[0];
		opt($('svc-glass'), gl.map(function (g) { return [g, glassLabel(g)]; }), state.glass);
	}

	function draw(r) {
		var W = +$('svc-w').value || 1, H = +$('svc-h').value || 1;
		var PC = window.SV_PICT || {}, WOOD = (PC.wood || [])[state.cin - 1] || '#FFF8E6', LINE = (PC.line || [])[state.cin - 1] || '#808080', IRON = (PC.handles || {})[state.handle] || '#1E1E1E'; // цвета как в программе
		var HINGE = (PC.handles || {})[state.hgc] || '#5A5A5A';
		var k = Math.min(300 / W, 300 / H), w = W * k, h = H * k, f = Math.max(3, 55 * k); // всё в мм × масштаб
		var svg = '<svg viewBox="-4 -4 ' + (w + 8) + ' ' + (h + 8) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Схема окна, ширина ' + W + ' мм, высота ' + H + ' мм">';
		svg += '<rect data-role="outer-frame" x="0" y="0" width="' + w + '" height="' + h + '" fill="' + WOOD + '" stroke="' + LINE + '" stroke-width="0.8"/><rect x="' + f + '" y="' + f + '" width="' + (w - 2 * f) + '" height="' + (h - 2 * f) + '" fill="' + WOOD + '" stroke="' + LINE + '" stroke-width="0.8"/>';
		var L = 'stroke="#6B5F35" stroke-width="1" stroke-dasharray="5 4"';
		// стиль чертежа как в программе: светлый брус, тонкие линии, стекло со штапиком, чёрные петли и ручки
		var GLASS = '#DFFAFC';
		function R(x, y, w, h, fill, sw) { return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(w, 0) + '" height="' + Math.max(h, 0) + '" fill="' + fill + '" stroke="' + LINE + '" stroke-width="' + (sw || 0.8) + '"/>'; }
		var glassPanels = [];
		function mesh(x, y, width, height) {
			width = Math.max(0, width); height = Math.max(0, height); if (!width || !height) return '';
			var row = P.profile[ncOn() + 1] || P.profile[1], color = /^#[a-f0-9]{6}$/i.test(row[4]) ? row[4] : '#666666', step = Math.max(4, 20 * k), lines = '';
			for (var dx = step; dx < width; dx += step) lines += 'M' + (x + dx) + ' ' + y + 'v' + height;
			for (var dy = step; dy < height; dy += step) lines += 'M' + x + ' ' + (y + dy) + 'h' + width;
			return '<g data-role="mosquito-net" data-net-color="' + color + '"><path d="' + lines + '" stroke="#33434a" stroke-opacity=".2" stroke-width="1"/><path d="' + lines + '" stroke="' + color + '" stroke-opacity=".75" stroke-width=".5"/><rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" fill="none" stroke="' + color + '" stroke-width="1.3"/></g>';
		}
		function falseBars(x, y, width, height, field, panels) {
			if (!field || (!field.xs.length && !field.ys.length) || width <= 0 || height <= 0) return '';
			var row = P.grilling[ftOn()], bar = Math.max(.7, row[state.type === 78 ? 3 : 4] * k), value = row[5];
			var color = ftOn() < 5 || value == null ? WOOD : '#' + [value & 255,(value >> 8) & 255,(value >> 16) & 255].map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
			var result = '<g data-role="false-bars" data-false-type="' + ftOn() + '">';
			var clips = row[state.type === 78 ? 3 : 4] <= 40 ? (panels || []) : [{x:x,y:y,width:width,height:height}];
			function clippedRect(rx, ry, rw, rh) {
				clips.forEach(function (clip) {
					var left = Math.max(rx, clip.x + .25), top = Math.max(ry, clip.y + .25), right = Math.min(rx + rw, clip.x + clip.width - .25), bottom = Math.min(ry + rh, clip.y + clip.height - .25);
					if (right > left && bottom > top) result += R(left, top, right - left, bottom - top, color, .4);
				});
			}
			field.ys.forEach(function (v) { var cy = v * k; if (cy > y && cy < y + height) clippedRect(x, cy - bar / 2, width, bar); });
			field.xs.forEach(function (v) { var cx = v * k; if (cx > x && cx < x + width) clippedRect(cx - bar / 2, y, bar, height); });
			return result + '</g>';
		}
		function panel(x, y, width, height, filling) {
			width = Math.max(0, width); height = Math.max(0, height);
			if (filling === 0 && width > 0 && height > 0) glassPanels.push({x:x,y:y,width:width,height:height});
			var result = '<g data-role="filling" data-filling="' + filling + '">' + R(x, y, width, height, filling === 0 ? GLASS : filling === 1 ? '#F2F0E9' : WOOD);
			if ((filling === 2 || filling === 3) && width > 4 && height > 4) { var inset = Math.min(8, width / 5, height / 5); result += R(x + inset, y + inset, width - 2 * inset, height - 2 * inset, WOOD, filling === 3 ? 1.2 : .6); }
			if (filling === 4) for (var offset = Math.max(3, 60 * k); offset < height; offset += Math.max(3, 60 * k)) result += '<path d="M' + x + ' ' + (y + offset) + 'h' + width + '" stroke="' + LINE + '" stroke-width=".5"/>';
			if (fpOn() && width > 0 && height > 0) { var profile = P.profile[state.prof], color = /^#[a-f0-9]{6}$/i.test(profile[4]) ? profile[4] : '#a9adae'; result += '<path data-role="fp-profile" d="M' + x + ' ' + (y + height) + 'h' + width + '" stroke="' + color + '" stroke-width="1.4"/>'; }
			return result + '</g>';
		}
		function glass(x, y, width, height, bb, filling, withNet) {
			bb *= state.type === 78 ? [1,1.25,1.5][state.bead] : 1;
			var result = '<g data-role="bead" data-bead-index="' + state.bead + '">' + R(x, y, width, height, WOOD), px = x + bb, py = y + bb, pw = Math.max(0, width - 2 * bb), ph = Math.max(0, height - 2 * bb);
			if (filling && typeof filling === 'object') {
				var bar = Math.min(78 * k, ph / 3), split = Math.max(py + bar / 2, Math.min(filling.y, py + ph - bar / 2));
				result += panel(px, py, pw, split - py - bar / 2, filling.top) + R(px, split - bar / 2, pw, bar, WOOD) + panel(px, split + bar / 2, pw, py + ph - split - bar / 2, filling.bottom);
			} else {
				result += panel(px, py, pw, ph, Number(filling) || 0);
				// Draw inside the actual glazing, before hardware and dividers.
				if (withNet && !filling) result += mesh(px + 1, py + 1, pw - 2, ph - 2);
			}
			return result + '</g>';
		}
		function pane(x, y, cw, ch, type, left, filling, withNet) {
			var passive = !!PAIR[type], portal = type === 6, entrance = type > 9; if (passive || type > 7 || portal) type = 1;
			var s2 = '', b = Math.max(4, Math.min(58 * k * (entrance ? 1.5 : 1), cw / 4, ch / 4)), bb = Math.max(1.5, b * 0.28), gx, gy, gw, gh;
			if (type) { // створка — коробка из бруса, внутри стекло со штапиком
				s2 += R(x, y, cw, ch, WOOD);
				s2 += glass(x + b, y + b, cw - 2 * b, ch - 2 * b, bb, filling, withNet);
				gx = x + b + bb; gy = y + b + bb; gw = cw - 2 * (b + bb); gh = ch - 2 * (b + bb);
			} else {
				s2 += glass(x, y, cw, ch, bb, filling, withNet);
				gx = x + bb; gy = y + bb; gw = cw - 2 * bb; gh = ch - 2 * bb;
			}
			var Ls = 'stroke="#5F6F70" stroke-width="0.7" fill="none"';
			if (!portal && (type === 1 || type === 2)) {
				var hx = left ? gx + gw : gx, ox = left ? gx : gx + gw;
				s2 += '<polyline points="' + ox + ',' + gy + ' ' + hx + ',' + (gy + gh / 2) + ' ' + ox + ',' + (gy + gh) + '" ' + Ls + '/>';
			}
			if (portal) {
				var arrowY = gy + gh / 2, startX = gx + gw * .25, endX = gx + gw * .75, arrowX = left ? startX : endX, arrowSize = Math.min(6, gw / 8, gh / 8);
				s2 += '<path data-role="portal-arrow" d="M' + startX + ' ' + arrowY + 'H' + endX + 'M' + (arrowX + (left ? arrowSize : -arrowSize)) + ' ' + (arrowY - arrowSize) + 'L' + arrowX + ' ' + arrowY + 'l' + (left ? arrowSize : -arrowSize) + ' ' + arrowSize + '" ' + Ls + '/>';
			}
			if (type === 2 || type === 3) s2 += '<polyline points="' + gx + ',' + (gy + gh) + ' ' + (gx + gw / 2) + ',' + gy + ' ' + (gx + gw) + ',' + (gy + gh) + '" ' + Ls + '/>';
			if (type) {
				if (!passive && state.ht !== 0 && state.ht !== 2) {
				// ручка с розеткой — как в программе (Drawing.vb subHandleDraw): розетка 66×30, рычаг 120×20, ось 30×20 мм
				var hS = '" fill="' + IRON + '" stroke="#5A5A5A" stroke-width="0.4"/>';
				var hr = function (rx0, ry0, rw, rh, rr) { return '<rect data-role="handle" x="' + rx0 + '" y="' + ry0 + '" width="' + rw + '" height="' + rh + '" rx="' + rr + hS; };
				if (type === 3) { var hcx = x + cw / 2, hcy = y + 33 * k;
					s2 += hr(hcx - 33 * k, hcy - 15 * k, 66 * k, 30 * k, 15 * k) + hr(hcx - 10 * k, hcy - 10 * k, 120 * k, 20 * k, 10 * k) + hr(hcx - 10 * k, hcy - 10 * k, 30 * k, 20 * k, 10 * k); }
				else { var sh = ch / k, hh = sh < 467 ? 143 : sh < 697 ? 208 : sh < 877 ? 318 : sh < 1127 ? 418 : sh < 1377 ? 518 : sh < 1627 ? 618 : sh < 1737 ? 718 : sh < 2136 ? sh / 2 : 1068; // getHandleHeight
					var hcx = left ? x + cw - 33 * k : x + 33 * k, hcy = Math.max(y + 40 * k, Math.min(y + ch - hh * k, y + ch - 115 * k));
					s2 += hr(hcx - 15 * k, hcy - 33 * k, 30 * k, 66 * k, 15 * k) + hr(hcx - 10 * k, hcy - 10 * k, 20 * k, 120 * k, 10 * k) + hr(hcx - 10 * k, hcy - 10 * k, 20 * k, 30 * k, 10 * k); }
				}
				if (!portal) {
				// петли — как в программе: снаружи створки, на стыке с рамой, у верхнего и нижнего края
				s2 += '<g data-role="hinges" data-hinge-type="' + state.hg + '">';
				var pw = 15 * k * (state.hg === 2 ? 1.25 : state.hg === 3 ? 1.5 : 1), pl = 100 * k; // петли: 15×100 мм в масштабе окна
				if (type === 3) [x + 1, x + cw - pl - 1].forEach(function (px) { s2 += '<rect x="' + px + '" y="' + (y + ch + 0.5) + '" width="' + pl + '" height="' + pw + '" rx="0.8" fill="' + HINGE + '" stroke="#5A5A5A" stroke-width="0.4"/>'; });
				else { var hx0 = left ? x - pw - 0.5 : x + cw + 0.5; [y + 1, y + ch - pl - 1].forEach(function (py) { s2 += '<rect x="' + hx0 + '" y="' + py + '" width="' + pw + '" height="' + pl + '" rx="0.8" fill="' + HINGE + '" stroke="#5A5A5A" stroke-width="0.4"/>'; }); }
				s2 += '</g>';
				}
			}
			return s2;
		}
		var fan = r && r.fan ? r.fan.type : 0, yTop = f;
		var inner = w - 2 * f, axes = (r.axes || []).map(function (v) { return v * k; });
		function gapAt(boundary) {
			var left = state.sashes[boundary - 1], right = state.sashes[boundary];
			if ((left && PAIR[left.type] && left.left) || (right && PAIR[right.type] && !right.left)) return 0;
			return Math.max(2, (([0].concat(r.imps || []) || [])[boundary] || state.type) * k);
		}
		var xs = state.sashes.map(function (s, i) {
			var left = i ? axes[i - 1] + gapAt(i) / 2 : f;
			var right = i < state.sashes.length - 1 ? axes[i] - gapAt(i + 1) / 2 : w - f;
			return [left, Math.max(0, right - left)];
		});
		var gap = Math.max(3, 80 * k);
		// наплав створки 25 мм (на импост — не больше, чем позволяет ширина импоста)
		var OV = 25 * k, half = Math.max(0, (gap - 10 * k) / 2), one = Math.max(0, gap - 10 * k);
		var gapH = Math.max(3, 80 * k), halfH = Math.max(0, (gapH - 10 * k) / 2); // горизонтальный импост под фрамугой шире — место для петель
		var ovH = function (open, nb) { return !open ? 0 : Math.min(OV, nb ? halfH : gapH - 10 * k); };
		var ov = function (open, nb) { return !open ? 0 : nb === undefined ? OV : Math.min(OV, nb ? half : one); };
		var P2 = function (x0, y0, w0, h0, tp, lf, l, t, rr, bb, filling, withNet) { return pane(x0 - l, y0 - t, w0 + l + rr, h0 + t + bb, tp, lf, filling, withNet); };
		var mainOpen = state.sashes.some(function (s) { return s.type; }), fanOpen = fan === 2 || fan === 4, last = state.sashes.length - 1;
		if (fan) {
			var yc = r.fan.yc * k, fh = Math.max(yc - f - gapH / 2, 4);
			var fanPanels = [], panelStart = glassPanels.length;
			if (fan <= 2) { svg += P2(f, f, inner, fh, fan === 2 ? 3 : 0, true, ov(fanOpen), ov(fanOpen), ov(fanOpen), ovH(fanOpen, mainOpen), undefined, fanNetOn()); fanPanels[0] = glassPanels.slice(panelStart); }
			else xs.forEach(function (p, i) { var start = glassPanels.length; svg += P2(p[0], f, p[1], fh, fan === 4 ? 3 : 0, true, i ? ov(fanOpen, fanOpen) : ov(fanOpen), ov(fanOpen), i < last ? ov(fanOpen, fanOpen) : ov(fanOpen), ovH(fanOpen, !!state.sashes[i].type), undefined, fanNetOn()); fanPanels[i] = glassPanels.slice(start); });
			if (fan <= 2) { svg += falseBars(f + 2, f + 2, inner - 4, fh - 4, r.fl.f[0], fanPanels[0]); }
			else xs.forEach(function (p,i) { svg += falseBars(p[0] + 2, f + 2, p[1] - 4, fh - 4, r.fl.f[i], fanPanels[i]); });
			yTop = yc + gapH / 2;
		}
		var ch = h - f - yTop;
		function sideOverlap(open, boundary, neighborOpen) {
			if (!open) return 0;
			if (!boundary || boundary === state.sashes.length) return OV;
			var available = Math.max(0, gapAt(boundary) - 10 * k);
			return Math.min(OV, neighborOpen ? available / 2 : available);
		}
		state.sashes.forEach(function (s, i) { var o = !!s.type, panelStart = glassPanels.length;
			svg += '<g data-role="sash" data-sash-index="' + i + '" data-sash-type="' + s.type + '">';
			var leftOverlap = sideOverlap(o, i, i && !!state.sashes[i - 1].type), rightOverlap = sideOverlap(o, i + 1, i < last && !!state.sashes[i + 1].type);
			var impFort = state.type + (state.type === 70 ? 30 : 0);
			if (isFort(s)) {
				var axisY = (state.type + r.fan.height + r.fan.imp + r.fortH[i] + impFort / 2) * k;
				var splitGap = Math.min(impFort * k, ch / 3), topHeight = Math.max(0, axisY - splitGap / 2 - yTop), lowerY = axisY + splitGap / 2;
				svg += '<g data-role="fort">' + P2(xs[i][0], yTop, xs[i][1], topHeight, 1, s.left, leftOverlap, fan ? ovH(o, fanOpen) : ov(o), rightOverlap, 0, undefined, s.net && netOk(s)) + '</g>';
				svg += P2(xs[i][0], lowerY, xs[i][1], Math.max(0, h - f - lowerY), s.type === 4 ? 1 : 0, s.left, s.type === 4 ? leftOverlap : 0, 0, s.type === 4 ? rightOverlap : 0, s.type === 4 ? ov(o) : 0);
			} else {
				var filling = s.type > 7 ? {top:state.du, bottom:r.doorDown, y:(state.type + r.fan.height + r.fan.imp + r.doorH[i] + impFort / 2) * k} : undefined;
				svg += P2(xs[i][0], yTop, xs[i][1], ch, s.type, s.left, leftOverlap, fan ? ovH(o, fanOpen) : ov(o), rightOverlap, ov(o), filling, s.net && netOk(s));
			}
			svg += falseBars(xs[i][0] + 2, yTop + 2, xs[i][1] - 4, ch - 4, r.fl.s[i], glassPanels.slice(panelStart));
			svg += '</g>';
		});
		if (botOn() >= 2) { var band = Math.min(f, 4), bottomColor = botOn() === 4 ? '#b8bdc2' : botOn() === 3 ? '#b79348' : WOOD; svg += '<rect data-role="threshold" data-bottom-type="' + botOn() + '" x="0" y="' + (h - band) + '" width="' + w + '" height="' + band + '" fill="' + bottomColor + '" stroke="' + LINE + '" stroke-width=".6"/>'; }
		svg += '</svg>';
		$('svc-draw').innerHTML = svg;
	}

	function renderFan(W, H) {
		if (!$('svc-fan')) return;
		var base = window.svCalcOrder();
		base.fan = {type:0,height:0}; base.colorIn = base.colorOut = 1; base.quant = 1; base.sashWidths = state.sw;
		var r0 = C.calc(engineConfig(base), P);
		var fo = C.fanOptions(state.type, W, H, state.sashes.map(function (s) { return s.type === 7 ? 1 : s.type; }), r0.sashWidths);
		if (fo.types.indexOf(state.fanType) < 0) { var T = state.type, lowH = H >= 200 * 2 + T * 3 && H < 240 + 200 + T * 3 + (T > 70 ? 0 : 15); state.fanType = (state.fanType === 2 || state.fanType === 4) && lowH && state.sashes.every(function (s) { return !s.type; }) && fo.types.indexOf(state.fanType - 1) >= 0 ? state.fanType - 1 : 0; }
		opt($('svc-fan'), fo.types.map(function (t) { return [t, C.FAN_TYPES[t]]; }), state.fanType);
		var hs = fo.heights(state.fanType), hSel = $('svc-fanh');
		if (!state.fanType || !hs.length) { hSel.innerHTML = ''; hSel.disabled = true; state.fanH = 0; if (state.fanType && !hs.length) { state.fanType = 0; $('svc-fan').value = 0; } return; }
		if (hs.indexOf(state.fanH) < 0) {
			var d = fo.defHeight(state.fanType), best = hs[0];
			hs.forEach(function (v) { if (Math.abs(v - d) < Math.abs(best - d)) best = v; });
			state.fanH = best;
		}
		hSel.disabled = false;
		opt(hSel, hs.map(function (v) { return [v, v + ' мм']; }), state.fanH);
	}

	// заказ для серверного пересчёта (/calc/api.php) и будущей корзины
	window.svCalcOrder = function () { return { type: state.type, material: state.material, bead: state.type === 78 ? state.bead : 0, hingeType: state.hg, hingeColor: state.hgc, hingeColorAuto: !state.hgcSet, width: +$('svc-w').value, height: +$('svc-h').value, sashes: state.sashes.map(function (s) { var r = hasH(s) ? { type: s.type, left: !!s.left, h: s.h } : { type: s.type, left: !!s.left }; if (s.net && netOk(s)) r.net = true; return r; }), doorUp: state.du, doorDown: state.dd, fan: { type: state.fanType, height: state.fanH }, colorIn: state.cin, colorOut: state.cout, glass: state.glass, glassOut: state.gout, glassIn: state.gin, handleColor: state.handle, handleType: state.ht, profileColor: state.prof, sealColor: state.seal, sillGroove: state.gs && !state.sashes.some(function(s){return s.type === 6;}), dripGroove: state.gd, noDrip: botOn() === 1, lowSill: botOn() >= 2, brassSill: botOn() === 3, aluSill: botOn() === 4, profileFP: fpOn(), fanNet: fanNetOn(), netColor: ncOn(), netColorAuto: state.nc == null, falseHor: state.flh || 1, falseVert: state.flw || 1, falseFanHor: state.ffh || 1, falseFanVert: state.ffw || 1, falseType: ftOn(), reverseBead: !!state.rev, sashWidths: state.sw && lastR ? lastR.sashWidths.slice() : undefined, quant: Math.max(1, +$('svc-q').value || 1), mnt: state.mnt || 0, dem: state.dem || 0 }; };
	function update() {
		var W = +$('svc-w').value, H = +$('svc-h').value, Q = Math.max(1, +$('svc-q').value || 1);
		var okSize = W >= 400 && W <= 4200 && H >= 400 && H <= 4200;
		var maxCfg = okSize ? C.allowedConfigs(state.type, W) : 4;
		[].forEach.call($('svc-cfg').querySelectorAll('button'), function (b) { b.disabled = +b.dataset.v > maxCfg; });
		if (state.cfg > maxCfg) { state.cfg = maxCfg; state.sashes = defaultSashes(state.cfg); renderSashes(); }
		setPressed($('svc-cfg'), state.cfg);
		var warn = [];
		if (!(W >= 400 && W <= 4200) || !(H >= 400 && H <= 4200)) {
			$('svc-total').textContent = ''; $('svc-info').textContent = ''; if ($('svc-bar-price')) $('svc-bar-price').textContent = '—';
			$('svc-warn').innerHTML = '<div class="svc__warn">Ширина и высота — от 400 до 4200 мм.</div>'; if (withMnt) $('svc-mntres').hidden = true;
			$('svc-draw').innerHTML = ''; $('svc-draw').style.display = 'none'; lastR = null; return;
		}
		renderHandleTypes(); renderHinges();
		renderFan(W, H);
		var calcR = function () {
			var config = window.svCalcOrder(); config.sashWidths = state.sw;
			return C.calc(engineConfig(config), P);
		}, r = calcR();
		var swk = W + '|' + state.cfg + '|' + r.impSum;
		if (state.sw && (!r.sashCustom || (state.swKey && state.swKey !== swk))) { state.sw = null; renderFan(W, H); r = calcR(); }
		if (state.sw) state.swKey = swk;
		var availability = '', invalidType = false;
		state.sashes.forEach(function (s, i) {
			[4,6,8,9].forEach(function (type) { availability += C.typeOk(state.type, r.downHeight, r.sashWidths, i, type) ? 1 : 0; });
			if ((hasH(s) || s.type === 6) && !C.typeOk(state.type, r.downHeight, r.sashWidths, i, s.type)) { s.type = 0; delete s.h; invalidType = true; }
		});
		if (invalidType) {
			state.sashes.forEach(function (s, i) { stulpFix(i); }); portalFix(); renderHandleTypes(); renderHinges(); renderFan(W, H); r = calcR();
		}
		state.sashes.forEach(function (s, i) { if (isFort(s)) s.h = r.fortH[i]; else if (s.type > 7) s.h = r.doorH[i]; });
		lastR = r;
		if (invalidType || availability !== state.fk) { state.fk = availability; renderSashes(); }
		state.sashes.forEach(function (s, i) { var field = $('svc-fh' + i); if (field && hasH(s)) field.value = s.h; });
		$('svc-doorbox').hidden = !state.sashes.some(function (s) { return s.type > 7; });
		$('svc-du').value = state.du; $('svc-dd').value = r.doorDown; $('svc-dd').disabled = state.sashes.some(function (s,i) { return s.type > 7 && C.doorOptions(state.type, r.downHeight, s.type).solid(r.doorH[i]); });
		if (r.bigGlass !== state.big) {
			if (state.big) { state.gout = C.glassList(P.glassOut, r.bigGlass)[0]; state.gin = C.glassList(P.glassIn, r.bigGlass)[0]; }
			state.big = r.bigGlass; renderGlass(); r = calcR();
		}
		lastR = r; renderOptions();
		r.sashWidths.forEach(function (v, i) { var field = $('svc-sw' + i); if (field) field.value = v; });
		var blank = !state.sashes.some(function (s) { return Number(s.type) > 0; }) && r.fan.type !== 2 && r.fan.type !== 4;
		$('svc-seal').disabled = blank;
		$('svc-prof').disabled = blank && !fpOn();
		var bottom = $('svc-bot'), euroBottom = state.type === 78;
        bottom.options[0].text = euroBottom ? 'С водоотводным профилем' : 'С капельником';
        bottom.options[1].text = euroBottom ? 'Без водоотводного профиля' : 'Без капельника';
        bottom.options[3].hidden = bottom.options[4].hidden = !euroBottom;
		[1,2,3,4].forEach(function (n) { $('svc-bot').options[n].disabled = !botOk(n); });
		$('svc-bot').value = botOn();
		var portalBottom = state.sashes.some(function(s){return s.type === 6;});
        $('svc-gd').disabled = botOn() >= 2;
        $('svc-gs').disabled = portalBottom || botOn() >= 2;
        $('svc-gs').checked = state.gs && !portalBottom;
		$('svc-rev').disabled = $('svc-ht').disabled = blank;
		$('svc-handle').disabled = blank || !state.ht;
		if ($('svc-dem')) $('svc-dem').disabled = !state.mnt;
		window.ServerPricing.preview();
		// Sash dimensions do not restrict estimates in the mobile calculator.
		$('svc-warn').replaceChildren();
		$('svc-draw').style.display = ''; draw(r);
	}


	// монтаж / демонтаж (как в программе: objWin.MontagePrice)
	var MNTG = 1600, MNT_NAMES = ['Нет', 'Монтаж окон', 'Монтаж по технологии ILLBRUCK'],
		DEM_NAMES = ['Нет', 'Демонтаж', 'Вырезка и укрепление проёма', 'Сложный демонтаж'], DEM_K = [0, 0.25, 0.6, 0.4];
	var withMnt = ($('svc') && $('svc').getAttribute('data-montage')) !== '0';
	state.mnt = 0; state.dem = 0;
	function vbRound2(x) { var y = x * 100, f = Math.floor(y); if (Math.abs(y - f - 0.5) < 1e-9) return (f % 2 === 0 ? f : f + 1) / 100; return Math.round(y) / 100; }
	function ceil100(x) { return Math.ceil(x / 100 - 1e-9) * 100; }
	function montage(W, H, sn) {
		var S = vbRound2(W * H / 1e6), k = P.coeff * MNTG * S, m = 0, d = 0;
		if (state.mnt) {
			m = ceil100(k * (state.type === 78 ? 1 : 0.85) * (state.mnt === 2 ? 1.5 : 0.8) * (S > 3 ? 1.5 : 1) + (sn || 0) * 100 * P.coeff);
			if (state.dem) d = ceil100(k * DEM_K[state.dem]);
		}
		return { m: m, d: d };
	}
	(function () {
		var ff = document.createElement('fieldset'); ff.id = 'svc-fanbox';
		ff.innerHTML = '<legend>Фрамуга</legend><div class="svc__row"><label>Фрамуга сверху<select id="svc-fan"></select></label><label>Высота фрамуги<select id="svc-fanh"></select></label></div><div class="checkbox-field" id="svc-fannetbox"><input type="checkbox" id="svc-fannet"><label for="svc-fannet">Москитная сетка фрамуги</label></div><div class="svc__row" id="svc-ffrow"><label>Делений по высоте<select id="svc-ffh"></select></label><label>Делений по ширине<select id="svc-ffw"></select></label></div>';
		var sashFs = $('svc-sashes').closest('fieldset');
		sashFs.parentNode.insertBefore(ff, sashFs); // фрамуга над створками
	})();
	if (withMnt) {
		var fs = document.createElement('fieldset'); fs.id = 'svc-mnt';
		fs.innerHTML = '<legend>Монтаж</legend><div class="svc__row"><label>Монтаж<select id="svc-mont"></select></label><label>Демонтаж<select id="svc-dem"></select></label></div>';
		document.querySelector('.svc__form').appendChild(fs);
		var mr = document.createElement('div'); mr.hidden = true; mr.id = 'svc-mntres'; mr.className = 'svc__mnt';
		$('svc-total').parentNode.insertBefore(mr, $('svc-total').nextSibling);
	}

	// инициализация
	var colors = P.colors.map(function (c, i) { return [i + 1, c[0]]; });
	opt($('svc-cin'), colors, state.cin); opt($('svc-cout'), colors, state.cout);
	opt($('svc-handle'), C.HANDLE_COLORS.filter(function (h) { return h !== 'Шампань'; }).map(function (h) { return [h, h]; }), state.handle);
	opt($('svc-du'), C.DOOR_UPS.map(function (label, index) { return [index, label]; }), state.du);
	opt($('svc-dd'), C.DOOR_DOWNS.map(function (label, index) { return [index, label]; }), state.dd);
	autoProf(); autoSeal();
	opt($('svc-prof'), P.profile.map(function (row, index) { return [index, row[0]]; }), state.prof);
	opt($('svc-seal'), SEALS.map(function (row, index) { return [index, row[0]]; }), state.seal);
	opt($('svc-bead'), C.BEADS.map(function (name,index) { return [index,name]; }), state.bead);
	var divisions = [1,2,3,4,5,6,7,8,9,10].map(function (value) { return [value,value]; });
	['flh','flw','ffh','ffw'].forEach(function (name) { opt($('svc-' + name), divisions, 1); });
	state.sashes = defaultSashes(state.cfg);
	renderType(); renderSashes(); update();

	$('svc-type').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state.type = +b.dataset.v; state.fp = null; renderType(); update(); });
	$('svc-cfg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; state.cfg = +b.dataset.v; state.sashes = defaultSashes(state.cfg); renderSashes(); update(); });
	$('svc-material').addEventListener('change', function (e) { state.material = e.target.value; update(); });
	$('svc-glass').addEventListener('change', function (e) { state.glass = e.target.value; update(); });
	$('svc-gout').addEventListener('change', function (e) { state.gout = e.target.value; renderGlass(); update(); });
	$('svc-gin').addEventListener('change', function (e) { state.gin = e.target.value; renderGlass(); update(); });
	$('svc-cin').addEventListener('change', function (e) {
		var value = +e.target.value, both = state.cout === state.cin;
		state.cin = value;
		if (both) { state.cout = value; $('svc-cout').value = value; autoProf(); }
		autoSeal(); update();
	});
	$('svc-cout').addEventListener('change', function (e) { state.cout = +e.target.value; autoProf(); update(); });
	$('svc-prof').addEventListener('change', function (e) { state.prof = optionIndex(e.target.value, P.profile.length, automaticProfile()); update(); });
	$('svc-seal').addEventListener('change', function (e) { state.seal = optionIndex(e.target.value, SEALS.length, automaticSeal()); update(); });
	$('svc-bead').addEventListener('change', function (e) { state.bead = optionIndex(e.target.value, C.BEADS.length, 0); update(); });
	$('svc-hg').addEventListener('change', function (e) { state.hg = optionIndex(e.target.value, C.HINGE_TYPES.length, 0); update(); });
	$('svc-hgc').addEventListener('change', function (e) { state.hgc = e.target.value; state.hgcSet = true; update(); });
	$('svc-fp').addEventListener('change', function (e) { state.fp = e.target.checked; update(); });
	$('svc-nc').addEventListener('change', function (e) { state.nc = optionIndex(e.target.value, P.profile.length - 1, 0); update(); });
	$('svc-fannet').addEventListener('change', function (e) { state.fanNet = e.target.checked; update(); });
	['flh','flw','ffh','ffw'].forEach(function (key) { $('svc-' + key).addEventListener('change', function (e) { state[key] = division(e.target.value); update(); }); });
	$('svc-flt').addEventListener('change', function (e) { state.ft = optionIndex(e.target.value, P.grilling.length, 3); renderGlass(); update(); });
	$('svc-du').addEventListener('change', function (e) { state.du = optionIndex(e.target.value, C.DOOR_UPS.length, 0); update(); });
	$('svc-dd').addEventListener('change', function (e) { state.dd = optionIndex(e.target.value, C.DOOR_DOWNS.length, 1); update(); });
	$('svc-ht').addEventListener('change', function (e) { state.ht = optionIndex(e.target.value, C.HANDLE_TYPES.length, 1); update(); });
	$('svc-gs').addEventListener('change', function (e) { state.gs = e.target.checked; update(); });
	$('svc-gd').addEventListener('change', function (e) { state.gd = e.target.checked; update(); });
	$('svc-rev').addEventListener('change', function (e) { state.rev = e.target.checked; update(); });
	$('svc-bot').addEventListener('change', function (e) { state.bot = optionIndex(e.target.value, 5, 0); update(); });
	$('svc-handle').addEventListener('change', function (e) { state.handle = e.target.value; update(); });
	['svc-w', 'svc-h', 'svc-q'].forEach(function (id) { $(id).addEventListener('input', update); });
	$('svc-fan').addEventListener('change', function (e) { state.fanType = +e.target.value; state.fanH = 0; update(); });
	$('svc-fanh').addEventListener('change', function (e) { state.fanH = +e.target.value; update(); });
	if (withMnt) {
		opt($('svc-mont'), MNT_NAMES.map(function (t, i) { return [i, t]; }), 0);
		opt($('svc-dem'), DEM_NAMES.map(function (t, i) { return [i, t]; }), 0);
		$('svc-mont').addEventListener('change', function (e) { state.mnt = +e.target.value; if (!state.mnt) { state.dem = 0; $('svc-dem').value = 0; } update(); });
		$('svc-dem').addEventListener('change', function (e) { state.dem = +e.target.value; update(); });
		update();
	}
	var bar = document.querySelector('.svc__bar'), res = document.querySelector('.svc__res');
	if (bar && res) {
		bar.addEventListener('click', function (e) {
			e.preventDefault();
			var y = res.getBoundingClientRect().top + window.pageYOffset - 12;
			try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (x) { window.scrollTo(0, y); }
		});
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (en) { bar.classList.toggle('is-hidden', en[0].isIntersecting); }).observe(res);
		}
	}
	// Mobile integration: restore a configuration and return one calculated item.
	window.formatSetWindow = function (order) {
		state.type = order.type; state.material = order.material;
		state.sashes = order.sashes.map(function (s) { return {type:s.type,left:!!s.left,h:hasH(s) && Number.isFinite(s.h) && s.h > 0 ? s.h : undefined,net:s.net === true}; });
		state.sashes.forEach(function (s, i) { if (PAIR[s.type]) stulpFix(i); });
		portalFix(); state.fk = '';
		state.bead = order.type === 78 ? optionIndex(order.bead, C.BEADS.length, 0) : 0;
		state.hg = optionIndex(order.hingeType, C.HINGE_TYPES.length, 0);
		state.hgc = typeof order.hingeColor === 'string' ? order.hingeColor : '';
		state.hgcSet = order.hingeColorAuto !== true && state.hgc !== '';
		state.fp = typeof order.profileFP === 'boolean' ? order.profileFP : null;
		state.nc = order.netColorAuto === true ? null : optionIndex(order.netColor, P.profile.length - 1, null);
		state.fanNet = order.fanNet === true;
		state.flh = division(order.falseHor); state.flw = division(order.falseVert); state.ffh = division(order.falseFanHor); state.ffw = division(order.falseFanVert);
		state.ft = optionIndex(order.falseType, P.grilling.length, 3);
		state.du = optionIndex(order.doorUp, C.DOOR_UPS.length, 0); state.dd = optionIndex(order.doorDown, C.DOOR_DOWNS.length, 1);
		state.cfg = state.sashes.length; state.glass = order.glass;
		state.gout = order.glassOut; state.gin = order.glassIn; state.big = 0; lastR = null;
		state.cin = order.colorIn; state.cout = order.colorOut; state.handle = order.handleColor;
		state.ht = optionIndex(order.handleType, C.HANDLE_TYPES.length, 1);
		state.gs = order.sillGroove !== false; state.gd = order.dripGroove !== false; state.rev = order.reverseBead === true;
		state.bot = order.aluSill ? 4 : order.brassSill ? 3 : order.lowSill ? 2 : order.noDrip ? 1 : 0;
		state.sw = Array.isArray(order.sashWidths) && order.sashWidths.length === state.cfg && order.sashWidths.every(function (v) { return Number.isFinite(v); }) ? order.sashWidths.slice() : null;
		state.swKey = '';
		state.fanType = order.fan.type; state.fanH = order.fan.height;
		state.mnt = order.mnt; state.dem = order.dem;
		state.prof = optionIndex(order.profileColor, P.profile.length, automaticProfile());
		state.seal = optionIndex(order.sealColor, SEALS.length, automaticSeal());
		var fields = {w:order.width,h:order.height,q:order.quant,gout:state.gout,gin:state.gin,
			cin:state.cin,cout:state.cout,handle:state.handle,ht:state.ht,mont:state.mnt,dem:state.dem,prof:state.prof,seal:state.seal,bot:botOn()};
		Object.keys(fields).forEach(function (key) { $('svc-' + key).value = fields[key]; });
		$('svc-gs').checked = state.gs; $('svc-gd').checked = state.gd; $('svc-rev').checked = state.rev;
		renderType(); renderSashes(); update();
	};
	window.formatGetWindow = function () {
		var o = window.svCalcOrder();
		var result = C.calc(engineConfig(o), P);
		return { config: o, one: 0, goods: 0, mount: 0, demo: 0,
			svg: $('svc-draw').innerHTML, sashWidths: result.sashWidths.slice(), fortHeights: result.fortH.slice(), doorHeights: result.doorH.slice(), doorDown: result.doorDown, sqrNet: 0, falseApplied: (o.fan.type ? result.fl.f : []).concat(result.fl.s).some(function (field) { return field.xs.length || field.ys.length; }), beadName: C.BEADS[o.bead], hingeTypeName: C.HINGE_TYPES[o.hingeType], netColorName: P.profile[o.netColor + 1][0], falseName: P.grilling[o.falseType][0], warnings: result.warnings, profileName: P.profile[o.profileColor][0], sealName: SEALS[o.sealColor][0], finish: P.colors[o.colorIn - 1][0] + ' / ' + P.colors[o.colorOut - 1][0] };
	};

	window.formatUpdatePrices = function (prices, config) {
		var old = Object.assign({}, config || window.svCalcOrder());
		var previousProfile = P.profile[optionIndex(old.profileColor, P.profile.length, -1)];
		var previousNet = P.profile[optionIndex(old.netColor, P.profile.length - 1, -2) + 1];
		var previousFalse = P.grilling[optionIndex(old.falseType, P.grilling.length, 3)];
		P = prices;
		window.SV_PRICES = prices;
		if (previousProfile) {
			var mappedProfile = P.profile.findIndex(function (row) { return row[0] === previousProfile[0]; });
			old.profileColor = mappedProfile >= 0 ? mappedProfile : undefined;
		}
		if (previousNet && old.netColorAuto !== true) { var netIndex = P.profile.findIndex(function (row) { return row[0] === previousNet[0]; }); old.netColor = netIndex > 0 ? netIndex - 1 : undefined; }
		if (previousFalse) { var falseIndex = P.grilling.findIndex(function (row) { return row[0] === previousFalse[0]; }); old.falseType = falseIndex >= 0 ? falseIndex : 3; }
		opt($('svc-prof'), P.profile.map(function (row, index) { return [index, row[0]]; }), old.profileColor);
        remapPictures(P);
		var colors = P.colors.map(function (c, i) { return [i + 1, c[0]]; });
		opt($('svc-cin'), colors, old.colorIn);
		opt($('svc-cout'), colors, old.colorOut);
		window.formatSetWindow(old);
	};})();



