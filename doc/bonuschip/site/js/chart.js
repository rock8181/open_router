const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW_WIDTH = 560;
const VIEW_HEIGHT = 240;
const PADDING = { top: 34, right: 12, bottom: 30, left: 12 };
const GRADIENT_ID = "bonuschip-bar-gradient";

function svgNode(name, attributes = {}) {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function formatCompact(value) {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 10000) {
    const tenths = Math.round(value / 1000);
    const eok = tenths / 10;
    return `${tenths % 10 === 0 ? String(eok) : eok.toFixed(1)}억`;
  }
  return `${Math.round(value).toLocaleString("ko-KR")}만`;
}

export function renderChart(container, items, { accent = "#0ea5e9", legendEl } = {}) {
  if (!container || !Array.isArray(items) || items.length === 0) return;

  const innerWidth = VIEW_WIDTH - PADDING.left - PADDING.right;
  const innerHeight = VIEW_HEIGHT - PADDING.top - PADDING.bottom;
  const baseline = VIEW_HEIGHT - PADDING.bottom;
  const maxValue = Math.max(...items.map((item) => Number(item.total) || 0), 1);

  const svg = svgNode("svg", {
    viewBox: `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`,
    width: "100%",
    preserveAspectRatio: "xMidYMid meet",
    "aria-hidden": "true",
    focusable: "false"
  });
  svg.style.display = "block";
  svg.style.width = "100%";
  svg.style.height = "auto";

  const defs = svgNode("defs");
  const gradient = svgNode("linearGradient", {
    id: GRADIENT_ID,
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  });
  gradient.append(
    svgNode("stop", { offset: "0%", "stop-color": accent, "stop-opacity": "1" }),
    svgNode("stop", { offset: "100%", "stop-color": accent, "stop-opacity": "0.45" })
  );
  defs.append(gradient);
  svg.append(defs);

  [0, 0.5, 1].forEach((fraction) => {
    const y = baseline - innerHeight * fraction;
    svg.append(
      svgNode("line", {
        x1: PADDING.left,
        y1: y,
        x2: VIEW_WIDTH - PADDING.right,
        y2: y,
        stroke: "currentColor",
        "stroke-opacity": fraction === 0 ? "0.18" : "0.08",
        "stroke-width": "1"
      })
    );
  });

  const slotWidth = innerWidth / items.length;
  const barWidth = Math.min(72, slotWidth * 0.52);

  items.forEach((item, index) => {
    const total = Number(item.total) || 0;
    const barHeight = (total / maxValue) * innerHeight;
    const x = PADDING.left + slotWidth * index + (slotWidth - barWidth) / 2;
    const y = baseline - barHeight;
    const centerX = x + barWidth / 2;

    if (barHeight > 0) {
      svg.append(
        svgNode("rect", {
          x,
          y,
          width: barWidth,
          height: barHeight,
          rx: "6",
          fill: `url(#${GRADIENT_ID})`
        })
      );
    }

    const valueLabel = svgNode("text", {
      x: centerX,
      y: Math.max(y - 8, PADDING.top - 12),
      "text-anchor": "middle",
      "font-size": "12",
      fill: "currentColor",
      "fill-opacity": "0.8"
    });
    valueLabel.textContent = formatCompact(total);
    svg.append(valueLabel);

    const yearLabel = svgNode("text", {
      x: centerX,
      y: baseline + 18,
      "text-anchor": "middle",
      "font-size": "12",
      fill: "currentColor",
      "fill-opacity": "0.6"
    });
    yearLabel.textContent = String(item.year);
    svg.append(yearLabel);
  });

  container.replaceChildren(svg);

  if (legendEl) {
    const entry = document.createElement("li");
    const dot = document.createElement("span");
    dot.setAttribute("aria-hidden", "true");
    dot.style.display = "inline-block";
    dot.style.width = "10px";
    dot.style.height = "10px";
    dot.style.borderRadius = "50%";
    dot.style.marginRight = "6px";
    dot.style.background = accent;
    entry.append(dot, "세전 총보상");
    legendEl.replaceChildren(entry);
  }
}
