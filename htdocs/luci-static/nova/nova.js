/*
 * luci-theme-nova runtime: animated backgrounds, style switcher, live dashboard.
 * Licensed to the public under the Apache License 2.0.
 */
(function () {
	'use strict';

	var doc = document, root = doc.documentElement;
	var PAL = {
		hud:    { c1: '#00e5ff', c2: '#ffb020', c3: '#3dffb0' },
		nebula: { c1: '#8b6bff', c2: '#ff4fd8', c3: '#22d3ee' },
		cyber:  { c1: '#00f0ff', c2: '#ff2a8a', c3: '#f5ff3b' }
	};
	var ORDER = ['hud', 'nebula', 'cyber'];
	var $ = function (s, c) { return (c || doc).querySelector(s); };
	var rnd = function (a, b) { return a + Math.random() * (b - a); };
	var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

	function variant() { return root.getAttribute('data-nx') || 'hud'; }
	function pal() { return PAL[variant()] || PAL.hud; }
	function fxOn() { return root.getAttribute('data-nx-fx') !== 'off'; }
	function rgba(hex, a) {
		var n = parseInt(hex.slice(1), 16);
		return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
	}
	function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

	/* ------------------------------------------------------------ controls */
	function setVariant(v) {
		if (root.hasAttribute('data-nx-fixed')) return;
		root.setAttribute('data-nx', v);
		store('nx-variant', v);
		bg.reset();
		doc.dispatchEvent(new CustomEvent('nx-variant'));
	}

	var vb = $('#nx-variant');
	if (vb) vb.addEventListener('click', function () {
		setVariant(ORDER[(ORDER.indexOf(variant()) + 1) % ORDER.length]);
	});
	Array.prototype.forEach.call(doc.querySelectorAll('.nx-dot'), function (d) {
		d.addEventListener('click', function () { setVariant(d.getAttribute('data-v')); });
	});
	var fb = $('#nx-fx');
	if (fb) fb.addEventListener('click', function () {
		if (fxOn()) { root.setAttribute('data-nx-fx', 'off'); store('nx-fx', 'off'); }
		else { root.removeAttribute('data-nx-fx'); store('nx-fx', 'on'); bg.reset(); }
	});

	var onScroll = function () { root.classList.toggle('nx-scrolled', (window.scrollY || 0) > 8); };
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	var clk = $('#nx-clock');
	if (clk) {
		var tick = function () {
			var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
			clk.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
		};
		tick(); setInterval(tick, 1000);
	}

	/* ------------------------------------------------------------ background */
	var bg = (function () {
		var cv = $('#nx-bg');
		if (!cv || !cv.getContext) return { reset: function () {} };
		var cx = cv.getContext('2d'), W = 0, H = 0, parts = [], hexes = [];
		var mouse = { x: -999, y: -999 }, last = 0, running = false;
		var mobile = Math.min(screen.width, screen.height) < 700;
		var frameGap = mobile ? 33 : 16;

		function resize() {
			var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
			W = window.innerWidth; H = window.innerHeight;
			cv.width = W * dpr; cv.height = H * dpr;
			cx.setTransform(dpr, 0, 0, dpr, 0, 0);
			init();
		}
		function init() {
			var n = Math.round(W * H / (mobile ? 22000 : 14000));
			parts = [];
			for (var i = 0; i < n; i++)
				parts.push({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-.3, .3), vy: rnd(-.3, .3), r: rnd(.6, 2), c: Math.random() < .5 });
			hexes = [];
			var s = mobile ? 30 : 26, hw = s * Math.sqrt(3);
			for (var r = 0; r * s * 1.5 < H + s; r++)
				for (var c = 0; c * hw < W + hw; c++)
					hexes.push({ x: c * hw + (r % 2 ? hw / 2 : 0), y: r * s * 1.5, a: 0, s: s - 2 });
		}
		function hex(x, y, s) {
			cx.beginPath();
			for (var i = 0; i < 6; i++) {
				var a = Math.PI / 3 * i + Math.PI / 6;
				cx.lineTo(x + s * Math.cos(a), y + s * Math.sin(a));
			}
			cx.closePath();
		}

		function hud(t, P) {
			var g = cx.createRadialGradient(W * .65, H * .25, 0, W * .65, H * .25, Math.max(W, H) * .75);
			g.addColorStop(0, 'rgba(0,90,130,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
			cx.fillStyle = g; cx.fillRect(0, 0, W, H);
			for (var k = 0; k < 3; k++) if (Math.random() < .5 && hexes.length) hexes[(Math.random() * hexes.length) | 0].a = 1;
			var sy = (t * .12) % (H + 200) - 100;
			cx.lineWidth = 1;
			for (var i = 0; i < hexes.length; i++) {
				var h = hexes[i], near = Math.abs(h.y - sy) < 40 ? .3 : 0;
				h.a *= .975;
				hex(h.x, h.y, h.s);
				cx.strokeStyle = rgba(P.c1, .045 + h.a * .45 + near);
				cx.stroke();
				if (h.a > .3) { cx.fillStyle = rgba(P.c1, h.a * .07); cx.fill(); }
			}
			var sg = cx.createLinearGradient(0, sy - 60, 0, sy + 2);
			sg.addColorStop(0, rgba(P.c1, 0)); sg.addColorStop(1, rgba(P.c1, .1));
			cx.fillStyle = sg; cx.fillRect(0, sy - 60, W, 62);
			var R = Math.min(220, W * .3), ox = W - R * .55, oy = H - R * .55;
			cx.save(); cx.translate(ox, oy);
			for (var r = R / 4; r <= R; r += R / 4) { cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.strokeStyle = rgba(P.c1, .1); cx.stroke(); }
			if (cx.createConicGradient) {
				var cg = cx.createConicGradient(t / 1400 - .9, 0, 0);
				cg.addColorStop(0, rgba(P.c1, 0)); cg.addColorStop(.14, rgba(P.c1, .22)); cg.addColorStop(.1401, rgba(P.c1, 0));
				cx.fillStyle = cg; cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.fill();
			}
			cx.restore();
		}

		function nebula(t, P) {
			var blobs = [[.2, .2, P.c1, .26], [.85, .15, P.c2, .16], [.7, .9, P.c3, .12]];
			for (var b = 0; b < blobs.length; b++) {
				var x = W * blobs[b][0] + Math.sin(t / 4000 + b * 2) * 80, y = H * blobs[b][1] + Math.cos(t / 5000 + b) * 60;
				var g = cx.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * .45);
				g.addColorStop(0, rgba(blobs[b][2], blobs[b][3])); g.addColorStop(1, rgba(blobs[b][2], 0));
				cx.fillStyle = g; cx.fillRect(0, 0, W, H);
			}
			var i, j, p;
			for (i = 0; i < parts.length; i++) {
				p = parts[i];
				var dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
				if (d < 160 && d > 1) { p.vx += dx / d * .02; p.vy += dy / d * .02; }
				p.vx *= .99; p.vy *= .99; p.x += p.vx + .05; p.y += p.vy;
				if (p.x < 0) p.x = W; if (p.x > W) p.x = 0; if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
			}
			cx.lineWidth = .8;
			for (i = 0; i < parts.length; i++) for (j = i + 1; j < parts.length; j++) {
				var a = parts[i], c = parts[j], ex = a.x - c.x, ey = a.y - c.y;
				if (ex > 120 || ex < -120 || ey > 120 || ey < -120) continue;
				var dd = Math.sqrt(ex * ex + ey * ey);
				if (dd < 120) { cx.strokeStyle = 'rgba(170,140,255,' + ((1 - dd / 120) * .22).toFixed(3) + ')'; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(c.x, c.y); cx.stroke(); }
			}
			for (i = 0; i < parts.length; i++) {
				p = parts[i];
				cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7);
				cx.fillStyle = p.c ? '#c9b8ff' : '#ff9be9';
				cx.shadowColor = cx.fillStyle; cx.shadowBlur = mobile ? 0 : 8; cx.fill();
			}
			cx.shadowBlur = 0;
		}

		function cyber(t, P) {
			var hz = H * .58, sky = cx.createLinearGradient(0, 0, 0, hz);
			sky.addColorStop(0, '#0b0118'); sky.addColorStop(1, '#360a48');
			cx.fillStyle = sky; cx.fillRect(0, 0, W, hz);
			var sx = W * .62, sr = Math.min(W, H) * .22;
			var sg = cx.createLinearGradient(0, hz - sr * 1.4, 0, hz);
			sg.addColorStop(0, 'rgba(255,214,0,.3)'); sg.addColorStop(1, rgba(P.c2, .32));
			cx.save(); cx.beginPath(); cx.arc(sx, hz, sr * 1.3, Math.PI, 0); cx.clip();
			cx.fillStyle = sg; cx.fillRect(sx - sr * 1.4, hz - sr * 1.4, sr * 2.8, sr * 1.4);
			cx.fillStyle = '#2a0838';
			for (var i = 0; i < 8; i++) cx.fillRect(sx - sr * 1.4, hz - i * i * 3 - 6 - ((t / 60) % 6), sr * 2.8, 2 + i * .6);
			cx.restore();
			cx.fillStyle = '#0d0120'; cx.fillRect(0, hz, W, H - hz);
			cx.strokeStyle = rgba(P.c2, .5); cx.lineWidth = 1;
			cx.shadowColor = P.c2; cx.shadowBlur = mobile ? 0 : 8;
			var vx = W / 2;
			for (i = -24; i <= 24; i++) { cx.beginPath(); cx.moveTo(vx + i * 14, hz); cx.lineTo(vx + i * W / 10, H); cx.stroke(); }
			var ph = (t / 900) % 1;
			for (i = 0; i < 16; i++) {
				var z = (i + ph) / 16, y = hz + (H - hz) * z * z;
				cx.globalAlpha = z; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke();
			}
			cx.globalAlpha = 1; cx.shadowBlur = 0;
			var hg = cx.createLinearGradient(0, hz - 40, 0, hz + 40);
			hg.addColorStop(0, rgba(P.c2, 0)); hg.addColorStop(.5, rgba(P.c2, .32)); hg.addColorStop(1, rgba(P.c2, 0));
			cx.fillStyle = hg; cx.fillRect(0, hz - 40, W, 80);
			for (i = 0; i < parts.length; i += 2) {
				var p = parts[i];
				p.y += 3 + p.r * 2;
				if (p.y > H) { p.y = -20; p.x = rnd(0, W); }
				cx.fillStyle = p.c ? rgba(P.c1, .35) : rgba(P.c2, .3);
				cx.fillRect(p.x, p.y, 1, 10 + p.r * 6);
			}
		}

		function frame(t) {
			if (!fxOn() || doc.hidden) { running = false; return; }
			requestAnimationFrame(frame);
			if (t - last < frameGap) return;
			last = t;
			cx.clearRect(0, 0, W, H);
			var v = variant(), P = pal();
			if (v === 'nebula') nebula(t, P); else if (v === 'cyber') cyber(t, P); else hud(t, P);
		}
		function start() { if (!running && fxOn() && !doc.hidden) { running = true; requestAnimationFrame(frame); } }

		window.addEventListener('resize', resize);
		window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
		doc.addEventListener('visibilitychange', start);
		resize(); start();
		return { reset: function () { init(); start(); } };
	})();

	/* ------------------------------------------------------------ live data */
	if (!window.L || doc.body.classList.contains('nx-blank') || !$('.nx-app')) return;

	Promise.all([L.require('rpc'), L.require('fs')]).then(function (mods) {
		var rpc = mods[0], fs = mods[1];
		var R = function (p, d) { return L.resolveDefault(p, d); };
		var ZH = /^zh/i.test(root.lang || '');
		var T = function (en, zh) { var t = _(en); return (t === en && ZH) ? zh : t; };
		var call = {
			info:    rpc.declare({ object: 'system', method: 'info' }),
			board:   rpc.declare({ object: 'system', method: 'board' }),
			cpu:     rpc.declare({ object: 'luci', method: 'getCPUUsage' }),
			temp:    rpc.declare({ object: 'luci', method: 'getTempInfo' }),
			online:  rpc.declare({ object: 'luci', method: 'getOnlineUsers' }),
			rt:      rpc.declare({ object: 'luci', method: 'getRealtimeStats', params: [ 'mode', 'device' ], expect: { result: [] } }),
			leases:  rpc.declare({ object: 'luci-rpc', method: 'getDHCPLeases', params: [ 'family' ], expect: { dhcp_leases: [] } }),
			ifaces:  rpc.declare({ object: 'network.interface', method: 'dump', expect: { 'interface': [] } })
		};

		/* CPU usage: autocore's luci.getCPUUsage when present, otherwise /proc/stat deltas */
		var prevStat = null, hasAuto = null;
		function cpuUsage() {
			var viaStat = function () {
				return R(fs.read('/proc/stat'), null).then(function (s) {
					if (!s) return null;
					var f = s.split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
					var idle = f[3] + (f[4] || 0), tot = f.reduce(function (a, b) { return a + b; }, 0);
					var out = null;
					if (prevStat && tot > prevStat.tot) out = 100 * (1 - (idle - prevStat.idle) / (tot - prevStat.tot));
					prevStat = { idle: idle, tot: tot };
					return out;
				});
			};
			if (hasAuto === false) return viaStat();
			return R(call.cpu(), null).then(function (r) {
				var m = r && r.cpuusage && String(r.cpuusage).match(/(\d+(?:\.\d+)?)\s*%/);
				if (m) { hasAuto = true; return +m[1]; }
				hasAuto = false; return viaStat();
			});
		}

		/* sidebar mini meters */
		var mini = $('#nx-mini');
		function pollMini() {
			if (doc.hidden) return;
			Promise.all([cpuUsage(), R(call.info(), null)]).then(function (r) {
				var cpu = r[0], info = r[1];
				if (cpu == null && !info) return;
				mini.hidden = false;
				if (cpu != null) { $('#nx-mini-cpu').textContent = Math.round(cpu) + '%'; $('#nx-mini-cpu-b').style.width = clamp(cpu, 1, 100) + '%'; }
				if (info && info.memory) {
					var m = info.memory, used = 100 * (1 - (m.available || (m.free + (m.buffered || 0) + (m.cached || 0))) / m.total);
					$('#nx-mini-mem').textContent = Math.round(used) + '%'; $('#nx-mini-mem-b').style.width = clamp(used, 1, 100) + '%';
				}
			});
		}
		if (mini) { pollMini(); setInterval(pollMini, 3000); }

		if ((L.env.dispatchpath || []).join('/') === 'admin/status/overview') dashboard();

		/* -------------------------------------------------------- dashboard */
		function dashboard() {
			var view = $('#view');
			if (!view) return;
			var SVGNS = 'http://www.w3.org/2000/svg';
			var IC = {
				chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
				topo: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5L6.5 17M12 11.5l5.5 5.5"/>'
			};
			var ic = function (k) { return '<svg class="nx-ic" viewBox="0 0 24 24">' + IC[k] + '</svg>'; };
			var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

			var el = doc.createElement('div');
			el.className = 'nx-dash';
			el.innerHTML =
				'<div class="nx-card nx-hero nx-s12" style="--i:0">' +
					'<div class="nx-core"><i class="r1"></i><i class="r2"></i><i class="r3"></i><svg viewBox="0 0 24 24"><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 17h.01M10 17h.01M7 13l-2-8M17 13l2-8"/></svg></div>' +
					'<div class="nx-hero-t"><h2 class="nx-glitch" id="nxd-model">&nbsp;</h2><p id="nxd-sub"></p><div class="nx-chips" id="nxd-chips"></div></div>' +
					'<div class="nx-kv">' +
						'<div>' + esc(T('Uptime', '运行时间')) + '<b id="nxd-up">-</b></div>' +
						'<div>' + esc(T('Load Average', '平均负载')) + '<b id="nxd-load">-</b></div>' +
						'<div>' + esc(T('Online devices', '在线设备')) + '<b id="nxd-cli">-</b></div>' +
						'<div>WAN IPv4<b id="nxd-wan" style="font-size:16px">-</b></div>' +
					'</div>' +
				'</div>' +
				gauge('cpu', 'CPU', 1) + gauge('mem', T('Memory', '内存'), 2) + gauge('disk', T('Storage', '存储'), 3) + gauge('conn', T('Active Connections', '活动连接'), 4) +
				'<div class="nx-card nx-s8" style="--i:5"><h3>' + ic('chart') + esc(T('Realtime Traffic', '实时流量')) +
					'<span class="nx-tag"><span class="nx-live"></span>LIVE <select class="nx-sel cbi-input-select" id="nxd-dev"></select></span></h3>' +
					'<canvas class="nx-chart" id="nxd-chart"></canvas>' +
					'<div class="nx-legend"><div><i style="background:var(--nx-c1)"></i>' + esc(T('Inbound', '下载')) + '<b id="nxd-rx">-</b></div>' +
					'<div><i style="background:var(--nx-c2)"></i>' + esc(T('Outbound', '上传')) + '<b id="nxd-tx">-</b></div>' +
					'<div>' + esc(T('Peak', '峰值')) + '<b id="nxd-peak">-</b></div></div>' +
				'</div>' +
				'<div class="nx-card nx-s4" style="--i:6"><h3>' + ic('topo') + esc(T('Network', '网络拓扑')) + '<span class="nx-tag" id="nxd-ncount"></span></h3>' +
					'<svg class="nx-topo" id="nxd-topo" viewBox="0 0 300 250"></svg></div>';
			view.parentNode.insertBefore(el, view);

			function gauge(k, label, i) {
				return '<div class="nx-card nx-s3" style="--i:' + i + '"><div class="nx-gauge"><div class="nx-g" data-g="' + k + '"></div>' +
					'<div><div class="l">' + esc(label) + '</div><div class="v" id="nxd-' + k + '-v">-</div><div class="s" id="nxd-' + k + '-s">&nbsp;</div></div></div>' +
					'<canvas class="nx-spark" data-s="' + k + '"></canvas></div>';
			}

			/* gauges */
			var G = {}, HIST = {};
			Array.prototype.forEach.call(el.querySelectorAll('.nx-g'), function (g, idx) {
				var k = g.getAttribute('data-g'), C = 2 * Math.PI * 32, col = idx % 2 ? 'var(--nx-c2)' : 'var(--nx-c1)';
				g.innerHTML = '<svg viewBox="0 0 82 82"><circle class="tick" cx="41" cy="41" r="39.5" fill="none" stroke="' + col + '" stroke-opacity=".5" stroke-width="2" stroke-dasharray="1 5"/>' +
					'<circle cx="41" cy="41" r="32" fill="none" stroke="rgba(128,128,160,.15)" stroke-width="6"/>' +
					'<circle class="arc" cx="41" cy="41" r="32" fill="none" stroke="' + col + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" style="filter:drop-shadow(0 0 5px ' + col + ')"/></svg><em>0%</em>';
				HIST[k] = [];
				G[k] = function (pct, v, s) {
					pct = clamp(pct || 0, 0, 100);
					g.querySelector('.arc').style.strokeDashoffset = C * (1 - pct / 100);
					g.querySelector('em').textContent = Math.round(pct) + '%';
					if (v != null) $('#nxd-' + k + '-v').textContent = v;
					if (s != null) $('#nxd-' + k + '-s').textContent = s;
					HIST[k].push(pct); if (HIST[k].length > 40) HIST[k].shift();
					spark(k, idx % 2);
				};
			});
			function spark(k, alt) {
				var cv = el.querySelector('.nx-spark[data-s="' + k + '"]'), d = HIST[k];
				if (!cv || d.length < 2) return;
				var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
				cv.width = w * dpr; cv.height = h * dpr;
				var x = cv.getContext('2d'), col = alt ? pal().c2 : pal().c1, mx = Math.max(10, Math.max.apply(null, d) * 1.2);
				x.scale(dpr, dpr); x.beginPath();
				d.forEach(function (v, i) { var px = i / 39 * w, py = h - 2 - v / mx * (h - 4); i ? x.lineTo(px, py) : x.moveTo(px, py); });
				x.strokeStyle = col; x.lineWidth = 1.5; x.shadowColor = col; x.shadowBlur = 6; x.stroke(); x.shadowBlur = 0;
				x.lineTo((d.length - 1) / 39 * w, h); x.lineTo(0, h);
				var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, rgba(col, .25)); gr.addColorStop(1, rgba(col, 0));
				x.fillStyle = gr; x.fill();
			}

			var fmtB = function (kb) { var u = ['K', 'M', 'G', 'T'], i = 0; while (kb >= 1024 && i < 3) { kb /= 1024; i++; } return kb.toFixed(kb < 10 ? 1 : 0) + u[i]; };
			var fmtRate = function (bps) {
				var u = ['bps', 'Kbps', 'Mbps', 'Gbps'], i = 0, v = bps * 8;
				while (v >= 1000 && i < 3) { v /= 1000; i++; }
				return v.toFixed(v < 10 ? 2 : 1) + ' ' + u[i];
			};
			var uptime = function (s) {
				var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
				return (d ? d + '<small>d</small>' : '') + h + '<small>h</small>' + m + '<small>m</small>';
			};

			/* static-ish info */
			var wanDev = null;
			Promise.all([R(call.board(), {}), R(call.ifaces(), []), R(call.temp(), null)]).then(function (r) {
				var b = r[0], ifs = r[1], t = r[2];
				var model = b.model || b.hostname || 'OpenWrt';
				var h2 = $('#nxd-model'); h2.textContent = model; h2.setAttribute('data-text', model);
				var rel = b.release || {};
				$('#nxd-sub').textContent = [ (rel.distribution || 'OpenWrt') + ' ' + (rel.version || ''), rel.target, b.system, 'Kernel ' + (b.kernel || '') ].filter(Boolean).join(' · ');

				var wan = null, wan6 = null, best = -1;
				ifs.forEach(function (i) {
					var def4 = (i.route || []).filter(function (rt) { return rt.target === '0.0.0.0' && rt.mask === 0; });
					var def6 = (i.route || []).some(function (rt) { return rt.target === '::' && rt.mask === 0; });
					var name = i['interface'] || '', sc = 0;
					if (name === 'wan') sc += 8; else if (/^wan/.test(name)) sc += 4;
					if (/^(pppoe|dhcp|static)$/.test(i.proto) && name === 'wan') sc += 2;
					if (i.proto === 'pppoe') sc += 2;
					if (def4.length) sc += 3 - Math.min(2, (def4[0].metric || 0) / 50);
					if (!i.up) sc -= 10;
					if (name === 'loopback' || name === 'lan') sc -= 20;
					if (sc > best) { best = sc; wan = i; }
					if (i.up && def6 && !wan6) wan6 = i;
				});
				if (best < 0) wan = null;
				var chips = [];
				chips.push(wan && wan.up ? '<span class="nx-chip ok">● ' + esc(T('Connected', '已连接')) + ' · ' + esc((wan.proto || '').toUpperCase()) + '</span>'
					: '<span class="nx-chip bad">● ' + esc(T('Not connected', '未连接')) + '</span>');
				if (wan6) chips.push('<span class="nx-chip">IPv6</span>');
				if (t && t.tempinfo) chips.push('<span class="nx-chip">' + esc(t.tempinfo) + '</span>');
				$('#nxd-chips').innerHTML = chips.join('');
				var a4 = wan && wan['ipv4-address'] && wan['ipv4-address'][0];
				$('#nxd-wan').textContent = a4 ? a4.address : '-';

				/* traffic device selector */
				var sel = $('#nxd-dev'), seen = {};
				wanDev = wan ? (wan.l3_device || wan.device) : null;
				ifs.forEach(function (i) {
					var d = i.l3_device || i.device;
					if (!d || seen[d] || i['interface'] === 'loopback') return;
					seen[d] = 1;
					var o = doc.createElement('option'); o.value = d; o.textContent = i['interface'] + ' (' + d + ')';
					sel.appendChild(o);
				});
				if (!wanDev && sel.options.length) wanDev = sel.options[0].value;
				if (wanDev) sel.value = wanDev;
				sel.addEventListener('change', function () { wanDev = sel.value; RX = []; TX = []; peak = 0; pollTraffic(); });
				pollTraffic();
			});

			function pollInfo() {
				if (doc.hidden) return;
				Promise.all([cpuUsage(), R(call.info(), null), R(call.online(), null), R(call.leases(4), []),
					R(fs.read('/proc/sys/net/netfilter/nf_conntrack_count'), null), R(fs.read('/proc/sys/net/netfilter/nf_conntrack_max'), null)
				]).then(function (r) {
					var cpu = r[0], info = r[1], on = r[2], leases = r[3], cc = parseInt(r[4], 10), cm = parseInt(r[5], 10);
					if (cpu != null) G.cpu(cpu, Math.round(cpu) + '%', (navigator.hardwareConcurrency ? '' : '') + (info ? 'Load ' + (info.load[0] / 65536).toFixed(2) : ''));
					if (info) {
						var m = info.memory, avail = m.available || (m.free + (m.buffered || 0) + (m.cached || 0)), used = m.total - avail;
						G.mem(100 * used / m.total, fmtB(used / 1024) + '/' + fmtB(m.total / 1024), T('Available', '可用') + ' ' + fmtB(avail / 1024));
						if (info.root && info.root.total) G.disk(100 * info.root.used / info.root.total, fmtB(info.root.used) + '/' + fmtB(info.root.total), 'overlay');
						$('#nxd-up').innerHTML = uptime(info.uptime);
						$('#nxd-load').textContent = info.load.map(function (l) { return (l / 65536).toFixed(2); }).slice(0, 2).join(' / ');
					}
					if (!isNaN(cc)) G.conn(cm ? 100 * cc / cm : 0, cc.toLocaleString(), cm ? 'max ' + cm.toLocaleString() : '');
					var n = (on && on.onlineusers != null) ? on.onlineusers : leases.length;
					$('#nxd-cli').textContent = n;
					topo(leases);
				});
			}
			pollInfo(); setInterval(pollInfo, 3000);

			/* topology */
			var topoKey = '';
			function topo(leases) {
				var list = leases.slice().sort(function (a, b) { return (b.hostname ? 1 : 0) - (a.hostname ? 1 : 0); }).slice(0, 6);
				var key = list.map(function (l) { return l.macaddr; }).join();
				$('#nxd-ncount').textContent = leases.length + ' DHCP';
				if (key === topoKey) return;
				topoKey = key;
				var svg = $('#nxd-topo'), n = list.length, out = [];
				out.push('<path id="nxp0" class="lk" d="M150 38 L150 100"/>');
				var pts = list.map(function (l, i) {
					var a = n === 1 ? Math.PI / 2 : Math.PI * (0.9 - 0.8 * i / (n - 1));
					return { x: 150 + Math.cos(a) * 118, y: 136 + Math.sin(a) * 78, l: l };
				});
				pts.forEach(function (p, i) { out.push('<path id="nxp' + (i + 1) + '" class="lk" d="M150 136 Q' + ((150 + p.x) / 2) + ' ' + (p.y - 10) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + '"/>'); });
				out.push('<circle class="halo" cx="150" cy="118" r="22"/>');
				out.push('<circle class="nd" cx="150" cy="26" r="12"/><text x="150" y="10">INTERNET</text>');
				out.push('<circle class="nd" cx="150" cy="118" r="18" style="stroke-width:2.5"/><text x="150" y="121" style="fill:var(--nx-c1);font-size:7.5px;font-weight:700">ROUTER</text>');
				pts.forEach(function (p, i) {
					var name = (p.l.hostname || p.l.ipaddr || '?').replace(/[-_].*$/, '').slice(0, 10);
					out.push('<circle class="nd ' + (i % 2 ? '' : 'nd2') + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="8"><title>' + esc((p.l.hostname || '') + ' ' + p.l.ipaddr) + '</title></circle>');
					out.push('<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 21).toFixed(1) + '">' + esc(name) + '</text>');
				});
				var pk = function (cls, path, dur, rev, begin) {
					return '<circle class="' + cls + '" r="2.6"><animateMotion dur="' + dur + 's" begin="' + (begin || 0) + 's" repeatCount="indefinite"' +
						(rev ? ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : '') + '><mpath href="#' + path + '"/></animateMotion></circle>';
				};
				out.push(pk('pk', 'nxp0', 1.2, false), pk('pk2', 'nxp0', 1.6, true, .6));
				pts.forEach(function (p, i) { out.push(pk(i % 2 ? 'pk2' : 'pk', 'nxp' + (i + 1), (1.1 + (i * .37) % 1.4).toFixed(2), i % 3 === 1, (i * .3).toFixed(1))); });
				svg.innerHTML = out.join('');
			}

			/* realtime traffic chart */
			var RX = [], TX = [], peak = 0, shift = 0, shiftAt = 0, lastTs = 0, N = 60;
			var cc = $('#nxd-chart');
			function pollTraffic() {
				if (!wanDev || doc.hidden) return;
				R(call.rt('interface', wanDev), []).then(function (d) {
					if (!d || d.length < 2) return;
					var rx = [], tx = [];
					for (var i = 1; i < d.length; i++) {
						var dt = (d[i][0] - d[i - 1][0]) || 1;
						rx.push(Math.max(0, (d[i][1] - d[i - 1][1]) / dt));
						tx.push(Math.max(0, (d[i][3] - d[i - 1][3]) / dt));
					}
					var newest = d[d.length - 1][0], added = lastTs ? clamp(newest - lastTs, 0, 4) : 0;
					lastTs = newest;
					RX = rx.slice(-N); TX = tx.slice(-N);
					peak = Math.max(peak, Math.max.apply(null, RX), Math.max.apply(null, TX));
					$('#nxd-rx').textContent = fmtRate(RX[RX.length - 1] || 0);
					$('#nxd-tx').textContent = fmtRate(TX[TX.length - 1] || 0);
					$('#nxd-peak').textContent = fmtRate(peak);
					if (added) { shift = added; shiftAt = performance.now(); }
					if (!fxOn()) drawChart(performance.now());
				});
			}
			setInterval(pollTraffic, 2000);

			function drawChart(now) {
				if (!cc) return;
				var dpr = window.devicePixelRatio || 1, w = cc.clientWidth, h = cc.clientHeight;
				if (!w || !h) return;
				if (cc.width !== Math.round(w * dpr) || cc.height !== Math.round(h * dpr)) { cc.width = Math.round(w * dpr); cc.height = Math.round(h * dpr); }
				var x = cc.getContext('2d'), P = pal();
				x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
				var step = w / (N - 2), prog = fxOn() ? clamp((now - shiftAt) / 2000, 0, 1) : 1;
				var off = shift * step * (1 - (1 - Math.pow(1 - prog, 3)));
				var mx = Math.max(1, Math.max.apply(null, RX.concat(TX)) * 1.25);
				x.strokeStyle = rgba(P.c1, .08); x.lineWidth = 1;
				for (var gy = 1; gy < 5; gy++) { x.beginPath(); x.moveTo(0, h * gy / 5); x.lineTo(w, h * gy / 5); x.stroke(); }
				for (var gx = 0; gx < N; gx += 6) { var px0 = w - gx * step; x.beginPath(); x.moveTo(px0, 0); x.lineTo(px0, h); x.stroke(); }
				x.fillStyle = rgba(P.c1, .5); x.font = '10px ' + getComputedStyle(root).getPropertyValue('--nx-num');
				x.fillText(fmtRate(mx * .8), 4, h * .2 - 4);
				[[RX, P.c1], [TX, P.c2]].forEach(function (s) {
					var d = s[0], col = s[1], L2 = d.length;
					if (L2 < 2) return;
					var X = function (i) { return w - (L2 - 1 - i) * step + off; }, Y = function (v) { return h - 4 - v / mx * (h - 8); };
					x.beginPath(); x.moveTo(X(0), Y(d[0]));
					for (var i = 1; i < L2; i++) { var mxp = (X(i - 1) + X(i)) / 2; x.bezierCurveTo(mxp, Y(d[i - 1]), mxp, Y(d[i]), X(i), Y(d[i])); }
					x.save(); x.strokeStyle = col; x.lineWidth = 2; x.shadowColor = col; x.shadowBlur = 12; x.stroke(); x.restore();
					x.lineTo(X(L2 - 1), h); x.lineTo(X(0), h); x.closePath();
					var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(col, .3)); g.addColorStop(1, rgba(col, 0));
					x.fillStyle = g; x.fill();
					var lx = X(L2 - 1), ly = Y(d[L2 - 1]), pr = (now / 700) % 1;
					x.beginPath(); x.arc(lx, ly, 3.5, 0, 7); x.fillStyle = col; x.fill();
					if (fxOn()) { x.beginPath(); x.arc(lx, ly, 3.5 + pr * 12, 0, 7); x.strokeStyle = rgba(col, 1 - pr); x.lineWidth = 1.5; x.stroke(); }
				});
				if (fxOn()) {
					var sx = (now / 14) % (w + 80);
					var sg = x.createLinearGradient(sx - 70, 0, sx, 0); sg.addColorStop(0, rgba(P.c1, 0)); sg.addColorStop(1, rgba(P.c1, .12));
					x.fillStyle = sg; x.fillRect(sx - 70, 0, 70, h);
				}
			}
			(function loop(t) {
				requestAnimationFrame(loop);
				if (fxOn() && !doc.hidden) drawChart(t);
			})(0);
			doc.addEventListener('nx-variant', function () {
				drawChart(performance.now());
				Object.keys(HIST).forEach(function (k, i) { spark(k, i % 2); });
			});
			window.addEventListener('resize', function () { drawChart(performance.now()); });
		}
	});
})();
