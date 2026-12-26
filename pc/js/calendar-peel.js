(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  let activeCleanup = null;
  let activeTurnFn = null;
  let activeTurnToFn = null;
  let suppressClickUntil = 0;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return el;
  }

  function createCurlRig(svg) {
    svg.innerHTML = '';

    const defs = svgEl('defs');

    function makeGrad(id, stops) {
      const g = svgEl('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 100 });
      for (let i = 0; i < stops.length; i++) {
        g.appendChild(svgEl('stop', stops[i]));
      }
      defs.appendChild(g);
      return g;
    }

    const castGrad = makeGrad('cal-cast-g', [
      { offset: '0%', 'stop-color': '#000000', 'stop-opacity': '0.32' },
      { offset: '45%', 'stop-color': '#000000', 'stop-opacity': '0.12' },
      { offset: '100%', 'stop-color': '#000000', 'stop-opacity': '0' }
    ]);
    const castStop0 = castGrad.childNodes[0];
    const castStop1 = castGrad.childNodes[1];

    const frontGrad = makeGrad('cal-front-g', [
      { offset: '0%', 'stop-color': '#000000', 'stop-opacity': '0.14' },
      { offset: '100%', 'stop-color': '#000000', 'stop-opacity': '0' }
    ]);
    const frontStop0 = frontGrad.childNodes[0];

    const backGrad = makeGrad('cal-back-g', [
      { offset: '0%', 'stop-color': 'var(--paper-back-shade)' },
      { offset: '22%', 'stop-color': 'var(--paper-back-mid)' },
      { offset: '50%', 'stop-color': 'var(--paper-back-hi)' },
      { offset: '82%', 'stop-color': 'var(--paper-back-mid)' },
      { offset: '100%', 'stop-color': 'var(--paper-back-shade)' }
    ]);

    const overGrad = makeGrad('cal-over-g', [
      { offset: '0%', 'stop-color': 'var(--paper-back-shade)' },
      { offset: '36%', 'stop-color': 'var(--paper-back-hi)' },
      { offset: '78%', 'stop-color': 'var(--paper-back-mid)' },
      { offset: '100%', 'stop-color': 'var(--paper-back-shade)' }
    ]);

    const topCastGrad = makeGrad('cal-top-cast', [
      { offset: '0%', 'stop-color': '#000000', 'stop-opacity': '0.18' },
      { offset: '100%', 'stop-color': '#000000', 'stop-opacity': '0' }
    ]);
    const topCastStop0 = topCastGrad.childNodes[0];

    svg.appendChild(defs);

    const mainGroup = svgEl('g', { visibility: 'hidden' });
    const castEl = svgEl('path', { fill: 'url(#cal-cast-g)' });
    const frontEl = svgEl('path', { fill: 'url(#cal-front-g)' });
    const dropEl = svgEl('path', { fill: '#000000', 'fill-opacity': '0.14' });
    const flapEl = svgEl('path', { fill: 'url(#cal-back-g)', stroke: 'var(--paper-crease)', 'stroke-width': '0.9' });
    const creaseEl = svgEl('line', { stroke: 'var(--paper-crease)', 'stroke-width': '1.05', 'stroke-opacity': '0.82' });

    const holeNodes = [];
    const holeGroup = svgEl('g');
    for (let i = 0; i < 12; i++) {
      const c = svgEl('circle', { r: '2.5', fill: 'var(--bg)', stroke: 'var(--paper-crease)', 'stroke-width': '0.6' });
      holeNodes.push(c);
      holeGroup.appendChild(c);
    }

    mainGroup.appendChild(castEl);
    mainGroup.appendChild(frontEl);
    mainGroup.appendChild(dropEl);
    mainGroup.appendChild(flapEl);
    mainGroup.appendChild(creaseEl);
    mainGroup.appendChild(holeGroup);

    const overGroup = svgEl('g', { visibility: 'hidden' });
    const topCastEl = svgEl('rect', { x: 0, y: 0, fill: 'url(#cal-top-cast)' });
    const overWrap = svgEl('g');
    const overDropEl = svgEl('path', { fill: '#000000', 'fill-opacity': '0.16' });
    const overFlapEl = svgEl('path', { fill: 'url(#cal-over-g)', stroke: 'var(--paper-crease)', 'stroke-width': '0.9' });
    const overHoleNodes = [];
    for (let i = 0; i < 12; i++) {
      const c = svgEl('circle', { r: '2.5', fill: 'var(--bg)', stroke: 'var(--paper-crease)', 'stroke-width': '0.6' });
      overHoleNodes.push(c);
      overWrap.appendChild(c);
    }
    overWrap.insertBefore(overFlapEl, overWrap.firstChild);
    overWrap.insertBefore(overDropEl, overWrap.firstChild);
    overGroup.appendChild(topCastEl);
    overGroup.appendChild(overWrap);

    svg.appendChild(mainGroup);
    svg.appendChild(overGroup);

    return {
      svg: svg,
      mainGroup: mainGroup,
      castGrad: castGrad,
      castStop0: castStop0,
      castStop1: castStop1,
      frontGrad: frontGrad,
      frontStop0: frontStop0,
      backGrad: backGrad,
      castEl: castEl,
      frontEl: frontEl,
      dropEl: dropEl,
      flapEl: flapEl,
      creaseEl: creaseEl,
      holeGroup: holeGroup,
      holeNodes: holeNodes,
      overGroup: overGroup,
      overGrad: overGrad,
      topCastGrad: topCastGrad,
      topCastStop0: topCastStop0,
      topCastEl: topCastEl,
      overWrap: overWrap,
      overDropEl: overDropEl,
      overFlapEl: overFlapEl,
      overHoleNodes: overHoleNodes,
      lastW: 0,
      lastH: 0
    };
  }

  function renderCurlFrame(sheet, rig, W, H, p, tiltX) {
    const tilt = clamp(tiltX || 0, -1, 1);

    if (p <= 0.002) {
      sheet.style.clipPath = '';
      sheet.style.webkitClipPath = '';
      sheet.style.visibility = 'visible';
      rig.mainGroup.setAttribute('visibility', 'hidden');
      rig.overGroup.setAttribute('visibility', 'hidden');
      return;
    }

    if (rig.lastW !== W || rig.lastH !== H) {
      rig.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      rig.svg.setAttribute('width', W);
      rig.svg.setAttribute('height', H);
      rig.lastW = W;
      rig.lastH = H;
    }

    const maxSlant = Math.min(92, H * 0.34);
    const sinP = Math.sin(clamp(p, 0, 1) * Math.PI);
    const slant = tilt * maxSlant * sinP;
    const shiftX = tilt * Math.min(30, W * 0.085) * sinP;

    if (p <= 1.0) {
      rig.overGroup.setAttribute('visibility', 'hidden');
      rig.mainGroup.setAttribute('visibility', 'visible');

      const yFoldL = clamp(H * (1 - p) + slant * 0.5, 0, H);
      const yFoldR = clamp(H * (1 - p) - slant * 0.5, 0, H);
      const yFoldMid = (yFoldL + yFoldR) / 2;

      const clipPoly =
        'polygon(0px 0px, ' + W.toFixed(1) + 'px 0px, ' +
        W.toFixed(1) + 'px ' + yFoldR.toFixed(1) + 'px, ' +
        '0px ' + yFoldL.toFixed(1) + 'px)';
      sheet.style.visibility = 'visible';
      sheet.style.clipPath = clipPoly;
      sheet.style.webkitClipPath = clipPoly;

      const curlH = Math.max(14, Math.min(H * 0.58, H * (0.09 + p * 0.48) * (0.94 + sinP * 0.14)));
      const flare = sinP * Math.min(12, W * 0.026);
      const topL = -flare + shiftX;
      const topR = W + flare + shiftX;
      const yTopL = yFoldL - curlH;
      const yTopR = yFoldR - curlH;

      const castSpan = Math.min(74, 20 + sinP * 50);
      const castAlpha = 0.14 + sinP * 0.24;
      const frontAlpha = 0.05 + sinP * 0.12;
      const dropOffY = 4 + sinP * 11;
      const dropOffX = shiftX * 0.18;

      rig.castGrad.setAttribute('y1', yFoldMid.toFixed(1));
      rig.castGrad.setAttribute('y2', (yFoldMid + castSpan).toFixed(1));
      rig.castStop0.setAttribute('stop-opacity', castAlpha.toFixed(2));
      rig.castStop1.setAttribute('stop-opacity', (castAlpha * 0.36).toFixed(2));

      rig.frontGrad.setAttribute('y1', yFoldMid.toFixed(1));
      rig.frontGrad.setAttribute('y2', (yFoldMid - 22).toFixed(1));
      rig.frontStop0.setAttribute('stop-opacity', frontAlpha.toFixed(2));

      rig.backGrad.setAttribute('y1', yFoldMid.toFixed(1));
      rig.backGrad.setAttribute('y2', (yFoldMid - curlH).toFixed(1));

      const castPath =
        'M 0 ' + yFoldL.toFixed(1) +
        ' L ' + W.toFixed(1) + ' ' + yFoldR.toFixed(1) +
        ' L ' + W.toFixed(1) + ' ' + Math.min(H, yFoldR + castSpan).toFixed(1) +
        ' L 0 ' + Math.min(H, yFoldL + castSpan).toFixed(1) + ' Z';
      rig.castEl.setAttribute('d', castPath);

      const frontPath =
        'M 0 ' + Math.max(0, yFoldL - 22).toFixed(1) +
        ' L ' + W.toFixed(1) + ' ' + Math.max(0, yFoldR - 22).toFixed(1) +
        ' L ' + W.toFixed(1) + ' ' + yFoldR.toFixed(1) +
        ' L 0 ' + yFoldL.toFixed(1) + ' Z';
      rig.frontEl.setAttribute('d', frontPath);

      const flapPath =
        'M 0 ' + yFoldL.toFixed(1) +
        ' L ' + W.toFixed(1) + ' ' + yFoldR.toFixed(1) +
        ' Q ' + (W + flare * 0.85 + shiftX * 0.65).toFixed(1) + ' ' + (yFoldR - curlH * 0.55).toFixed(1) + ' ' + topR.toFixed(1) + ' ' + yTopR.toFixed(1) +
        ' L ' + topL.toFixed(1) + ' ' + yTopL.toFixed(1) +
        ' Q ' + (-flare * 0.85 + shiftX * 0.65).toFixed(1) + ' ' + (yFoldL - curlH * 0.55).toFixed(1) + ' 0 ' + yFoldL.toFixed(1) + ' Z';
      rig.flapEl.setAttribute('d', flapPath);

      const dropPath =
        'M ' + dropOffX.toFixed(1) + ' ' + (yFoldL + dropOffY).toFixed(1) +
        ' L ' + (W + dropOffX).toFixed(1) + ' ' + (yFoldR + dropOffY).toFixed(1) +
        ' Q ' + (W + flare * 0.9 + shiftX * 0.65 + dropOffX).toFixed(1) + ' ' + (yFoldR - curlH * 0.52 + dropOffY).toFixed(1) + ' ' + (topR + dropOffX).toFixed(1) + ' ' + (yTopR + dropOffY).toFixed(1) +
        ' L ' + (topL + dropOffX).toFixed(1) + ' ' + (yTopL + dropOffY).toFixed(1) +
        ' Q ' + (-flare * 0.9 + shiftX * 0.65 + dropOffX).toFixed(1) + ' ' + (yFoldL - curlH * 0.52 + dropOffY).toFixed(1) + ' ' + dropOffX.toFixed(1) + ' ' + (yFoldL + dropOffY).toFixed(1) + ' Z';
      rig.dropEl.setAttribute('d', dropPath);
      rig.dropEl.setAttribute('fill-opacity', (0.09 + sinP * 0.14).toFixed(2));

      rig.creaseEl.setAttribute('x1', '0');
      rig.creaseEl.setAttribute('y1', yFoldL.toFixed(1));
      rig.creaseEl.setAttribute('x2', W.toFixed(1));
      rig.creaseEl.setAttribute('y2', yFoldR.toFixed(1));

      if (p > 0.3) {
        const holeOp = clamp((p - 0.3) / 0.35, 0, 0.78);
        rig.holeGroup.setAttribute('visibility', 'visible');
        rig.holeGroup.setAttribute('opacity', holeOp.toFixed(2));
        for (let i = 0; i < 12; i++) {
          const frac = (i + 0.5) / 12;
          const hx = topL + (topR - topL) * frac;
          const hy = (yTopL + (yTopR - yTopL) * frac) + Math.min(10, curlH * 0.12);
          rig.holeNodes[i].setAttribute('cx', hx.toFixed(1));
          rig.holeNodes[i].setAttribute('cy', hy.toFixed(1));
        }
      } else {
        rig.holeGroup.setAttribute('visibility', 'hidden');
      }
      return;
    }

    // Over-the-spiral phase (p > 1.0): passes cleanly ABOVE the spiral rings (z-index: 12 > 9)
    rig.mainGroup.setAttribute('visibility', 'hidden');
    rig.overGroup.setAttribute('visibility', 'visible');

    sheet.style.visibility = 'hidden';
    sheet.style.clipPath = 'polygon(0 0, 0 0, 0 0)';
    sheet.style.webkitClipPath = 'polygon(0 0, 0 0, 0 0)';

    const overT = clamp((p - 1.0) / 0.72, 0, 1);
    const flapH = Math.max(12, H * 0.44 * (1 - overT * 0.48));
    const yBase = -6 - overT * 20;
    const yTop = yBase - flapH;
    const taper = overT * Math.min(22, W * 0.05);
    const driftX = tilt * Math.min(20, W * 0.05) * (1 - overT);
    const fadeOp = clamp(1 - Math.pow(overT, 1.75), 0, 1);
    const ringShadowH = Math.max(6, 26 * (1 - overT));

    rig.overGrad.setAttribute('y1', yBase.toFixed(1));
    rig.overGrad.setAttribute('y2', yTop.toFixed(1));
    rig.topCastGrad.setAttribute('y2', ringShadowH.toFixed(1));
    rig.topCastStop0.setAttribute('stop-opacity', (0.16 * fadeOp).toFixed(2));
    rig.topCastEl.setAttribute('width', W.toFixed(1));
    rig.topCastEl.setAttribute('height', ringShadowH.toFixed(1));

    const upperPath =
      'M ' + driftX.toFixed(1) + ' ' + yBase.toFixed(1) +
      ' L ' + (W + driftX).toFixed(1) + ' ' + yBase.toFixed(1) +
      ' L ' + (W - taper + driftX).toFixed(1) + ' ' + yTop.toFixed(1) +
      ' L ' + (taper + driftX).toFixed(1) + ' ' + yTop.toFixed(1) + ' Z';
    rig.overFlapEl.setAttribute('d', upperPath);

    const overDropPath =
      'M ' + driftX.toFixed(1) + ' ' + (yBase + 6).toFixed(1) +
      ' L ' + (W + driftX).toFixed(1) + ' ' + (yBase + 6).toFixed(1) +
      ' L ' + (W - taper + driftX).toFixed(1) + ' ' + (yTop + 6).toFixed(1) +
      ' L ' + (taper + driftX).toFixed(1) + ' ' + (yTop + 6).toFixed(1) + ' Z';
    rig.overDropEl.setAttribute('d', overDropPath);

    for (let i = 0; i < 12; i++) {
      const frac = (i + 0.5) / 12;
      const hx = taper + driftX + (W - taper * 2) * frac;
      rig.overHoleNodes[i].setAttribute('cx', hx.toFixed(1));
      rig.overHoleNodes[i].setAttribute('cy', (yBase - 6).toFixed(1));
    }

    rig.overWrap.setAttribute('opacity', fadeOp.toFixed(3));
  }

  function shouldSuppressClick() {
    return Date.now() < suppressClickUntil;
  }

  function turn(dir) {
    if (typeof activeTurnFn === 'function') {
      activeTurnFn(dir >= 0 ? 1 : -1);
      return true;
    }
    return false;
  }

  function turnTo(year, month, dir) {
    if (typeof activeTurnToFn === 'function') {
      activeTurnToFn(year, month, dir >= 0 ? 1 : -1);
      return true;
    }
    return false;
  }

  function attach(stage, options) {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    activeTurnFn = null;
    activeTurnToFn = null;
    if (!stage) return;

    const opts = options || {};
    const sheet = stage.querySelector('#cal-sheet-current');
    const under = stage.querySelector('#cal-sheet-under');
    const svg = stage.querySelector('#cal-peel-svg');
    const grabHandles = stage.querySelectorAll('[data-peel-grab]');

    if (!sheet || !under || !svg) return;

    const rig = createCurlRig(svg);
    let dragging = null;
    let animId = null;
    let isTurning = false;

    function stopAnim() {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    }

    function getDims() {
      const rect = stage.getBoundingClientRect();
      return { W: Math.max(100, rect.width), H: Math.max(100, rect.height), rect: rect };
    }

    function showUnderMonth(dir, targetOverride) {
      if (typeof opts.renderTargetSheet === 'function') {
        under.innerHTML = opts.renderTargetSheet(dir, targetOverride);
        under.style.visibility = 'visible';
      }
    }

    function hideUnderMonth() {
      under.style.visibility = 'hidden';
      under.innerHTML = '';
    }

    function resetFlat() {
      const d = getDims();
      renderCurlFrame(sheet, rig, d.W, d.H, 0, 0);
      hideUnderMonth();
    }

    function animateProgress(fromP, toP, durationMs, tiltX, easeMode, onDone) {
      stopAnim();
      const start = performance.now();
      const d = getDims();
      function step(now) {
        const rawT = clamp((now - start) / durationMs, 0, 1);
        const t = easeMode === 'inout'
          ? (rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2)
          : 1 - Math.pow(1 - rawT, 3);
        const curP = fromP + (toP - fromP) * t;
        renderCurlFrame(sheet, rig, d.W, d.H, curP, tiltX);
        if (rawT < 1) {
          animId = requestAnimationFrame(step);
        } else {
          animId = null;
          onDone();
        }
      }
      animId = requestAnimationFrame(step);
    }

    function commitNext(fromP, tiltX, durationMs, targetOverride) {
      if (isTurning) return;
      isTurning = true;
      showUnderMonth(1, targetOverride);
      animateProgress(fromP, 1.72, durationMs, tiltX, fromP < 0.05 ? 'inout' : 'out', () => {
        if (typeof opts.onCommit === 'function') {
          opts.onCommit(1, sheet, targetOverride);
        }
        sheet.style.clipPath = '';
        sheet.style.webkitClipPath = '';
        sheet.style.visibility = 'visible';
        rig.mainGroup.setAttribute('visibility', 'hidden');
        rig.overGroup.setAttribute('visibility', 'hidden');
        requestAnimationFrame(() => {
          hideUnderMonth();
          isTurning = false;
        });
      });
    }

    function commitPrev(durationMs, tiltX, targetOverride) {
      if (isTurning) return;
      isTurning = true;
      const prevMarkup = typeof opts.renderTargetSheet === 'function' ? opts.renderTargetSheet(-1, targetOverride) : '';
      const currentMarkup = sheet.innerHTML;
      under.innerHTML = currentMarkup;
      under.style.visibility = 'visible';
      if (prevMarkup) sheet.innerHTML = prevMarkup;

      animateProgress(1.56, 0, durationMs, tiltX, 'out', () => {
        if (typeof opts.onCommit === 'function') {
          opts.onCommit(-1, sheet, targetOverride);
        }
        sheet.style.clipPath = '';
        sheet.style.webkitClipPath = '';
        sheet.style.visibility = 'visible';
        rig.mainGroup.setAttribute('visibility', 'hidden');
        rig.overGroup.setAttribute('visibility', 'hidden');
        requestAnimationFrame(() => {
          hideUnderMonth();
          isTurning = false;
        });
      });
    }

    activeTurnFn = function triggerProgrammaticTurn(dir) {
      if (dragging || isTurning) return;
      if (dir >= 0) commitNext(0, 0.28, 560, null);
      else commitPrev(500, -0.24, null);
    };

    activeTurnToFn = function triggerTurnTo(year, month, dir) {
      if (dragging || isTurning) return;
      const target = { year: year, month: month };
      if (dir >= 0) commitNext(0, 0.28, 560, target);
      else commitPrev(500, -0.24, target);
    };

    function beginDragState(e, immediate) {
      const d = getDims();
      const px = e.clientX - d.rect.left;
      const py = e.clientY - d.rect.top;
      const startXNorm = clamp((px - d.W / 2) / (d.W / 2), -1, 1);

      dragging = {
        pointerId: e.pointerId,
        startX: px,
        startY: py,
        startXNorm: startXNorm,
        lastY: py,
        lastTime: performance.now(),
        vy: 0,
        p: 0,
        tiltX: startXNorm * 0.55,
        moved: 0,
        active: immediate,
        handle: e.currentTarget
      };

      if (immediate) {
        stopAnim();
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
        stage.classList.add('is-peeling');
        showUnderMonth(1, null);
        renderCurlFrame(sheet, rig, d.W, d.H, 0.03, dragging.tiltX);
        e.preventDefault();
      }
    }

    function onGrabPointerDown(e) {
      if (isTurning) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      beginDragState(e, true);
    }

    function onSheetPointerDown(e) {
      if (isTurning || dragging) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('.cal-toolbar')) return;
      if (e.target.closest('[data-peel-grab]')) return;
      beginDragState(e, false);
    }

    function onPointerMove(e) {
      if (!dragging || e.pointerId !== dragging.pointerId) return;
      const d = getDims();
      const py = e.clientY - d.rect.top;
      const px = e.clientX - d.rect.left;
      const deltaUp = dragging.startY - py;

      if (!dragging.active) {
        if (deltaUp > 12) {
          dragging.active = true;
          stopAnim();
          dragging.startY = py;
          stage.classList.add('is-peeling');
          showUnderMonth(1, null);
          try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        } else if (deltaUp < -12) {
          dragging = null;
          return;
        } else {
          return;
        }
      }

      const now = performance.now();
      const dt = Math.max(1, now - dragging.lastTime);

      dragging.vy = (py - dragging.lastY) / dt;
      dragging.moved = Math.max(dragging.moved, Math.abs(dragging.startY - py));
      dragging.lastY = py;
      dragging.lastTime = now;

      const dxNorm = (px - dragging.startX) / Math.max(80, d.W * 0.6);
      dragging.tiltX = clamp(dragging.startXNorm * 0.55 + dxNorm * 0.85, -1, 1);

      const lifted = clamp((dragging.startY - py) / Math.max(120, d.H * 0.82), 0, 1.05);
      dragging.p = lifted;
      renderCurlFrame(sheet, rig, d.W, d.H, lifted, dragging.tiltX);
      e.preventDefault();
    }

    function finishDrag(e, cancelled) {
      if (!dragging || (e && e.pointerId !== dragging.pointerId)) return;
      const st = dragging;
      dragging = null;
      if (!st.active) return;

      stage.classList.remove('is-peeling');
      try { st.handle.releasePointerCapture(st.pointerId); } catch (err) {}
      try { stage.releasePointerCapture(st.pointerId); } catch (err) {}

      const isFlickUp = st.vy < -0.42;
      const passedThreshold = st.p > 0.22;
      const isTap = st.moved < 8 && !cancelled;
      const shouldCommit = !cancelled && (passedThreshold || isFlickUp || isTap);

      suppressClickUntil = Date.now() + 260;

      if (shouldCommit) {
        commitNext(Math.max(0.04, st.p), st.tiltX, isTap ? 540 : 360, null);
      } else {
        animateProgress(st.p, 0, 220, st.tiltX, 'out', () => { resetFlat(); });
      }
    }

    for (let i = 0; i < grabHandles.length; i++) {
      grabHandles[i].addEventListener('pointerdown', onGrabPointerDown);
    }
    sheet.addEventListener('pointerdown', onSheetPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', finishDrag);
    stage.addEventListener('pointercancel', (e) => finishDrag(e, true));

    activeCleanup = function cleanup() {
      stopAnim();
      activeTurnFn = null;
      activeTurnToFn = null;
      for (let i = 0; i < grabHandles.length; i++) {
        grabHandles[i].removeEventListener('pointerdown', onGrabPointerDown);
      }
      sheet.removeEventListener('pointerdown', onSheetPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', finishDrag);
    };
  }

  Dongu.CalendarPeel = {
    attach: attach,
    turn: turn,
    turnTo: turnTo,
    shouldSuppressClick: shouldSuppressClick
  };
})(window);
