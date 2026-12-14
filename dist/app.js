"use strict";
const main = document.querySelector("main"),
  cache = {},
  state = {
    id: "spinner",
    period: "2016",
    unit: "daily",
    search: "",
    group: "All",
    subject: "switch",
    mode: "past",
    cut: "2022-12",
    window: "2023",
    choice: "",
    sealed: false,
  };
let panel,
  metrics,
  ev,
  tw,
  version = 0;
const get = (k) =>
  (cache[k] ??= fetch("data/" + k + ".json?v=50")
    .then((r) => {
      if (!r.ok) throw Error(k);
      return r.json();
    })
    .catch((e) => {
      delete cache[k];
      throw e;
    }));
const topic = (id) => panel.topics.find((t) => t.id === id),
  fmt = (v) => (v == null ? "—" : Math.round(v).toLocaleString("en-US")),
  pct = (v) => (v == null ? "—" : (100 * v).toFixed(1) + "%"),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const head = (k, n, d) =>
  `<section class="intro"><div class="k">${k}</div><h1>${n}</h1><p class="lead">${d}</p></section>`;
const select = (id, n, opts, chosen) =>
  `<label class="field">${n}<select id="${id}">${opts.map(([k, v]) => `<option value="${esc(k)}" ${chosen === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
const table = (h, rows) =>
  `<div class="scroll"><table><thead><tr>${h.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((x) => "<td>" + x + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
const stats = (r) =>
  `<div class="stats">${r.map(([n, v]) => `<div><strong>${v}</strong><small>${n}</small></div>`).join("")}</div>`;
const evidence = (arr) =>
  arr
    .map(
      (e) =>
        `<article class="note"><small>${esc(e.date)} · ${esc(e.geography)}</small><b><a href="${esc(e.url)}">${esc(e.title)}</a></b><p>${esc(e.summary)}</p></article>`,
    )
    .join("");
const windows = ["2016", "2019", "2023"].map((y) => [y, y + "–2025"]);
function plot(labels, series, caption) {
  const vs = series.flatMap((s) => s.v.filter((x) => x != null));
  if (!vs.length)
    return '<p class="paper">No comparable observations in this window.</p>';
  const max = Math.max(1, ...vs);
  const fmtTick = (n) =>
    n === 0
      ? "0"
      : n >= 1e6
        ? +(n / 1e6).toFixed(2) + "m"
        : n >= 1000
          ? +(n / 1000).toFixed(1) + "k"
          : +n.toFixed(2);
  const x = (i) => 70 + (610 * i) / Math.max(1, labels.length - 1);
  const y = (v) => 205 - (180 * v) / max;
  const axes = [0, 0.5, 1]
    .map(
      (v) =>
        `<line x1="67" x2="680" y1="${y(v * max)}" y2="${y(v * max)}" stroke="#bdb7ab" stroke-dasharray="3 4"/><text x="59" y="${y(v * max) + 4}" text-anchor="end">${fmtTick(v * max)}</text>`,
    )
    .join("");
  const ticks = [
    ...new Set([0, Math.floor((labels.length - 1) / 2), labels.length - 1]),
  ]
    .map(
      (i) =>
        `<text x="${x(i)}" y="233" text-anchor="${!i ? "start" : i === labels.length - 1 ? "end" : "middle"}">${esc(labels[i])}</text>`,
    )
    .join("");
  const colors = ["#105f68", "#b0371c"];
  const paths = series
    .map((s, k) => {
      const path = s.v
        .map((v, i) =>
          v == null
            ? ""
            : (i && s.v[i - 1] != null ? "L" : "M") + x(i) + " " + y(v),
        )
        .join(" ");
      return (
        `<path d="${path}" stroke="${colors[k]}" fill="none" stroke-width="2.8" ${k ? 'stroke-dasharray="6 4"' : ""}/>` +
        s.v
          .map((v, i) =>
            v == null
              ? ""
              : `<circle cx="${x(i)}" cy="${y(v)}" r="${labels.length < 20 ? 3 : 1.3}" fill="${colors[k]}"/>`,
          )
          .join("")
      );
    })
    .join("");
  const hits = labels
    .map((label, i) => {
      const values = series
        .map(
          (s) =>
            esc(s.n) +
            " " +
            (s.v[i] == null
              ? "—"
              : s.v[i].toLocaleString("en-US", { maximumFractionDigits: 2 })),
        )
        .join(" · ");
      return `<g class="point" data-value="${esc(label)} · ${values}"><path stroke="#595248" stroke-dasharray="4 3" d="M${x(i)} 15 V205"/>${series.map((s, k) => (s.v[i] == null ? "" : `<circle cx="${x(i)}" cy="${y(s.v[i])}" r="5" stroke="${colors[k]}" fill="#fff" stroke-width="2"/>`)).join("")}</g>`;
    })
    .join("");
  return `<figure class="plot"><div class="plotFrame"><svg viewBox="-20 0 720 245" role="img" aria-label="${esc(caption)}"><g fill="#625f59" class="axes" font-size="14" font-family="DM,Arial">${axes}${ticks}</g>${paths}${hits}</svg>
  <input type="range" value="0" min="0" max="${labels.length - 1}" step="1" class="chartProbe" aria-label="Inspect a data point"></div>
  <output class="plotValue">Select a point to see its value.</output>
  <figcaption>${esc(caption)}</figcaption></figure>`;
}
function connectPlots() {
  main.querySelectorAll(".plot").forEach((plot) => {
    const input = plot.querySelector(".chartProbe");
    const output = plot.querySelector(".plotValue");
    const dots = plot.querySelectorAll(".point");
    let selected = null;
    function highlight(i) {
      if (selected) selected.classList.remove("selected");
      input.value = i;
      selected = dots[Number(input.value)];
      selected.classList.add("selected");
      output.textContent = selected.dataset.value;
      input.setAttribute("aria-valuetext", selected.dataset.value);
    }
    const hover = (e) => {
      const box = input.getBoundingClientRect();
      highlight(
        Math.round(((e.clientX - box.left) * Number(input.max)) / box.width),
      );
    };
    input.setAttribute("aria-valuetext", dots[0].dataset.value);
    input.onpointermove = hover;
    input.onpointerdown = hover;
    input.oninput = input.onfocus = () => highlight(input.value);
  });
}

function arch() {
  return (
    head(
      "The collection",
      "The attention archive",
      "Track ten years of English Wikipedia readership across 50 articles. Compare the timing of their peaks and how much interest lasted.",
    ) +
    atlas() +
    `<div class="fields"><label class="field">Search the archive<input id="search" type="search" placeholder="Try matcha" value="${esc(state.search)}"></label>${select(
      "group",
      "Collection",
      ["All", ...new Set(panel.topics.map((t) => t.category))].map((x) => [
        x,
        x,
      ]),
      state.group,
    )}<div id="which"></div></div><div id="entry"></div>`
  );
}
function entry() {
  const ts = panel.topics.filter(
    (t) =>
      (state.group === "All" || t.category === state.group) &&
      t.name
        .toLowerCase()
        .replaceAll("’", "'")
        .includes(state.search.toLowerCase().replaceAll("’", "'")),
  );
  if (ts.length && !ts.some((t) => t.id === state.id)) state.id = ts[0].id;
  document.querySelector("#which").innerHTML = select(
    "id",
    ts.length + " matching entries",
    ts.map((t) => [t.id, t.name]),
    state.id,
  );
  const box = document.querySelector("#entry");
  if (!ts.length) {
    box.textContent = "No matching topics. Try another term.";
    return;
  }
  const t = topic(state.id),
    i = panel.months.indexOf(state.period + "-01"),
    labs = panel.months.slice(i),
    daily = t.daily.slice(i),
    raw = t.raw.slice(i),
    m = metrics[t.id][state.period],
    sources = ev.filter((e) => e.topic === t.name);
  box.innerHTML = `<div class="k">${esc(t.category)}</div><h2>${esc(t.name)}</h2><p>${esc(t.scope)} ${t.id === "switch" ? '<a href="#case">Compare hardware sales</a>' : t.id === "spinner" ? '<a href="#replay">Replay the June 2017 order</a>' : ""}</p><div class="fields">${select("period", "Observation window", windows, state.period)}${select(
    "unit",
    "Chart measure",
    [
      ["daily", "Average daily views"],
      ["raw", "Monthly views"],
    ],
    state.unit,
  )}</div>${plot(labs, [{ n: t.name, v: state.unit === "daily" ? daily : raw.map((v, j) => (daily[j] == null ? null : v)) }], "English Wikipedia · " + (state.unit === "daily" ? "average daily views by month" : "total views by month") + ". Gaps indicate missing or excluded observations.")}${
    m.peak
      ? stats([
          ["Highest daily average", fmt(m.peak)],
          ["Observed high", labs[m.index]],
          ["Months to half-height", m.half ?? "Unresolved"],
          ["Retention, months 4–6", pct(m.ret)],
        ])
      : ""
  }${m.edge ? '<p class="sub">The observed high falls at the edge of the available record.</p>' : ""}<details><summary>All lifecycle measures</summary>${
    m.peak
      ? table(
          ["Measure", "Value"],
          [
            ["Months from first observation to peak", m.monthsToPeak],
            ["Three-month growth into peak", pct(m.growth)],
            ["Peak share of 12 monthly rates", pct(m.concentration)],
            ["Months at or above ¼ of peak in first 12", m.sustained ?? "—"],
            [
              "Local revival candidates",
              m.revival.map((j) => labs[j]).join(", ") || "None observed",
            ],
            ["Year-lag correlation", m.season?.toFixed(2) ?? "—"],
            [
              "Volatility of monthly log change",
              m.volatility?.toFixed(2) ?? "—",
            ],
          ],
        )
      : "Insufficient observations."
  }<a href="docs/archive-method.html">Definitions and examples</a></details><details><summary>Read the monthly figures</summary>${table(
    ["Month", "Raw views", "Eligible daily average"],
    labs.map((m, j) => [m, fmt(raw[j]), fmt(daily[j])]),
  )}</details>${sources.length ? "<h2>Commercial record</h2>" + evidence(sources) : ""}<p><a href="${esc(t.url)}">Source response</a> · <a href="data/monthly.csv" download>Download the panel</a></p>`;
  connectPlots();
}
let checks, cohorts;
const errorPct = (v) => (100 * v).toFixed(2) + "%";
function poolComparison() {
  const rows = ["6", "12"].flatMap((k) => {
    const c = cohorts[k];
    return [
      [
        k + " months",
        "Original 24",
        c.n,
        errorPct(c.peers24),
        errorPct(c.peers50),
        errorPct(c.last),
      ],
      [
        k + " months",
        "Added 26",
        c.added.n,
        "—",
        errorPct(c.added.three),
        errorPct(c.added.last),
      ],
    ];
  });
  return `<section class="robust" id="pool-comparison"><span class="k">From 24 to 50</span>
  <h2>Why did the result change?</h2>
  <p>First, keep the original 278 forecasts in each test and give the model more histories to choose from. With twelve months of input, its average error rose from ${errorPct(cohorts["12"].peers24)} to ${errorPct(cohorts["12"].peers50)}. It still beat the simple rule on those same cases.</p>
  <p>Then score the 311 forecasts for the new titles. Repeating last month’s figure worked better on this group by enough to reverse the overall result.</p>
  ${table(["History", "Titles tested", "Cases", "24-title pool", "50-title pool", "Last month"], rows)}
  <p class="sub">Each pool uses the median prediction from three other titles. The original study made no forecasts for the new titles. These are retrospective tests of readership. They cannot establish how many units a shop will sell.</p>
  <div class="actions"><a href="data/paired-6.csv" download>Paired forecasts · 6 months</a><a href="data/paired-12.csv" download>Paired forecasts · 12 months</a></div></section>`;
}
function scoringExhibit() {
  const points = (x) => (x > 0 ? "+" : "") + (100 * x).toFixed(2) + " pp";
  const results = ["6", "12"].map((k) => {
    const rows = checks[k],
      gaps = rows.map((r) => r.excludedGap);
    const low = Math.min(...gaps),
      high = Math.max(...gaps);
    return [
      k + " months",
      rows.filter((r) => r.gap < 0).length + " / " + rows.length,
      points(low) + " to " + points(high),
      low < 0 && high > 0 ? "Yes" : "No",
    ];
  });
  const breakdown = ["6", "12"]
    .map(
      (k) => `<details><summary>${k}-month inputs · all titles</summary>
    ${table(
      [
        "Title",
        "Tests",
        "Three peers",
        "Last reading",
        "Gap",
        "Gap if omitted",
      ],
      checks[k].map((row) => [
        esc(topic(row.id).name),
        row.n,
        pct(row.peers),
        pct(row.baseline),
        points(row.gap),
        points(row.excludedGap),
      ]),
    )}
    <a href="data/backtest-${k}.csv" download>Download all ${k}-month forecasts</a></details>`,
    )
    .join("");
  return `<section class="robust"><span class="k">Sensitivity check</span><h2>Could one title change the result?</h2>
    <p>Remove one title’s forecast errors at a time, keeping all predictions fixed. Repeating last month’s reading still wins in every one of the 50 recalculations for each lookback.</p>
    ${table(["Lookback", "Titles where peers win", "Range after omitting one title", "Ranking flips?"], results)}
    <p class="sub">The gap is peer error minus last-reading error in percentage points. Negative values favour peers. This checks the influence of each title on the score. The models were never retrained, and both windows use the same test period.</p>
    ${breakdown}</section>`;
}

function twins() {
  const past = state.mode === "past",
    m =
      (past ? tw.asOf[state.cut] : tw.descriptive[state.window])[
        state.subject
      ] || [],
    t = topic(state.subject);
  let info =
    '<p class="paper">This subject lacks a complete comparison window. Choose another period or subject.</p>';
  if (m.length) {
    const h = m[0],
      o = topic(h.id),
      slice = (t, a, b) =>
        t.daily.slice(panel.months.indexOf(a), panel.months.indexOf(b) + 1),
      norm = (v) => v.map((x) => (x * v.length) / v.reduce((a, b) => a + b, 0)),
      a = norm(slice(t, h.queryStart, h.queryEnd)),
      b = norm(slice(o, h.start, h.end));
    info = `<h2>${t.name} &amp; ${o.name}</h2><p>Each line averages 1 within its own window. The largest monthly gap between the two curves is ${Math.max(...a.map((x, i) => Math.abs(x - b[i]))).toFixed(2)} average-level units.</p>${plot(
      a.map((_, i) => "Month " + (i + 1)),
      [
        { n: t.name, v: a },
        { n: o.name, v: b },
      ],
      "Solid teal: " +
        t.name +
        " (" +
        h.queryStart +
        " to " +
        h.queryEnd +
        "). Dashed red: " +
        o.name +
        " (" +
        h.start +
        " to " +
        h.end +
        ").",
    )}${table(
      ["Match", "Peer dates", "Distance"],
      m.map((v) => [
        topic(v.id).name,
        v.start + " to " + v.end,
        v.distance.toFixed(3),
      ]),
    )}`;
  }
  return (
    head(
      "The comparisons",
      "Can the past predict next month?",
      "Choose an article to see which histories most closely matched it. The test below checks whether those matches helped predict the next month of readership.",
    ) +
    `<div class="fields">${select(
      "subject",
      "Subject",
      [...panel.topics]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((t) => [t.id, t.name]),
      state.subject,
    )}${select(
      "mode",
      "Comparison",
      [
        ["past", "Past six-month matches"],
        ["all", "Same dates"],
      ],
      state.mode,
    )}${
      past
        ? select(
            "cut",
            "Information through",
            Object.keys(tw.asOf).map((x) => [x, x]),
            state.cut,
          )
        : select("window", "Whole window", windows, state.window)
    }</div>${info}<section class="paper"><h2>Did the match help?</h2><p>For each lookback, we tested ${tw.backtest["6"].n} one-month forecasts from January 2023 to October 2025. Repeating the latest reading beat both alternatives shown here.</p>${table(
      ["Lookback", "Three analogues", "Latest month", "Year-ago month"],
      ["6", "12"].map((k) => [
        k + " months",
        errorPct(tw.backtest[k].errors.three),
        errorPct(tw.backtest[k].errors.last),
        errorPct(tw.backtest[k].errors.seasonal),
      ]),
    )}<p class="sub">Lower is better. Error is the absolute miss divided by the subject’s average rate over the input window. Compare methods within a row.</p></section>${poolComparison()}${scoringExhibit()}`
  );
}
const choices = [
  ["pilot", "Try a small batch", 40, 0],
  ["full", "Stock the shelf", 100, 0],
  ["wait", "Wait a month", 100, 1],
  ["bulk", "Buy in bulk", 250, 0],
  ["pass", "Pass on the order", 0, 0],
];
async function replay() {
  let p = await get("decision"),
    title = head(
      "Buying decision · 5 June 2017",
      "How many spinners would you buy?",
      "Your supplier wants a number. You have $600 in the till and one chance to order. Choose a quantity before you see what happened next.",
    );
  const terms =
    '<p class="sub">You start with $600. Each toy costs $3 and sells for $8, with a $0.50 fee per retail sale. Marketing costs $60 if you order. Demand starts at 55 units and falls 25% each month. After month four, 30% of leftovers clear at $4.50 and the rest at $1.</p>';
  if (!state.sealed)
    return (
      title +
      `<div class="split"><section><h2>The buying brief</h2><p>You buy for a small US toy shop. Here’s what a wholesaler and a retailer had reported by June 5.</p>${evidence(p.evidence)}</section><section><h2>What you can see</h2>${plot(p.months, [{ n: "Article views", v: p.views }], "Monthly article views through May 2017. January–March have no returned counts.")}<p class="sub">Views jumped from 210,404 in April to 2,313,025 in May. Counts come from a later historical extract.</p></section></div><div class="paper"><h2>Place your order</h2>${terms}${choices.map(([k, n, u, d]) => `<label class="radio"><input type="radio" name="decision" value="${k}" ${state.choice === k ? "checked" : ""}>${n} · ${u} units${u ? (d ? " in month two" : " immediately") : ""}</label>`).join("")}<div class="actions"><button id="seal" ${state.choice ? "" : "disabled"}>See what happened</button></div></div>`
    );
  const a = await get("outcome"),
    c = choices.find((x) => x[0] === state.choice);
  const result = launchCase(c[2], 0, c[3]);
  const call = c[2]
    ? `You ordered ${c[2]} spinners ${c[3] ? "in month two" : "immediately"}.`
    : "You passed on the order.";
  const headline = result.shortfall
    ? `You needed ${priceLabel(result.shortfall)} more upfront`
    : result.profit === 0
      ? "You kept the $600"
      : `A ${priceLabel(Math.abs(result.profit))} ${result.profit > 0 ? "profit" : "loss"} after four months`;
  return (
    head(
      "Buying game · Your result",
      headline,
      call +
        " The receipt uses the shop’s hypothetical demand. The chart shows what actually happened to readership.",
    ) +
    `<div class="split outcome"><section><h2>What happened next</h2>${plot(a.months, [{ n: "Views", v: a.views }], "Observed readership. The buying decision followed the May 2017 observation.")}${evidence(a.evidence)}</section><section><h2>Your hypothetical shop</h2>${shopOutcome(c[2], c[3])}<div class="actions"><a href="#lab/${c[2]}/0/${c[3]}">Inspect this order in the ledger</a><button id="again">Try again</button><a href="#orders">Test different delivery times</a></div></section></div>`
  );
}
function research() {
  return (
    head(
      "Research desk",
      "Sources and methods",
      "Read the two-page analyst brief, check the calculations or download the underlying data.",
    ) +
    `<div class="split"><section><h2>Read the research</h2><a class="chapter" href="brief.pdf"><h3>Analyst brief (PDF)</h3></a><a class="chapter" href="docs/order-policy.html"><h3>Order sizing under uncertainty</h3></a><a class="chapter" href="#case"><h3>Nintendo Switch · Readership and sales</h3></a>${[
      ["research-report", "What the archive shows"],
      ["archive-method", "How to read the archive"],
      ["evidence", "The evidence register"],
      ["twins-methodology", "How the matching works"],
      ["twins-learning", "A worked forecast"],
      ["finance", "How the shop makes money"],
      ["landscape", "Related projects and naming research"],
    ]
      .map(
        ([k, s]) =>
          `<a class="chapter" href="docs/${k}.html"><h3>${s}</h3></a>`,
      )
      .join(
        "",
      )}</section><section><h2>Data and code</h2><a class="chapter" href="https://github.com/tannistha-kala/hype-ledger/archive/refs/heads/main.zip"><h3>Source code, tests and data (ZIP)</h3></a><p>There are 5,617 observed topic-months. After excluding the affected air-fryer months, 5,585 are eligible for comparison.</p><div class="actions"><a class="btn" href="data/monthly.csv" download>Download the panel</a><a href="data/sources.json">Source register</a><a href="docs/dictionary.html">Data dictionary</a><a href="data/orders.csv">Inventory scenarios</a></div><div class="paper"><h2>About this edition</h2><p>Tannistha Kala’s independent, AI-assisted student project. The monthly records measure readership. A shop’s costs, demand and receipts are separate assumptions that you can change.</p></div><a href="media/credits.json">Photography credits</a> · <a href="media/font-credits.json">Type credits</a></section></div>`
  );
}
function decorateIntro(intro, route) {
  if (route === "archive") {
    const samples = ["spinner", "bubble", "crocs"];
    intro.classList.add("indexIntro");
    intro.innerHTML = `<div>${intro.innerHTML}</div>
    <aside aria-label="Three sample histories"><div class="figureTitle"><span>Daily views, 2016–25</span><span>Retention</span></div>
    ${samples.map((id, i) => strip(topic(id), i)).join("")}
    <p class="source-note">Each line uses its own peak. Retention shows the share left in months four to six.</p></aside>`;
  }
  const icons = {
    replay: ["spinner-cutout.webp", "Fidget spinner"],
    case: ["switch.webp", "Nintendo Switch"],
  };
  if (icons[route]) {
    const [src, alt] = icons[route];
    intro.classList.add("illustrated");
    intro.insertAdjacentHTML(
      "beforeend",
      `<img class="marginArt" src="media/${src}" alt="${alt}">`,
    );
  }
}
async function render() {
  const rev = ++version,
    [r, id] = location.hash.slice(1).split("/");
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === "#" + (r || "home")) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  try {
    let html, orders;
    main.setAttribute("aria-busy", "true");
    const timer = setTimeout(() => {
      if (version === rev && main.getAttribute("aria-busy") === "true")
        main.innerHTML =
          '<p role="status" class="intro">Loading the research data…</p>';
    }, 300);
    if (r === "archive") {
      [panel, metrics, ev] = await Promise.all(
        ["archive", "metrics", "evidence"].map(get),
      );
      if (id && topic(id)) {
        state.id = id;
        state.period = "2016";
        state.unit = "daily";
        state.group = "All";
        state.search = "";
      }
      html = arch();
    } else if (r === "twins") {
      [panel, tw, checks, cohorts] = await Promise.all(
        ["archive", "twins", "robustness", "cohorts"].map(get),
      );
      html = twins();
    } else if (r === "replay") html = await replay();
    else if (r === "orders") {
      orders = await get("orders");
      html = orderView();
    } else if (r === "case") html = switchCase(await get("switch"));
    else if (r === "lab") html = shopView();
    else if (r === "research") html = research();
    else {
      [panel, metrics, tw] = await Promise.all(
        ["archive", "metrics", "forecast"].map(get),
      );
      html = home();
    }
    if (version !== rev) return;
    clearTimeout(timer);
    main.removeAttribute("aria-busy");
    main.dataset.page = r || "home";
    main.innerHTML = html;
    if (r === "archive") {
      entry();
      if (id && topic(id)) {
        document.querySelector("#entry").scrollIntoView({ block: "start" });
      }
    }
    const intro = main.querySelector(".intro");
    if (intro) decorateIntro(intro, r);
    if (r !== "archive") connectPlots();
    if (r === "orders") initOrders(orders);
    if (document.getElementById("curves")) initCover();
    const title = main.querySelector("h1")?.innerText.replace(/\s+/g, " ");
    document.title = title ? title + " | Hype Ledger" : "Hype Ledger";
    if (r === "lab") initShop(location.hash.split("/").slice(1));
  } catch (e) {
    if (rev === version) main.removeAttribute("aria-busy");
    if (rev === version)
      main.innerHTML =
        '<div class="paper" role="alert">The data for this section could not load. Check your connection. <button id="retry">Try again</button></div>';
  }
}
main.addEventListener("change", (e) => {
  const n = e.target;
  if (["sort-atlas", "atlas-group"].includes(n.id))
    document.getElementById("atlas-rows").innerHTML = atlasRows(
      document.getElementById("sort-atlas").value,
      document.getElementById("atlas-group").value,
    );
  else if (n.name === "decision") {
    state.choice = n.value;
    document.querySelector("#seal").disabled = false;
  } else if (["id", "period", "unit", "group"].includes(n.id)) {
    state[n.id] = n.value;
    if (n.id === "id") history.replaceState(null, "", "#archive/" + n.value);
    entry();
  } else if (["subject", "mode", "cut", "window"].includes(n.id)) {
    state[n.id] = n.value;
    render();
  }
});
main.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    state.search = e.target.value;
    entry();
  }
});
main.addEventListener("click", (e) => {
  const chosen = e.target.closest(".stripe");
  if (chosen && chosen.hash === location.hash) {
    e.preventDefault();
    render();
    return;
  }
  if (e.target.id === "retry") render();
  if (e.target.id === "seal" && state.choice) {
    state.sealed = true;
    render();
    window.scrollTo(0, 0);
  }
  if (e.target.id === "again") {
    state.sealed = false;
    state.choice = "";
    render();
    window.scrollTo(0, 0);
  }
});
const menu = document.getElementById("menu");
function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close ×" : "Menu +";
  document.querySelector(".mast").classList.toggle("open", open);
}
menu.onclick = () => showMenu(menu.getAttribute("aria-expanded") !== "true");
document.querySelector("nav").addEventListener("click", () => showMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    menu.focus();
  }
});
window.addEventListener("hashchange", () => {
  showMenu(false);
  render();
  window.scrollTo(0, 0);
});
render();

function switchCase(rows) {
  const index = (key) => rows.map((r) => (100 * r[key]) / rows[0][key]);
  const chart = plot(
    rows.map((r) => "FY" + r.year),
    [
      { n: "Pageviews", v: index("views") },
      { n: "Hardware sell-in", v: index("sell_in_m") },
    ],
    "Both series start at 100 in FY2018. Exact inputs appear below.",
  );
  return (
    head(
      "Commercial case study · Nintendo Switch",
      "Nintendo Switch sales and readership",
      "From FY2018 to FY2020, annual views of the Nintendo Switch article fell 25.9%. Over those same two years, Nintendo’s annual hardware sell-in rose about 39.7%.",
    ) +
    `<section class="split"><div><h2>Eight fiscal years, indexed to 2018</h2>
    <p><strong style="color:#105f68">Pageviews (solid)</strong> &nbsp; <strong style="color:#b0371c">Hardware sell-in (dashed)</strong></p>${chart}</div>
    <div class="paper"><div class="k">Retail implications</div><h2>Would you cut the order?</h2>
    <p>A buyer following the article alone would have seen two consecutive declines. In that time Nintendo increased annual hardware sales from roughly 15 million to 21 million units.</p>
    <p>In FY2024 the signals reversed. Readership rose while hardware sales fell. Before changing an order, I’d check local weekly receipts, stockouts and units sold per store. None of those appears in a pageview count.</p></div></section>
    <section class="verdict"><h2>Three of seven annual changes went in opposite directions</h2>
    ${table(
      [
        "Year ended March",
        "English Wikipedia views",
        "Approx. sell-in (million units)",
        "Direction vs prior year",
      ],
      rows.map((r) => [
        r.year,
        fmt(r.views),
        r.sell_in_m.toFixed(2),
        r.direction === "Opposite"
          ? '<b style="color:#b0371c">Opposite</b>'
          : r.direction,
      ]),
    )}
    <p>Each row sums April through March. FY2018 was the first full year after launch. Annual hardware volumes come from subtracting successive rounded worldwide cumulative totals for the original Switch family. The series stops before Switch 2.</p>
    <p>Nintendo counts sales to business partners and direct customers. A shop may still hold those units. English Wikipedia counts pageviews worldwide, including repeat visits. This single case cannot establish a general relationship between attention and purchases.</p>
    <div class="actions"><a href="https://www.nintendo.co.jp/ir/pdf/2026/261106e.pdf#page=22">Nintendo report · p. 22</a><a href="#archive/switch">Monthly readership</a><a download href="data/switch.csv">Annual data CSV</a></div></section>`
  );
}
