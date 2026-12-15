/*
 * Planet globe: turns the home planet into a slowly rotating sphere.
 *
 * The surface (assets/methuselah-map.webp) is a seamless longitude-latitude map.
 * A small WebGL shader wraps it on a sphere and lights it from a fixed direction,
 * so the clouds move across the face while the day-night line and the limb stay
 * where they are, as on a real rotating planet. The equator lies in the same
 * plane as the moon's orbit drawn around the planet (features/home/styles.css).
 *
 * It runs only on the full effects tier. Every other tier, a browser without
 * WebGL, or a lost GPU context keeps the still render (assets/methuselah.webp),
 * which shows the same planet at rotation 0. The sphere turns only while the
 * visual effects manager allows ambient motion on the home page, at most
 * 30 frames a second.
 */
const MAP_URL = new URL("../../assets/methuselah-map.webp?v=20261215-loading-sky", import.meta.url);
// One turn every 160 seconds: a time-lapse. The real rotation period is not known.
const ROTATION_SECONDS = 160;
// The surface map is 4096 pixels wide; the canvas never draws more than this many
// pixels across, so a planet larger than the screen stays cheap to paint.
const MAP_WIDTH = 4096;
const MAX_CANVAS = 1800;
const FRAME_MS = 1000 / 30;
const MAX_STEP_MS = 100;

// Orientation shared with the CSS orbit: the pole leans away from the viewer, so
// we see the equatorial plane from slightly below and its near half is the upper
// half. The equator projects to an ellipse 0.3 times as tall as it is wide, turned 16°.
const POLE_TILT = Math.asin(0.3);
const SCREEN_TURN = (16 * Math.PI) / 180;

const VERTEX_SOURCE = `
attribute vec2 a_position;
varying vec2 v_point;
void main() {
  v_point = a_position;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAGMENT_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D u_map;
uniform float u_phase;
uniform float u_radius;
uniform vec3 u_pole;
uniform vec3 u_east;
uniform vec3 u_north;
uniform vec3 u_light;
varying vec2 v_point;

void main() {
  float r2 = dot(v_point, v_point);
  float alpha = clamp((1.0 - sqrt(r2)) * u_radius + 0.5, 0.0, 1.0);
  if (alpha <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float z = sqrt(max(1.0 - r2, 0.0));
  vec3 n = vec3(v_point, z);
  float lat = asin(clamp(dot(n, u_pole), -1.0, 1.0));
  float lon = atan(dot(n, u_north), dot(n, u_east)) + u_phase;
  vec2 uv = vec2(fract(lon / 6.2831853), 0.5 - lat / 3.1415927);
  vec3 albedo = texture2D(u_map, uv).rgb;

  float ndl = dot(n, u_light);
  float diffuse = pow(clamp((ndl + 0.06) / 1.06, 0.0, 1.0), 1.25);
  float limb = 0.38 + 0.62 * pow(z, 0.55);
  vec3 color = albedo * diffuse * limb + albedo * vec3(0.035, 0.03, 0.06);
  float edge = pow(1.0 - z, 2.6);
  color += edge * clamp(ndl + 0.35, 0.0, 1.2) * vec3(0.46, 0.36, 0.84) * 0.62;
  float band = (ndl - 0.02) / 0.08;
  color += exp(-band * band) * 0.07 * vec3(0.62, 0.3, 0.56);
  color = (1.0 - exp(-color * 1.35)) / (1.0 - exp(-1.35));
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 1.04));
  gl_FragColor = vec4(color * alpha, alpha);
}`;

