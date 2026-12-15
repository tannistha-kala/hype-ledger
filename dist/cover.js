"use strict";
const priceLabel = (cents) =>
  (cents < 0 ? "-" : "") +
  "$" +
  (Math.abs(cents) / 100).toFixed(cents % 100 ? 2 : 0);
function profitDescription(cents) {
  if (cents === 0) return "break even";
  return priceLabel(Math.abs(cents)) + (cents < 0 ? " loss" : " profit");
}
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
            (lead ? "delivery in " + lead + (lead === 1 ? " month" : " months") : "immediate delivery") +
            ", " + profitDescription(amount);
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
const palette = ["#c41b34", "#005e60", "#1b3bc9", "#771b98", "#254c25"];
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
 <path d="M0 60H560" stroke="#a8b3cd" vector-effect="non-scaling-stroke"/>${paths}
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
          ["last", "Last month"],
          ["three", "Three matches"],
        ]
          .map(([method, label]) => {
            const v = tw.backtest[k].errors[method];
            return `<div class="score ${method}"><span>${label}</span><div><i style="width:${v * 380}%"></i></div>${(v * 100).toFixed(2)}%</div>`;
          })
          .join("")}`,
    )
    .join("");
}
function collectionNames() {
  return [...new Set(panel.topics.map((t) => t.category))];
}
function compareOptions() {
  return collectionNames()
    .map((category) => {
      const options = panel.topics
        .filter(
          (t) =>
            t.category === category && !["spinner", "airpods"].includes(t.id),
        )
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(
          (t) =>
            `<option value="${t.id}" ${t.id === "bubble" ? "selected" : ""}>${esc(t.name)}</option>`,
        )
        .join("");
      return `<optgroup label="${esc(category)}">${options}</optgroup>`;
    })
    .join("");
}
function atlas() {
  const groups = ["All", ...collectionNames()].map((x) => [x, x]);
  return `<details class="atlas"><summary>Compare all ${panel.topics.length} histories</summary>
  <p class="sub">Select a row to open its record. Each curve shows readership relative to its own peak. Retention measures the share of peak readership still there four to six months later. Some articles peaked too recently to calculate retention.</p>
  <div class="actions">${select("atlas-group", "Collection", groups, "All")}
  ${select(
    "sort-atlas",
    "Sort by",
    [
      ["date", "Peak date"],
      ["ret", "Retention, highest first"],
      ["peak", "Highest daily average"],
    ],
    "date",
  )}</div>
  <div id="atlas-rows">${atlasRows("date")}</div></details>`;
}
function atlasRows(key, group = "All") {
  const m = (t) => metrics[t.id]["2016"];
  const list = panel.topics
    .filter((t) => group === "All" || t.category === group)
    .sort((a, b) =>
      key === "date"
        ? m(a).index - m(b).index
        : (m(b)[key] ?? -1) - (m(a)[key] ?? -1),
    );
  const rates = list
    .map((t) => m(t).ret)
    .filter((r) => r != null)
    .sort((a, b) => a - b);
  const mid = Math.floor(rates.length / 2);
  const median =
    rates.length % 2 ? rates[mid] : (rates[mid - 1] + rates[mid]) / 2;
  return `<p role="status">Median retention <b>${pct(median)}</b> across ${rates.length} of ${list.length} titles.</p>
  <div class="figureTitle"><span>January 2016 to December 2025</span><span>Retention</span></div>${calendarAxis()}${list.map((t, i) => strip(t, i, true)).join("")}`;
}

// A hypothetical 100-unit purchase, using the same cash assumptions as the simulator.
function stockSlip() {
  return `<div class="still">
    <div class="till" aria-hidden="true">
      <div class="ticket">
        <div class="shopline">HYPE LEDGER</div>
        <div class="stars">* * * &nbsp; ORDER ESTIMATE &nbsp; * * *</div>
        <div class="issue"><span>05 JUN 2017</span><span>USD</span></div>
        <div class="purchase"><span>FIDGET SPINNER</span><span>100 PCS</span></div>
        <div><span>100 × $3.00</span><span>300.00</span></div>
        <div><span>MARKETING</span><span>60.00</span></div>
        <div class="balance"><span>TOTAL</span><span>$360.00</span></div>
        <div class="remain"><span>CASH LEFT</span><span>$240.00</span></div>
        <div class="barcode"></div>
        <div class="serial">H L &nbsp; 0 5 &nbsp; 0 6 &nbsp; 2 0 1 7</div>
      </div>
    </div>
    <div class="spinLayer">
      <button class="spinner" type="button" aria-label="Spin the fidget spinner"><img fetchpriority="high" alt="" draggable="false" src="media/spinner-cutout.webp"></button>
    </div>
    <div class="price" aria-hidden="true"><span>UNIT COST</span><strong><sup>$</sup>3<sup>00</sup></strong></div>
    <span aria-hidden="true" class="pen">Give it a spin
      <svg viewBox="0 0 76 50" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="1.9" d="M73 46 C45 50 10 37 9 5 M3 19 Q6 12 9 4 L19 16"/></svg>
    </span>
  </div>`;
}
function home() {
  return `<section class="coverStory">
    <div class="storyText">
      <div class="k">Consumer research by Tannistha Kala</div>
      <h1>The shelf life<br>of a <i>craze</i></h1>
      <p class="standfirst">In May 2017, the English Wikipedia article on fidget spinners drew 2.3 million views. You run a toy shop with $600. How many would you order?</p>
      <p class="byline">50 trends across ten years <span>December 2026</span></p>
      <div class="actions"><a href="#replay" class="btn">${state.sealed ? "Review your order" : "Try the buying game"} <span aria-hidden="true" class="forward"></span></a>
      <a href="#archive" class="readlink">Explore all ${panel.topics.length} trends</a></div>
    </div>
    ${stockSlip()}
  </section>
  <section class="spread" aria-labelledby="peak-question">
    <div class="copy">
      <div class="k">The attention archive</div>
      <h2 id="peak-question">Which crazes lasted?</h2>
      <p>Four to six months after peaking, the AirPods article still drew ${pct(metrics.airpods["2016"].ret)} of its peak daily views. For fidget spinners, that figure was ${pct(metrics.spinner["2016"].ret)}.</p>
      <div id="readout" aria-live="polite"></div>
    </div>
    <div class="compare">
      <div class="legend"><span>Share of peak daily views</span><label>Compare with <select aria-label="Comparison article" id="compare">${compareOptions()}</select></label></div>
      <div id="curves"></div>
      <div class="track"><button id="avg">Show average</button><input type="range" min="0" max="12" step="1" value="5" id="month" aria-label="Months from peak"><output id="monthname" for="month"></output></div>
      <p class="source-note">Each line starts at the article’s peak. Shading marks months four to six. I used English Wikipedia pageviews from 2016 to 2025. <a href="docs/archive-method.html">How it’s measured</a></p>
    </div>
  </section>
  <section class="darkSpread">
    <div class="copy">
      <div class="k">Inventory risk</div>
      <h2>The cost of being three months late</h2>
      <p>A shop orders 100 toys. If the stock arrives today, the shop makes <b class="positive">$390</b>. A three-month delay turns that into a <b class="negative">$41.50 loss</b>. The supplier charges the same either way.</p>
      <p>Say you can afford to lose $100. Which order would you pick? I tested 181 order sizes under 12 different combinations of demand and delivery time.</p>
      <div class="actions"><a class="btn" href="#orders">Set a loss limit <span aria-hidden="true" class="forward"></span></a><a href="#lab/100/3">Trace the loss</a></div>
    </div>
    <div>${orderGrid()}<p class="source-note">Simulated demand starts at 55 units and falls 25% each month. An order of 250 units exceeds the shop’s $600 budget by $210.</p></div>
  </section>
  <section class="dispatch">
    <div class="insight">
      <div class="k">Commercial case study</div>
      <h2><a href="#case">Nintendo sold more consoles as readership fell</a></h2>
      <div class="consoleStory"><img loading="lazy" src="media/switch.webp" alt="Nintendo Switch console">
        <dl><dt>Pageviews fell</dt><dd class="negative">25.9%</dd>
        <dt>Hardware sell-in rose</dt><dd class="positive">39.7%</dd></dl></div>
      <p>Between FY2018 and FY2020, interest in the Switch article fell. Would you have cut your order for accessories?</p>
      <a href="#case" class="readlink">Examine eight fiscal years <span aria-hidden="true" class="forward"></span></a>
    </div>
    <div class="insight">
      <div class="k">Forecasts</div>
      <h2><a href="#twins">Can one craze help predict another?</a></h2>
      <div class="scorecard">${scoreChart()}</div>
      <p>I matched each article with three others that had followed a similar path. Simply repeating last month’s figure gave smaller errors, shown by the shorter bars.</p>
      <a href="#twins" class="readlink">Check ${tw.backtest["6"].n} forecasts per window <span aria-hidden="true" class="forward"></span></a>
    </div>
  </section>`;
}
function wireSpinner() {
  const spin = document.querySelector(".spinner");
  if (!spin) return;
  let rotation = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  spin.addEventListener("click", () => {
    rotation += reduced.matches ? 36 : 1477;
    spin.style.transform = "rotate(" + rotation + "deg)";
  });
}

function initCover() {
  wireSpinner();
  const find = (id) => document.getElementById(id),
    range = find("month"),
    chart = find("curves"),
    other = find("compare");
  const colors = ["#005e60", "#1b3bc9", "#cb2037"];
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
          `<path d="M${L} ${y(v)} H${W - R}" stroke="#a2adc8" stroke-width=".8"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`,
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
    chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of peak pageviews by month for ${data.map((d) => esc(d.t.name)).join(", ")}"><rect x="${x(4)}" y="${T}" width="${x(6) - x(4)}" height="${B - T}" fill="#fff08e" opacity=".55"/>${grid}${ticks}${lines}<g id="guide"></g></svg>`;
    function set(j, mean = false) {
      average = mean;
      range.value = j;
      const n = Number(range.value);
      find("monthname").textContent = mean
        ? "Months 4 to 6"
        : n
          ? "Month " + n
          : "Peak month";
      range.setAttribute("aria-valuetext", find("monthname").textContent);
      find("guide").innerHTML = mean
        ? ""
        : `<path d="M${x(n)} ${T}V${B}" stroke="currentColor" stroke-dasharray="2 3"/>` +
          data
            .map(({ values: v }, i) =>
              v[n] == null
                ? ""
                : `<circle cx="${x(n)}" cy="${y(v[n])}" r="5" stroke="${colors[i]}" stroke-width="3" fill="#fff"/>`,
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
          '<small class="nodata">The archive ends before this comparison is complete.</small>';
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
