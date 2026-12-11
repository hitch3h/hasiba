/* Hasiba Charts - Lightweight HiDPI Vanilla Canvas 2D Engine */
window.HasibaCharts = (function () {
  function getThemeColors() {
    var dark = document.documentElement.classList.contains('dark');
    return {
      text: dark ? '#f8fafc' : '#0f172a',
      muted: dark ? '#94a3b8' : '#475569',
      grid: dark ? '#1e293b' : '#e2e8f0',
      surface: dark ? '#111827' : '#ffffff',
      teal: dark ? '#14b8a6' : '#0f766e',
      gold: '#f59e0b',
      blue: '#0284c7',
      emerald: '#16a34a',
      rose: '#e11d48',
      slate: '#64748b'
    };
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var width = rect.width > 0 ? rect.width : 460;
    var height = rect.height > 0 ? rect.height : 260;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx: ctx, width: width, height: height };
  }

  function formatCompact(val) {
    if (!isFinite(val)) return '0';
    var abs = Math.abs(val);
    if (abs >= 1e9) return (val / 1e9).toFixed(1) + 'B';
    if (abs >= 1e6) return (val / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return (val / 1e3).toFixed(1) + 'K';
    return Number(val.toFixed(2)).toString();
  }

  function drawPieChart(canvas, slices) {
    var info = setupCanvas(canvas);
    if (!info) return;
    var ctx = info.ctx;
    var w = info.width;
    var h = info.height;
    var c = getThemeColors();
    var valid = (slices || []).filter(function (s) {
      return isFinite(s.value) && s.value > 0;
    });

    if (!valid.length) {
      ctx.fillStyle = c.muted;
      ctx.font = '600 13px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('—', w / 2, h / 2);
      return;
    }

    var total = valid.reduce(function (sum, s) { return sum + s.value; }, 0);
    var isWide = w > 380;
    var cx = isWide ? w * 0.34 : w * 0.5;
    var cy = isWide ? h * 0.5 : h * 0.38;
    var radius = Math.max(48, Math.min(isWide ? w * 0.25 : w * 0.28, h * 0.36));
    var innerRadius = radius * 0.54;
    var angle = -Math.PI / 2;

    valid.forEach(function (slice) {
      var sweep = (slice.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = slice.color || c.teal;
      ctx.fill();
      angle += sweep;
    });

    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
    ctx.fillStyle = c.surface;
    ctx.fill();

    // Legend
    var lx = isWide ? w * 0.62 : 20;
    var ly = isWide ? Math.max(28, (h - valid.length * 32) / 2) : h * 0.76;
    ctx.font = '600 12px Cairo, sans-serif';
    ctx.textBaseline = 'middle';

    valid.forEach(function (slice, idx) {
      var pct = ((slice.value / total) * 100).toFixed(1) + '%';
      var rowY = isWide ? ly + idx * 32 : ly + Math.floor(idx / 2) * 24;
      var rowX = isWide ? lx : lx + (idx % 2) * (w / 2 - 12);

      ctx.fillStyle = slice.color || c.teal;
      ctx.fillRect(rowX, rowY - 6, 12, 12);

      ctx.fillStyle = c.text;
      ctx.textAlign = 'left';
      ctx.fillText(slice.label + ' (' + pct + ')', rowX + 18, rowY);
    });
  }

  function drawBarChart(canvas, labels, values, colors) {
    var info = setupCanvas(canvas);
    if (!info) return;
    var ctx = info.ctx;
    var w = info.width;
    var h = info.height;
    var c = getThemeColors();

    var safeValues = (values || []).map(function (v) {
      return isFinite(v) && v > 0 ? v : 0;
    });
    var maxVal = Math.max.apply(null, safeValues.concat([1]));

    var padL = 50;
    var padR = 16;
    var padT = 22;
    var padB = 38;
    var plotW = Math.max(80, w - padL - padR);
    var plotH = Math.max(80, h - padT - padB);

    // Grid lines
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.font = '500 11px JetBrains Mono, monospace';
    ctx.fillStyle = c.muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      var gVal = maxVal * (1 - g / 4);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
      ctx.fillText(formatCompact(gVal), padL - 6, gy);
    }

    var count = safeValues.length || 1;
    var step = plotW / count;
    var barW = Math.max(10, Math.min(44, step * 0.58));

    safeValues.forEach(function (val, i) {
      var barH = (val / maxVal) * plotH;
      var bx = padL + step * i + (step - barW) / 2;
      var by = padT + plotH - barH;

      ctx.fillStyle = Array.isArray(colors) ? (colors[i % colors.length] || c.teal) : (colors || c.teal);
      ctx.beginPath();
      var r = Math.min(6, barW / 2, barH);
      ctx.moveTo(bx, by + r);
      ctx.arcTo(bx, by, bx + barW, by, r);
      ctx.arcTo(bx + barW, by, bx + barW, by + barH, r);
      ctx.lineTo(bx + barW, padT + plotH);
      ctx.lineTo(bx, padT + plotH);
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = c.muted;
      ctx.font = '600 11px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      var lbl = String(labels[i] || '');
      if (lbl.length > 10) lbl = lbl.slice(0, 9) + '…';
      ctx.fillText(lbl, bx + barW / 2, padT + plotH + 8);
    });
  }

  function drawLineChart(canvas, labels, seriesList) {
    var info = setupCanvas(canvas);
    if (!info) return;
    var ctx = info.ctx;
    var w = info.width;
    var h = info.height;
    var c = getThemeColors();

    var allVals = [];
    seriesList.forEach(function (s) {
      (s.values || []).forEach(function (v) {
        if (isFinite(v)) allVals.push(v);
      });
    });
    var maxVal = Math.max.apply(null, allVals.concat([1]));

    var padL = 54;
    var padR = 16;
    var padT = 26;
    var padB = 38;
    var plotW = Math.max(80, w - padL - padR);
    var plotH = Math.max(80, h - padT - padB);

    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.font = '500 11px JetBrains Mono, monospace';
    ctx.fillStyle = c.muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      var gVal = maxVal * (1 - g / 4);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
      ctx.fillText(formatCompact(gVal), padL - 6, gy);
    }

    var n = labels.length;
    if (n < 2) return;

    seriesList.forEach(function (series, sIdx) {
      var vals = series.values || [];
      ctx.beginPath();
      ctx.strokeStyle = series.color || (sIdx === 0 ? c.teal : c.gold);
      ctx.lineWidth = 2.5;

      vals.forEach(function (v, idx) {
        var px = padL + (plotW * idx) / (n - 1);
        var py = padT + plotH - ((isFinite(v) ? v : 0) / maxVal) * plotH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Legend item at top
      var legX = padL + sIdx * 150;
      ctx.fillStyle = series.color || (sIdx === 0 ? c.teal : c.gold);
      ctx.fillRect(legX, 6, 14, 4);
      ctx.fillStyle = c.text;
      ctx.font = '600 11px Cairo, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(series.label || '', legX + 20, 8);
    });

    // X-axis sparse labels
    var stride = Math.max(1, Math.ceil(n / 6));
    ctx.fillStyle = c.muted;
    ctx.font = '500 11px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var i = 0; i < n; i += stride) {
      var lx = padL + (plotW * i) / (n - 1);
      ctx.fillText(String(labels[i]), lx, padT + plotH + 8);
    }
  }

  function drawGaugeChart(canvas, value, minVal, maxVal, ranges, unitLabel) {
    var info = setupCanvas(canvas);
    if (!info) return;
    var ctx = info.ctx;
    var w = info.width;
    var h = info.height;
    var c = getThemeColors();

    var cx = w / 2;
    var cy = h * 0.72;
    var radius = Math.min(w * 0.36, h * 0.56);
    var lineW = Math.max(18, radius * 0.22);

    var span = maxVal - minVal;
    (ranges || []).forEach(function (rg) {
      var a1 = Math.PI + ((Math.max(minVal, rg.from) - minVal) / span) * Math.PI;
      var a2 = Math.PI + ((Math.min(maxVal, rg.to) - minVal) / span) * Math.PI;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, a1, a2);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = lineW;
      ctx.stroke();
    });

    var clamped = Math.max(minVal, Math.min(maxVal, isFinite(value) ? value : minVal));
    var angle = Math.PI + ((clamped - minVal) / span) * Math.PI;

    // Needle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(radius - lineW * 0.6, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fillStyle = c.text;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.text;
    ctx.fill();

    ctx.fillStyle = c.text;
    ctx.font = '800 22px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isFinite(value) ? value.toFixed(1) : '—', cx, cy + 32);

    if (unitLabel) {
      ctx.fillStyle = c.muted;
      ctx.font = '600 12px Cairo, sans-serif';
      ctx.fillText(unitLabel, cx, cy + 52);
    }
  }

  return {
    getThemeColors: getThemeColors,
    drawPieChart: drawPieChart,
    drawBarChart: drawBarChart,
    drawLineChart: drawLineChart,
    drawGaugeChart: drawGaugeChart
  };
})();