function orientation() {
  const cosTurn = Math.cos(SCREEN_TURN);
  const sinTurn = Math.sin(SCREEN_TURN);
  const turn = ([x, y, z]) => [x * cosTurn - y * sinTurn, x * sinTurn + y * cosTurn, z];
  const pole = turn([0, Math.cos(POLE_TILT), -Math.sin(POLE_TILT)]);
  const east = turn([1, 0, 0]);
  const north = [
    pole[1] * east[2] - pole[2] * east[1],
    pole[2] * east[0] - pole[0] * east[2],
    pole[0] * east[1] - pole[1] * east[0],
  ];
  const light = [-0.8, 0.36, 0.48];
  const length = Math.hypot(...light);
  return { pole, east, north, light: light.map((value) => value / length) };
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function initPlanetGlobe() {
  const planet = document.querySelector("#portalPage .portal-planet");
  if (!planet) return null;

  let canvas = null;
  let gl = null;
  let locations = null;
  let ready = false;
  let failed = false;
  let spinning = false;
  let frame = 0;
  let phase = 0;
  let lastTime = 0;
  let lastDraw = 0;
  let resizeObserver = null;

  function fail() {
    failed = true;
    ready = false;
    stop();
    resizeObserver?.disconnect();
    planet.classList.remove("has-globe");
    canvas?.remove();
    canvas = null;
    gl = null;
  }

  function draw() {
    if (!ready) return;
    gl.uniform1f(locations.phase, phase);
    gl.uniform1f(locations.radius, canvas.width / 2);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function resize() {
    if (!canvas || !gl) return;
    // Layout width, so the arrival and the dive (both transforms) never resize the canvas.
    const width = planet.offsetWidth;
    if (!width) return;
    const size = Math.max(
      2,
      Math.min(MAX_CANVAS, Math.round(width * Math.min(window.devicePixelRatio || 1, 2))),
    );
    if (canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    draw();
  }

  function setUp() {
    canvas = document.createElement("canvas");
    canvas.className = "portal-planet-globe";
    canvas.setAttribute("aria-hidden", "true");
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        powerPreference: "low-power",
      });
    } catch {
      gl = null;
    }
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < MAP_WIDTH) return fail();

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SOURCE);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SOURCE);
    if (!vertex || !fragment) return fail();
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fail();
    gl.useProgram(program);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const axes = orientation();
    locations = {
      phase: gl.getUniformLocation(program, "u_phase"),
      radius: gl.getUniformLocation(program, "u_radius"),
    };
    gl.uniform3fv(gl.getUniformLocation(program, "u_pole"), axes.pole);
    gl.uniform3fv(gl.getUniformLocation(program, "u_east"), axes.east);
    gl.uniform3fv(gl.getUniformLocation(program, "u_north"), axes.north);
    gl.uniform3fv(gl.getUniformLocation(program, "u_light"), axes.light);
    gl.uniform1i(gl.getUniformLocation(program, "u_map"), 0);

    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      fail();
    });

    const image = new window.Image();
    image.decoding = "async";
    image.addEventListener("error", fail, { once: true });
    image.addEventListener(
      "load",
      () => {
        if (failed || !gl) return;
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        // Longitude wraps; latitude stops at the poles. No mipmaps, so the seam stays clean.
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        planet.prepend(canvas);
        ready = true;
        resize();
        planet.classList.add("has-globe");
        if (typeof window.ResizeObserver !== "undefined") {
          resizeObserver = new window.ResizeObserver(resize);
          resizeObserver.observe(planet);
        }
        if (spinning) start();
      },
      { once: true },
    );
    image.src = MAP_URL.href;
  }

  function tick(now) {
    frame = 0;
    if (!spinning || !ready) return;
    const step = lastTime ? Math.min(now - lastTime, MAX_STEP_MS) : 0;
    lastTime = now;
    phase = (phase + (step / 1000) * ((2 * Math.PI) / ROTATION_SECONDS)) % (2 * Math.PI);
    if (now - lastDraw >= FRAME_MS) {
      lastDraw = now;
      draw();
    }
    frame = window.requestAnimationFrame(tick);
  }

  function start() {
    if (frame || !ready) return;
    lastTime = 0;
    frame = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  function update(state) {
    if (failed) return;
    spinning = Boolean(state.ambientMotionAllowed);
    if (state.tier === "full" && !canvas) setUp();
    if (!ready) return;
    planet.classList.toggle("has-globe", state.tier === "full");
    if (spinning && state.tier === "full") start();
    else stop();
  }

  return { update };
}
