/* Paint Jürgen's traced fineliner boxes onto invitation frames. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  let frames = null;
  let painting = false;
  let queued = false;

  function median(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] || 0;
  }

  function frameBounds(frame) {
    if (frame._bounds) return frame._bounds;
    if (frame.corners) {
      const c = frame.corners;
      frame._bounds = {
        left: Math.min(c.tl[0], c.bl[0]),
        right: Math.max(c.tr[0], c.br[0]),
        top: Math.min(c.tl[1], c.tr[1]),
        bottom: Math.max(c.bl[1], c.br[1]),
      };
      return frame._bounds;
    }
    frame._bounds = {
      left: median((frame.paths.left || []).map((pt) => pt[0])),
      right: median((frame.paths.right || []).map((pt) => pt[0])),
      top: median((frame.paths.top || []).map((pt) => pt[1])),
      bottom: median((frame.paths.bottom || []).map((pt) => pt[1])),
    };
    return frame._bounds;
  }

  function cross(ax, ay, bx, by) {
    return ax * by - ay * bx;
  }

  function inverseBilinear(pt, tl, tr, br, bl) {
    const ex = tr[0] - tl[0], ey = tr[1] - tl[1];
    const fx = bl[0] - tl[0], fy = bl[1] - tl[1];
    const gx = tl[0] - tr[0] + br[0] - bl[0];
    const gy = tl[1] - tr[1] + br[1] - bl[1];
    const hx = pt[0] - tl[0], hy = pt[1] - tl[1];
    const k2 = cross(gx, gy, fx, fy);
    const k1 = cross(ex, ey, fx, fy) + cross(hx, hy, gx, gy);
    const k0 = cross(hx, hy, ex, ey);

    let v;
    if (Math.abs(k2) < 1e-5) {
      v = Math.abs(k1) < 1e-6 ? 0 : -k0 / k1;
    } else {
      const disc = k1 * k1 - 4 * k2 * k0;
      if (disc < 0) return [0.5, 0.5];
      const root = Math.sqrt(disc);
      const v1 = (-k1 - root) / (2 * k2);
      const v2 = (-k1 + root) / (2 * k2);
      const vCand = (v1 >= -0.35 && v1 <= 1.35) ? v1 : v2;
      v = (vCand >= -0.35 && vCand <= 1.35) ? vCand : (Math.abs(v1 - 0.5) < Math.abs(v2 - 0.5) ? v1 : v2);
    }
    const denomX = ex + gx * v;
    const denomY = ey + gy * v;
    let u;
    if (Math.abs(denomX) >= Math.abs(denomY)) u = Math.abs(denomX) < 1e-6 ? 0 : (hx - fx * v) / denomX;
    else u = Math.abs(denomY) < 1e-6 ? 0 : (hy - fy * v) / denomY;
    return [u, v];
  }

  function mapPoint(pt, frame, width, height) {
    const inset = Math.max(7, Math.min(width, height) * 0.036);
    if (frame.corners) {
      const c = frame.corners;
      const uv = inverseBilinear(pt, c.tl, c.tr, c.br, c.bl);
      return [
        inset + uv[0] * (width - inset * 2),
        inset + uv[1] * (height - inset * 2),
      ];
    }
    const bounds = frameBounds(frame);
    const spanX = Math.max(1, bounds.right - bounds.left);
    const spanY = Math.max(1, bounds.bottom - bounds.top);
    return [
      inset + ((pt[0] - bounds.left) / spanX) * (width - inset * 2),
      inset + ((pt[1] - bounds.top) / spanY) * (height - inset * 2),
    ];
  }

  function pathFrom(points) {
    return points
      .map((pt, i) => (i ? "L " : "M ") + pt[0].toFixed(2) + " " + pt[1].toFixed(2))
      .join(" ");
  }

  function mappedSides(frame, width, height) {
    const sides = {};
    ["top", "right", "bottom", "left"].forEach((side) => {
      sides[side] = (frame.paths[side] || []).map((pt) => mapPoint(pt, frame, width, height));
    });
    return sides;
  }

  function fillPath(sides) {
    const pts = []
      .concat(sides.top || [])
      .concat(sides.right || [])
      .concat((sides.bottom || []).slice().reverse())
      .concat((sides.left || []).slice().reverse());
    if (pts.length < 3) return "";
    return pathFrom(pts) + " Z";
  }

  function resolveFill(el) {
    let raw = (el.style.getPropertyValue("--fill") || getComputedStyle(el).getPropertyValue("--fill") || "").trim();
    if (!raw || raw === "transparent" || raw === "none") return "";
    const varMatch = raw.match(/^var\((--[^,\s)]+)/);
    if (varMatch) raw = getComputedStyle(el).getPropertyValue(varMatch[1]).trim();
    return raw;
  }

  function isDarkFill(fill) {
    const value = (fill || "").trim().toLowerCase();
    if (!value) return false;
    if (value === "var(--ink)" || value === "#2a2926" || value === "#2a2926ff") return true;
    const hex = value.match(/^#([0-9a-f]{6})$/i);
    if (!hex) return false;
    const n = parseInt(hex[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 < 90;
  }

  function pickVariant(el, width, height, index) {
    const forced = el.getAttribute("data-frame");
    if (forced && frames[forced]) return forced;
    const ratio = width / Math.max(height, 1);
    let names;
    if (ratio >= 2.2) names = ["banner"];
    else if (ratio >= 1.16) names = ["landscape-left", "landscape-right"];
    else if (ratio >= 0.78) names = ["square"];
    else names = ["portrait-left", "portrait-right"];
    if (names.length === 1) return names[0];
    return names[index % 2];
  }

  function visibleSize(el) {
    const width = el.offsetWidth || el.getBoundingClientRect().width;
    const height = el.offsetHeight || el.getBoundingClientRect().height;
    return { width, height };
  }

  function paintOne(el, index) {
    const { width, height } = visibleSize(el);
    if (width < 8 || height < 8) return;
    const name = pickVariant(el, width, height, index);
    const frame = frames[name];
    if (!frame) return;

    let svg = el.querySelector(":scope > svg.jurgen-frame");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "jurgen-frame");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      el.appendChild(svg);
    }
    let fillSvg = el.querySelector(":scope > svg.jurgen-fill");
    if (!fillSvg) {
      fillSvg = document.createElementNS(NS, "svg");
      fillSvg.setAttribute("class", "jurgen-fill");
      fillSvg.setAttribute("aria-hidden", "true");
      fillSvg.setAttribute("focusable", "false");
      el.appendChild(fillSvg);
    }

    const fill = resolveFill(el);
    const stroke = isDarkFill(fill)
      ? "#fff"
      : (getComputedStyle(el).getPropertyValue("--frame-stroke").trim() || "#2a2926");
    const key = name + ":" + Math.round(width) + "x" + Math.round(height) + ":" + fill + ":" + stroke;
    if (svg.getAttribute("data-key") === key) return;
    svg.setAttribute("data-key", key);
    svg.setAttribute("data-frame", name);
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("preserveAspectRatio", "none");
    fillSvg.setAttribute("viewBox", "0 0 " + width + " " + height);
    fillSvg.setAttribute("preserveAspectRatio", "none");

    const sides = mappedSides(frame, width, height);
    svg.replaceChildren();
    fillSvg.replaceChildren();

    if (fill) {
      const fillEl = document.createElementNS(NS, "path");
      fillEl.setAttribute("d", fillPath(sides));
      fillEl.setAttribute("fill", fill);
      fillEl.setAttribute("stroke", "none");
      fillSvg.appendChild(fillEl);
    }

    ["top", "right", "bottom", "left"].forEach((side) => {
      const pts = sides[side];
      if (!pts || pts.length < 2) return;
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", pathFrom(pts));
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", stroke);
      path.setAttribute("stroke-width", el.classList.contains("sk-in") ? "1.2" : "1.35");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      path.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(path);
    });
  }

  function paintAll() {
    if (!frames || painting) {
      queued = true;
      return;
    }
    painting = true;
    queued = false;
    const nodes = document.querySelectorAll(".sk, .envelope-stamp");
    nodes.forEach((el, index) => paintOne(el, index));
    painting = false;
    if (queued) paintAll();
  }

  function watch() {
    if (!window.ResizeObserver) {
      window.addEventListener("resize", paintAll);
      return;
    }
    const ro = new ResizeObserver(() => paintAll());
    document.querySelectorAll(".sk, .envelope-stamp").forEach((el) => ro.observe(el));
    window.addEventListener("resize", paintAll);
    const mo = new MutationObserver(() => paintAll());
    mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["hidden", "style", "class"] });
    document.addEventListener("animationend", () => paintAll());
  }

  function start() {
    fetch("/frames/frames.json")
      .then((res) => res.json())
      .then((data) => {
        frames = data;
        paintAll();
        watch();
      })
      .catch(() => {});
  }

  window.paintJuergenFrames = paintAll;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
