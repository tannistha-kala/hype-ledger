"use strict";
const priceLabel = (cents) =>
  (cents < 0 ? "−" : "") +
  "$" +
  (Math.abs(cents) / 100).toFixed(cents % 100 ? 2 : 0);
function orderGrid() {
  const rows = [40, 75, 100, 150, 250]
    .map((order) => {
      const cells = [0, 1, 2, 3]
        .map((lead) => {
          const result = launchCase(order, lead);
          const amount = result.profit;
          const tone =
            amount < -10000
              ? "loss2"
              : amount < 0
                ? "loss"
                : amount < 10000
                  ? "low"
                  : amount < 25000
                    ? "mid"
                    : amount < 40000
                      ? "high"
                      : "top";
          const label =
            order +
            " units, " +
            lead +
            (lead === 1
              ? " month of delivery lag, "
              : " months of delivery lag, ") +
            priceLabel(amount) +
            " operating profit";
          return `<td><a aria-label="${label}" class="cell ${tone}" href="#lab/${order}/${lead}">${priceLabel(amount)}</a></td>`;
        })
        .join("");
      return `<tr><th scope="row">${order}</th>${cells}</tr>`;
    })
    .join("");
  return `<figure class="exhibit"><div class="bar"><h2>Operating profit</h2><span class="mono">USD / 4 MONTHS</span></div>
    <table class="matrix"><caption>Delivery lag in months</caption><thead><tr><th>Units</th><th>Now</th><th>+1 mo</th><th>+2 mo</th><th>+3 mo</th></tr></thead><tbody>${rows}</tbody></table>
    <figcaption>Choose any result to inspect the order, cash flows and unsold stock.</figcaption></figure>`;
}

// Use one common calendar, scale each article to its own high, and leave gaps blank.
const palette = [
  "#ff6f52",
  "#ffa34d",
  "#f7d36e",
  "#96d692",
  "#56daca",
  "#61b8f7",
  "#a99afa",
];
const featured = [
  "spinner",
  "switch",
  "airpods",
  "dalgona",
  "bubble",
  "squish",
  "minecraft",
];
function ridge(t, i, small = false) {
  const m = metrics[t.id]["2016"],
    color = palette[i % palette.length],
    x = (j) => (2 + (j * 556) / 119).toFixed(2);
  let groups = [],
    points = [];
  t.daily.forEach((v, j) => {
    if (v == null) {
      points = [];
      return;
    }
    if (!points.length) groups.push(points);
    points.push([x(j), (60 - (54 * v) / m.peak).toFixed(2)]);
  });
  const key = (small ? "map" : "ridge") + t.id;
  const paths = groups
    .map((g) => {
      const d = "M" + g.map((p) => p.join(" ")).join(" L");
      return `<path d="${d} V60 H${g[0][0]} Z" fill="url(#${key})"/><path d="${d}" stroke="currentColor" fill="none" vector-effect="non-scaling-stroke" stroke-width="1.55" stroke-linejoin="round"/>`;
    })
    .join("");
  return `<svg viewBox="0 0 560 64" preserveAspectRatio="none" aria-hidden="true">
 <defs><pattern id="${key}" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M1 0V3" stroke="${color}" stroke-opacity=".4"/></pattern></defs>
 <path d="M0 60H560" stroke="#414857" vector-effect="non-scaling-stroke"/>${paths}
 <ellipse cx="${x(m.index)}" cy="6" rx="3.4" ry="4" fill="currentColor"/></svg>`;
}
function strip(t, i, small = false) {
  const m = metrics[t.id]["2016"];
  return `<a class="stripe" style="--ink:${palette[i % palette.length]}" href="#archive/${t.id}" title="${esc(t.name)} · Peak in ${panel.months[m.index]} · ${fmt(m.peak)} views per day">
 <span>${esc(t.name)}</span>${ridge(t, i, small)}<b>${pct(m.ret)}</b></a>`;
}
function calendarAxis() {
  return `<div class="scale"><span></span><div>${[2016, 2018, 2020, 2022, 2024].map((y) => `<span>${y}</span>`).join("")}</div><span></span></div>`;
}
function scoreChart() {
  return ["6", "12"]
    .map(
      (k) =>
        `<div class="mono">${k} months of history</div>${[
          ["last", "Last reading"],
          ["three", "Three matches"],
        ]
          .map(([method, label]) => {
            const v = tw.backtest[k].errors[method];
            return `<div class="score ${method}"><span>${label}</span><div><i style="width:${v * 400}%"></i></div>${(v * 100).toFixed(2)}%</div>`;
          })
          .join("")}`,
    )
    .join("");
}
function collectionNames() {
  return [...new Set(panel.topics.map((t) => t.category))];
}
function compareOptions() {
  return collectionNames().map((category) => {
    const options = panel.topics
      .filter((t) => t.category === category && !["spinner", "airpods"].includes(t.id))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((t) => `<option value="${t.id}" ${t.id === "bubble" ? "selected" : ""}>${esc(t.name)}</option>`)
      .join("");
    return `<optgroup label="${esc(category)}">${options}</optgroup>`;
  }).join("");
}
function atlas() {
  const groups = ["All", ...collectionNames()].map((x) => [x, x]);
  return `<details class="atlas"><summary>Compare all ${panel.topics.length} histories</summary>
  <p class="sub">Select a row to open its record. Each curve shows readership relative to its own peak. Retention measures the share of peak readership still there four to six months later. A dash means insufficient follow-up.</p>
  <div class="actions">${select("atlas-group", "Collection", groups, "All")}
  ${select("sort-atlas","Sort by",[["date","Peak date"],["ret","Retention, highest first"],["peak","Highest daily average"]],"date")}</div>
  <div id="atlas-rows">${atlasRows("date")}</div></details>`;
}
function atlasRows(key, group = "All") {
  const m = (t) => metrics[t.id]["2016"];
  const list = panel.topics.filter((t) => group === "All" || t.category === group).sort((a, b) =>
    key === "date"
      ? m(a).index - m(b).index
      : (m(b)[key] ?? -1) - (m(a)[key] ?? -1),
  );
  const rates = list.map((t) => m(t).ret).filter((r) => r != null).sort((a,b) => a-b);
  const mid = Math.floor(rates.length / 2);
  const median = rates.length % 2 ? rates[mid] : (rates[mid - 1] + rates[mid]) / 2;
  return `<p role="status">Median retention <b>${pct(median)}</b> across ${rates.length} of ${list.length} titles.</p>
  <div class="figureTitle"><span>2016–2025</span><span>Retention</span></div>${calendarAxis()}${list.map((t, i) => strip(t, i, true)).join("")}`;
}

