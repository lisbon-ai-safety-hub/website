/*
  LAISH home globe: a dot globe of the world's land, Portugal lit in sage, slowly turning.

  Why it is fast (the old site's three.js globe was slow):
  - No library. About 4 KB of plain WebGL instead of the three.js bundle.
  - The land dots are worked out once, at build time (globe-points.bin), not in the browser on every visit.
  - The canvas is only as big as the hero, and the pixel ratio is capped.
  - It starts after the page has loaded, stops drawing when the hero is off screen or the tab is hidden,
    and draws a single still frame for people who ask for reduced motion.

  Markup: <div data-globe data-src="/globe-points.bin"><canvas></canvas><div class="globe__body"></div>
          <div class="globe__pin"></div></div>
*/
(function () {
  var box = document.querySelector('[data-globe]');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var body = box.querySelector('.globe__body');
  var pin = box.querySelector('.globe__pin');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var D = Math.PI / 180;
  var LISBON = { lat: 38.72, lon: -9.14 };
  var TILT = -16 * D;         // lean the north pole away a little, so Europe faces the viewer
  var SPIN_SPEED = 0.04;      // radians per second
  var INTRO = 1.8;            // seconds for the dots to settle onto the globe

  var VS = [
    'attribute vec3 aPos; attribute float aSeed; attribute float aHi;',
    'uniform vec2 uRes; uniform vec2 uCenter; uniform float uR; uniform float uSpin; uniform float uTilt;',
    'uniform float uTime; uniform float uIntro; uniform float uDot; uniform float uDpr;',
    'varying float vA; varying float vHi;',
    'void main() {',
    '  float cs = cos(uSpin), sn = sin(uSpin);',
    '  vec3 p = vec3(aPos.x * cs + aPos.z * sn, aPos.y, -aPos.x * sn + aPos.z * cs);',
    '  float ct = cos(uTilt), st = sin(uTilt);',
    '  p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);',
    // intro: each dot drifts in from a little above the surface, at its own moment
    '  float k = clamp((uTime - aSeed * uIntro * 0.55) / (uIntro * 0.45), 0.0, 1.0);',
    '  k = k * k * (3.0 - 2.0 * k);',
    '  float lift = mix(1.0 + 0.22 * (0.4 + aSeed), 1.0, k);',
    '  vec2 s = uCenter + vec2(p.x, -p.y) * uR * lift;',
    '  gl_Position = vec4(s / uRes * 2.0 - 1.0, 0.0, 1.0); gl_Position.y = -gl_Position.y;',
    '  float facing = smoothstep(-0.02, 0.32, p.z);',
    '  vA = facing * k;',
    '  vHi = aHi;',
    '  gl_PointSize = uDot * uDpr * (0.55 + 0.45 * max(p.z, 0.0)) * mix(1.0, 1.9, aHi);',
    '}'
  ].join('\n');

  var FS = [
    'precision mediump float;',
    'uniform vec3 uDotColor; uniform vec3 uHiColor;',
    'varying float vA; varying float vHi;',
    'void main() {',
    '  if (vA < 0.01) discard;',
    '  float d = length(gl_PointCoord - 0.5);',
    '  if (d > 0.5) discard;',
    '  float edge = 1.0 - smoothstep(0.32, 0.5, d);',
    '  vec3 c = mix(uDotColor, uHiColor, vHi);',
    '  float a = vA * edge * mix(0.78, 1.0, vHi);',
    '  gl_FragColor = vec4(c * a, a);',
    '}'
  ].join('\n');

  function project(lat, lon, spin) {
    var la = lat * D, lo = lon * D;
    var x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo);
    var cs = Math.cos(spin), sn = Math.sin(spin);
    var x1 = x * cs + z * sn, z1 = -x * sn + z * cs;
    var ct = Math.cos(TILT), st = Math.sin(TILT);
    return { x: x1, y: y * ct - z1 * st, z: y * st + z1 * ct };
  }

  function start(buf) {
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return;

    var head = new Uint32Array(buf, 0, 2);
    var total = head[0], hiCount = head[1];
    var ll = new Int16Array(buf, 8, total * 2);
    var small = window.matchMedia('(max-width: 700px)').matches;
    var stride = 1; // every dot; even phones draw 16k points without effort
    var n = 0, pos = [], seed = [], hi = [], r = 0x4a1517;
    for (var i = 0; i < total; i++) {
      if (i >= hiCount && i % stride) continue;
      var la = ll[i * 2] / 100 * D, lo = ll[i * 2 + 1] / 100 * D;
      pos.push(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
      r = (r * 1664525 + 1013904223) >>> 0;
      seed.push(r / 4294967296);
      hi.push(i < hiCount ? 1 : 0);
      n++;
    }

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    function attr(name, data, size) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    attr('aPos', pos, 3); attr('aSeed', seed, 1); attr('aHi', hi, 1);
    var U = {};
    ['uRes', 'uCenter', 'uR', 'uSpin', 'uTilt', 'uTime', 'uIntro', 'uDot', 'uDpr', 'uDotColor', 'uHiColor'].forEach(function (u) { U[u] = gl.getUniformLocation(prog, u); });
    gl.uniform1f(U.uTilt, TILT);
    gl.uniform1f(U.uIntro, INTRO);
    gl.uniform3f(U.uDotColor, 0.86, 0.92, 0.88);
    gl.uniform3f(U.uHiColor, 0.60, 0.86, 0.62);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    // Size and place the globe: a wide dome rising from the bottom of the hero.
    var W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
    function layout() {
      var rect = box.getBoundingClientRect();
      W = rect.width; H = rect.height;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var narrow = W < 700;
      R = narrow ? Math.max(W * 0.95, 340) : Math.min(Math.max(W * 0.52, 560), 960);
      // The top of the globe sits just under the buttons, so it never runs behind the text.
      var acts = box.parentElement.querySelector('.hero__actions');
      var below = acts ? acts.getBoundingClientRect().bottom - rect.top : H * 0.5;
      var top = Math.max(below + (narrow ? 48 : 64), H * 0.3);
      cx = W / 2; cy = top + R;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform2f(U.uCenter, cx * dpr, cy * dpr);
      gl.uniform1f(U.uR, R * dpr);
      gl.uniform1f(U.uDpr, dpr);
      gl.uniform1f(U.uDot, Math.max(2.2, Math.min(3.6, R / 260)));
      box.style.setProperty('--gx', cx + 'px');
      box.style.setProperty('--gy', cy + 'px');
      box.style.setProperty('--gr', R + 'px');
      box.classList.add('is-ready');
    }

    var spin = LISBON.lon * -D - 0.12; // Lisbon just left of centre at the start, then it turns towards the right
    var drag = 0, dragging = false, lastX = 0, speed = calm ? 0 : SPIN_SPEED;
    var t0 = 0, last = 0, raf = 0, visible = true, inView = true;

    function frame(now) {
      raf = 0;
      if (!t0) { t0 = now; last = now; }
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var t = calm ? 99 : (now - t0) / 1000;
      if (!dragging) spin += speed * dt;
      gl.uniform1f(U.uSpin, spin);
      gl.uniform1f(U.uTime, t);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, n);
      if (pin) {
        var p = project(LISBON.lat, LISBON.lon, spin);
        var show = p.z > 0.15 && t > INTRO * 0.8;
        pin.style.transform = 'translate(' + (cx + p.x * R).toFixed(1) + 'px,' + (cy - p.y * R).toFixed(1) + 'px)';
        pin.classList.toggle('is-on', show);
        pin.classList.toggle('is-left', cx + p.x * R > W - 150);
      }
      if (!calm && visible && inView) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && inView) raf = requestAnimationFrame(frame); }

    layout();
    kick();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        var w = box.getBoundingClientRect().width;
        if (Math.abs(w - W) < 2 && small) return; // phone URL bar showing or hiding: no real change
        layout(); kick();
      }, 150);
    });
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; last = performance.now(); kick(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { inView = e[0].isIntersecting; last = performance.now(); kick(); }).observe(box);
    }
    // Drag sideways to turn the globe (not on touch screens, so the page still scrolls).
    if (!small) {
      canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); box.classList.add('is-dragging'); });
      canvas.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        spin += (e.clientX - lastX) / R; lastX = e.clientX;
        if (calm) kick();
      });
      var up = function () { dragging = false; box.classList.remove('is-dragging'); };
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
    }
  }

  function boot() {
    fetch(box.getAttribute('data-src')).then(function (r) { return r.arrayBuffer(); }).then(start).catch(function () {});
  }
  if (document.readyState === 'complete') setTimeout(boot, 0);
  else window.addEventListener('load', function () { setTimeout(boot, 0); });
})();
