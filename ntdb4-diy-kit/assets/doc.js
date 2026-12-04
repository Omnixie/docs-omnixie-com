/* NTDB4 使用说明：日间 / 夜间模式、记住选的语言、连接图放大查看（全屏、缩放、拖动平移） */
(function () {
	var zh = (document.documentElement.lang || "").indexOf("zh") === 0;
	var T = zh ? { zoom: "放大查看", close: "关闭", zin: "放大", zout: "缩小", fit: "适应窗口", one: "原始大小", hint: "滚轮或双指缩放 · 拖动平移 · 双击切换大小 · Esc 关闭" }
		: { zoom: "Enlarge", close: "Close", zin: "Zoom in", zout: "Zoom out", fit: "Fit to window", one: "Actual size", hint: "Scroll or pinch to zoom · drag to pan · double-click to toggle · Esc to close" };

	// ---- 日间 / 夜间模式（记在浏览器里，下次打开沿用） ----
	var tb = document.getElementById("themeBtn");
	if (tb) tb.addEventListener("click", function (e) {
		e.preventDefault();
		var t = document.documentElement.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
		document.documentElement.setAttribute("data-bs-theme", t);
		try { localStorage.setItem("omxDocTheme", t); } catch (x) { }
	});

	// ---- 语言菜单：记住选的语言，下次从网站首页进来直接打开这个语言 ----
	document.querySelectorAll("[data-lang]").forEach(function (a) {
		a.addEventListener("click", function () { try { localStorage.setItem("omxDocLang", a.getAttribute("data-lang")); } catch (x) { } });
	});

	// ---- 连接图放大查看 ----
	var IC = {
		max: '<path d="M4 8v-2a2 2 0 0 1 2 -2h2"/><path d="M4 16v2a2 2 0 0 0 2 2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M16 20h2a2 2 0 0 0 2 -2v-2"/>',
		plus: '<path d="M12 5l0 14"/><path d="M5 12l14 0"/>', minus: '<path d="M5 12l14 0"/>',
		fit: '<path d="M4 4l5 5"/><path d="M20 4l-5 5"/><path d="M4 20l5 -5"/><path d="M20 20l-5 -5"/><path d="M9 4h-5v5"/><path d="M15 4h5v5"/><path d="M9 20h-5v-5"/><path d="M15 20h5v-5"/>',
		one: '<path d="M8 8h1v8"/><path d="M15 8h1v8"/><path d="M12 10v.01"/><path d="M12 14v.01"/>',
		x: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>'
	};
	function ico(n) { return '<svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>'; }

	var ov = null, stage, pic, cap, k = 1, tx = 0, ty = 0, natW = 0, natH = 0, fitK = 1;
	function apply() { pic.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + k + ")"; cap.textContent = Math.round(k * 100) + "%"; }
	function fit() {
		var w = stage.clientWidth, h = stage.clientHeight;
		fitK = Math.min(w / natW, h / natH) * .96; k = fitK;
		tx = (w - natW * k) / 2; ty = (h - natH * k) / 2; apply();
	}
	function zoomAt(f, cx, cy) {
		var nk = Math.max(fitK * .5, Math.min(8, k * f));
		tx = cx - (cx - tx) * nk / k; ty = cy - (cy - ty) * nk / k; k = nk; apply();
	}
	function build() {
		ov = document.createElement("div");
		ov.className = "doc-zoom"; ov.hidden = true;
		ov.innerHTML = '<div class="doc-zoom-bar"><span class="doc-zoom-hint">' + T.hint + '</span><span class="doc-zoom-pct"></span>' +
			'<button type="button" class="btn btn-icon" data-z="out" title="' + T.zout + '" aria-label="' + T.zout + '">' + ico("minus") + '</button>' +
			'<button type="button" class="btn btn-icon" data-z="in" title="' + T.zin + '" aria-label="' + T.zin + '">' + ico("plus") + '</button>' +
			'<button type="button" class="btn btn-icon" data-z="one" title="' + T.one + '" aria-label="' + T.one + '">' + ico("one") + '</button>' +
			'<button type="button" class="btn btn-icon" data-z="fit" title="' + T.fit + '" aria-label="' + T.fit + '">' + ico("fit") + '</button>' +
			'<button type="button" class="btn btn-icon" data-z="close" title="' + T.close + '" aria-label="' + T.close + '">' + ico("x") + '</button></div>' +
			'<div class="doc-zoom-stage"><img alt=""></div>';
		document.body.appendChild(ov);
		stage = ov.querySelector(".doc-zoom-stage"); pic = stage.querySelector("img"); cap = ov.querySelector(".doc-zoom-pct");
		ov.querySelector(".doc-zoom-bar").addEventListener("click", function (e) {
			var b = e.target.closest("[data-z]"); if (!b) return;
			var z = b.getAttribute("data-z"), r = stage.getBoundingClientRect();
			if (z === "close") close();
			else if (z === "fit") fit();
			else if (z === "one") zoomAt(1 / k, r.width / 2, r.height / 2);
			else zoomAt(z === "in" ? 1.25 : .8, r.width / 2, r.height / 2);
		});
		stage.addEventListener("wheel", function (e) {
			e.preventDefault();
			var r = stage.getBoundingClientRect();
			zoomAt(Math.exp(-e.deltaY * .0015), e.clientX - r.left, e.clientY - r.top);
		}, { passive: false });
		// 拖动平移、双指缩放
		var pts = {}, last = null, pinch = null;
		stage.addEventListener("pointerdown", function (e) { stage.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; last = [e.clientX, e.clientY]; pinch = null; stage.classList.add("drag"); });
		stage.addEventListener("pointermove", function (e) {
			if (!pts[e.pointerId]) return;
			pts[e.pointerId] = [e.clientX, e.clientY];
			var ids = Object.keys(pts);
			if (ids.length === 2) {
				var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = stage.getBoundingClientRect();
				if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
				pinch = d; return;
			}
			if (last) { tx += e.clientX - last[0]; ty += e.clientY - last[1]; last = [e.clientX, e.clientY]; apply(); }
		});
		function up(e) { delete pts[e.pointerId]; last = null; pinch = null; if (!Object.keys(pts).length) stage.classList.remove("drag"); }
		stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
		stage.addEventListener("dblclick", function (e) {
			var r = stage.getBoundingClientRect();
			if (k > fitK * 1.05) fit(); else zoomAt(2.5 / k * fitK, e.clientX - r.left, e.clientY - r.top);
		});
		document.addEventListener("keydown", function (e) { if (!ov.hidden && e.key === "Escape") close(); });
		window.addEventListener("resize", function () { if (!ov.hidden) fit(); });
	}
	function open(src) {
		if (!ov) build();
		ov.hidden = false; document.body.style.overflow = "hidden";
		pic.onload = function () { natW = pic.naturalWidth || 1720; natH = pic.naturalHeight || 770; pic.style.width = natW + "px"; pic.style.height = natH + "px"; fit(); };
		pic.src = src;
		if (pic.complete && pic.naturalWidth) pic.onload();
	}
	function close() { ov.hidden = true; document.body.style.overflow = ""; }

	document.querySelectorAll(".doc-fig").forEach(function (fig) {
		var img = fig.querySelector("img"); if (!img) return;
		var b = document.createElement("button");
		b.type = "button"; b.className = "btn btn-sm doc-zoom-btn"; b.innerHTML = ico("max") + "<span>" + T.zoom + "</span>";
		b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(img.currentSrc || img.src); });
		fig.appendChild(b);
	});
})();