function home() {
  return `<div class="spread">
 <section class="leadStory">
 <h1>The shelf life of a craze</h1>
 <p class="dek">Four to six months after its peak, the AirPods article averaged <b>${pct(metrics.airpods["2016"].ret)}</b> of its peak daily views. The fidget spinner article averaged just <b>${pct(metrics.spinner["2016"].ret)}</b>.</p>
 <section class="compare" aria-label="Article comparisons">
 <div class="legend"><span>Share of peak daily pageviews</span><label>Compare with <select aria-label="Comparison article" id="compare">${compareOptions()}</select></label></div>
 <div id="curves"></div>
 <div class="track"><button id="avg">Show average</button><input type="range" min="0" max="12" step="1" value="5" id="month" aria-label="Months from peak"><output id="monthname" for="month"></output></div>
 <div id="readout" aria-live="polite"></div>
 <p class="source-note">English Wikipedia, 2016–2025. Month zero is each article’s busiest month by average daily views. The shaded band marks months four to six. <a href="#archive">Explore ${panel.topics.length} titles in ${collectionNames().length} collections</a></p>
 </section></section>
 <aside class="rail">
 <div class="leadfile"><img src="media/spinner-cutout.webp" alt="Red fidget spinner"><p class="date">June 5, 2017</p><h2><a href="#replay">Would you still buy fidget spinners?</a></h2><p>A Michigan shop keeps selling out. An Ohio wholesaler is waiting for 10,000 units. You have $600 and one order to place.</p><a class="readlink" href="#replay">Replay the decision</a></div>
 <div><h2><a href="#case">Nintendo sold more consoles as readership fell</a></h2>
 <p>Change over two years, FY2018 to FY2020</p>
 <a href="#case" class="diverge"><span>Pageviews <b>−25.9%</b></span><i></i><span>Hardware sell-in <b>+39.7%</b></span></a>
 <a class="readlink" href="#case">Examine eight fiscal years</a></div>
 </aside></div>
 <section class="split editorial"><div>
 <h2>What would a late shipment cost?</h2><p>Suppose a small retailer orders 100 toys. If they arrive today, the shop earns <b class="positive">$390</b>. If they arrive three months late, it loses <b class="negative">$41.50</b>. The supplier charges the same either way.</p>
 <p>The model tests 181 order sizes against 12 combinations of demand and delivery time. With a $600 budget and a $100 loss limit, the model picks 96 units.</p>
 <div class="actions"><a class="btn" href="#orders">Change the loss limit</a><a href="#lab/100/3">Trace the loss</a></div>
 <p class="sub">The table assumes first-month demand of 55 units, falling 25% per month. Buying 250 units requires $210 beyond the $600 budget.</p></div>${orderGrid()}</section>
 <section class="split editorial"><div>
 <h2>Does a similar past predict the next month?</h2><p>Matching a year of history worked well on the original 24 titles. Across all 50, repeating last month’s readership gave a smaller average error with both six and twelve months of history.</p><a href="#twins" class="readlink">Inspect ${tw.backtest["6"].n} forecasts per window</a></div>
 <div class="scorecard">${scoreChart()}<p class="sub">Mean absolute error scaled to each input window. Lower is better. Compare within each pair.</p></div></section>`;
}
function initCover() {
  const find = (id) => document.getElementById(id),
    range = find("month"),
    chart = find("curves"),
    other = find("compare");
  const colors = ["#54d9c6", "#ffad4b", "#ff674d"];
  let data;
  let average = true;
  function draw() {
    const mobile = chart.clientWidth < 520,
      W = mobile ? 355 : 700,
      H = mobile ? 221 : 235,
      L = mobile ? 38 : 52,
      R = 14,
      B = H - 27,
      T = 14;
    const x = (i) => L + (i * (W - L - R)) / 12,
      y = (v) => T + (B - T) * (1 - v);
    const series = ["airpods", other.value, "spinner"].map((id) => topic(id));
    data = series.map((t) => {
      const m = metrics[t.id]["2016"];
      return {
        t,
        stamp: panel.months[m.index],
        values: t.daily
          .slice(m.index, m.index + 13)
          .map((v) => (v == null ? null : v / m.peak)),
      };
    });
    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map(
        (v) =>
          `<path d="M${L} ${y(v)} H${W - R}" stroke="#43484a" stroke-width=".8"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`,
      )
      .join("");
    const ticks = [0, 2, 4, 6, 8, 10, 12]
      .map(
        (i) =>
          `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">${i || "Peak"}</text>`,
      )
      .join("");
    const lines = data
      .map(
        ({ values }, i) =>
          `<path d="${values.map((v, j) => (v == null ? "" : (j && values[j - 1] != null ? "L" : "M") + x(j) + " " + y(v))).join(" ")}" stroke="${colors[i]}" fill="none" stroke-linejoin="round" stroke-width="2.8" ${i === 1 ? 'stroke-dasharray="6 3"' : ""}/>${values.map((v, j) => (v == null ? "" : `<circle cx="${x(j)}" cy="${y(v)}" r="2.6" fill="${colors[i]}"/>`)).join("")}`,
      )
      .join("");
    chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of peak pageviews by month for ${data.map((d) => esc(d.t.name)).join(", ")}"><rect x="${x(4)}" y="${T}" width="${x(6) - x(4)}" height="${B - T}" fill="#394043" opacity=".55"/>${grid}${ticks}${lines}<g id="guide"></g></svg>`;
    function set(j, mean = false) {
      average = mean;
      range.value = j;
      const n = Number(range.value);
      find("monthname").textContent = mean
        ? "Months 4–6"
        : n
          ? "Month " + n
          : "Peak month";
      range.setAttribute("aria-valuetext", find("monthname").textContent);
      find("guide").innerHTML = mean
        ? ""
        : `<path d="M${x(n)} ${T}V${B}" stroke="white" stroke-dasharray="2 3"/>` +
          data
            .map(({ values: v }, i) =>
              v[n] == null
                ? ""
                : `<circle cx="${x(n)}" cy="${y(v[n])}" r="5" stroke="${colors[i]}" stroke-width="3" fill="#171818"/>`,
            )
            .join("");
      find("readout").innerHTML = data
        .map(
          ({ t, values, stamp }, i) =>
            `<a href="#archive/${t.id}" style="--ink:${colors[i]}"><b>${pct(mean ? metrics[t.id]["2016"].ret : values[n])}</b><span>${esc(t.name)}</span><small>${new Date(stamp + "-01T00:00:00Z").toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })} peak</small></a>`,
        )
        .join("");
      if (
        data.some((d) =>
          mean ? metrics[d.t.id]["2016"].ret == null : d.values[n] == null,
        )
      )
        find("readout").innerHTML +=
          '<small class="nodata">A dash means the full period is unavailable.</small>';
    }
    set(range.value, average);
    function scrub(e) {
      const b = chart.querySelector("svg").getBoundingClientRect();
      set(
        Math.max(
          0,
          Math.min(
            12,
            Math.round(
              ((((e.clientX - b.left) * W) / b.width - L) * 12) / (W - L - R),
            ),
          ),
        ),
      );
    }
    let locked = false;
    chart.onpointermove = (e) => {
      if (!locked && e.pointerType === "mouse") scrub(e);
    };
    chart.onpointerleave = () => {
      if (!locked) set(5, true);
    };
    chart.onclick = (e) => {
      locked = true;
      scrub(e);
    };
    range.oninput = () => {
      locked = true;
      set(range.value);
    };
    find("avg").onclick = () => {
      locked = false;
      set(5, true);
    };
  }
  other.onchange = draw;
  draw();
  let width = chart.clientWidth;
  const watcher = new ResizeObserver(() => {
    if (!chart.isConnected) {
      watcher.disconnect();
      return;
    }
    if (chart.clientWidth !== width) {
      width = chart.clientWidth;
      requestAnimationFrame(() => {
        if (chart.isConnected) draw();
      });
    }
  });
  watcher.observe(chart);
}
