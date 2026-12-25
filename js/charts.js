/**
 * KasPribadi - Crisp HiDPI Canvas Charts (100% Offline, Zero Dependencies)
 */
(function (global) {
  'use strict';

  const { formatRp } = global.KasUtils;

  function setupHiDPICanvas(canvas, logicalHeight) {
    const parent = canvas.parentElement;
    const width = Math.max(240, Math.floor((parent && parent.clientWidth) || 320));
    const height = logicalHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
  }

  function drawRoundedTopBar(ctx, x, y, w, h, r) {
    if (h <= 0) return;
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function niceCeiling(val) {
    if (val <= 0) return 100000;
    const pow = Math.pow(10, Math.floor(Math.log10(val)));
    const scaled = val / pow;
    let nice = 10;
    if (scaled <= 1) nice = 1;
    else if (scaled <= 2) nice = 2;
    else if (scaled <= 2.5) nice = 2.5;
    else if (scaled <= 5) nice = 5;
    else if (scaled <= 7.5) nice = 7.5;
    return nice * pow;
  }

  function renderTrendBarChart(canvas, series, isDark) {
    if (!canvas) return;
    const { ctx, width, height } = setupHiDPICanvas(canvas, 210);

    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    const textMuted = isDark ? '#7f93b5' : '#64748b';
    const textActive = isDark ? '#eef4ff' : '#0f172a';
    const incomeColor = isDark ? '#34d399' : '#059669';
    const expenseColor = isDark ? '#fb7185' : '#e11d48';
    const activeBg = isDark ? 'rgba(59,130,246,0.12)' : 'rgba(37,99,235,0.06)';

    const padLeft = 56;
    const padRight = 10;
    const padTop = 16;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    let maxRaw = 0;
    for (const s of series) {
      if (s.income > maxRaw) maxRaw = s.income;
      if (s.expense > maxRaw) maxRaw = s.expense;
    }
    const maxVal = niceCeiling(maxRaw);

    const ticks = 4;
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= ticks; i++) {
      const ratio = i / ticks;
      const val = maxVal * ratio;
      const y = padTop + plotH - ratio * plotH;

      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.setLineDash(i === 0 ? [] : [3, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.fillText(val === 0 ? '0' : formatRp(val, { compact: true, space: false }).replace('Rp', ''), padLeft - 8, y);
    }
    ctx.setLineDash([]);

    const count = series.length || 1;
    const slotW = plotW / count;
    const barGap = 4;
    const barW = Math.max(6, Math.min(18, (slotW - 14 - barGap) / 2));

    series.forEach((s, idx) => {
      const cx = padLeft + idx * slotW + slotW / 2;
      const isLast = idx === count - 1;

      if (isLast) {
        ctx.fillStyle = activeBg;
        ctx.beginPath();
        const bx = padLeft + idx * slotW + 3;
        const bw = slotW - 6;
        ctx.roundRect
          ? ctx.roundRect(bx, padTop - 4, bw, plotH + 26, 8)
          : ctx.rect(bx, padTop - 4, bw, plotH + 26);
        ctx.fill();
      }

      const incH = maxRaw > 0 ? Math.max(s.income > 0 ? 3 : 0, (s.income / maxVal) * plotH) : 0;
      const expH = maxRaw > 0 ? Math.max(s.expense > 0 ? 3 : 0, (s.expense / maxVal) * plotH) : 0;

      ctx.fillStyle = incomeColor;
      drawRoundedTopBar(ctx, cx - barW - barGap / 2, padTop + plotH - incH, barW, incH, 4);

      ctx.fillStyle = expenseColor;
      drawRoundedTopBar(ctx, cx + barGap / 2, padTop + plotH - expH, barW, expH, 4);

      ctx.fillStyle = isLast ? textActive : textMuted;
      ctx.font = `${isLast ? '800' : '600'} 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(s.shortLabel, cx, padTop + plotH + 9);
    });
  }

  function renderDonutChart(canvas, items, totalAmount, centerLabel, isDark) {
    if (!canvas) return;
    const size = 200;
    const { ctx, width, height } = setupHiDPICanvas(canvas, size);

    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) / 2 - 18;
    const thickness = 24;

    const trackColor = isDark ? '#1a2942' : '#e6edf6';
    const textMain = isDark ? '#eef4ff' : '#0f172a';
    const textMuted = isDark ? '#8ba2c7' : '#64748b';
    const bgSurface = isDark ? '#0f172a' : '#ffffff';

    if (!items || items.length === 0 || totalAmount <= 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = trackColor;
      ctx.lineWidth = thickness;
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Belum ada data', cx, cy);
      return;
    }

    const gapAngle = items.length > 1 ? 0.03 : 0;
    let startAngle = -Math.PI / 2;

    for (const item of items) {
      const sliceAngle = (item.total / totalAmount) * (Math.PI * 2);
      const drawStart = startAngle + gapAngle / 2;
      const drawEnd = startAngle + sliceAngle - gapAngle / 2;

      if (drawEnd > drawStart) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, drawStart, drawEnd);
        ctx.strokeStyle = item.color || '#2563eb';
        ctx.lineWidth = thickness;
        ctx.lineCap = 'butt';
        ctx.stroke();
      }
      startAngle += sliceAngle;
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius - thickness / 2 - 2, 0, Math.PI * 2);
    ctx.fillStyle = bgSurface;
    ctx.fill();

    ctx.fillStyle = textMuted;
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(centerLabel || 'Total', cx, cy - 12);

    ctx.fillStyle = textMain;
    ctx.font = '800 14.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const labelVal = totalAmount >= 100_000_000
      ? formatRp(totalAmount, { compact: true })
      : formatRp(totalAmount);
    ctx.fillText(labelVal, cx, cy + 8);
  }

  global.KasCharts = {
    renderTrendBarChart,
    renderDonutChart
  };
})(typeof window !== 'undefined' ? window : globalThis);
