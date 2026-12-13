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
            " months of delivery lag, " +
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
function miniCurve(id) {
  const t = topic(id),
    m = metrics[id]["2016"];
  const values = t.daily.slice(m.index, m.index + 13).map((v) => v / m.peak);
  const d = values
    .map(
      (v, i) => (i ? "L" : "M") + (i * 12 + 2) + " " + (41 - 38 * v).toFixed(1),
    )
    .join(" ");
  return `<svg viewBox="0 0 148 44" class="mini" role="img" aria-label="${esc(t.name)} readership in the 12 months from peak"><path d="M2 41 H146" stroke="var(--line)"/><path d="${d}" stroke="currentColor" stroke-width="2.1" fill="none"/><circle cx="2" cy="3" r="2" fill="currentColor"/></svg>`;
}
function home() {
  const cases = ["bubble", "airfryer", "switch"]
    .map((id) => {
      const t = topic(id),
        m = metrics[id]["2016"];
      return `<a href="#archive/${id}" class="case ${id}"><strong>${t.name}</strong>${miniCurve(id)}<span>${pct(m.ret)}</span></a>`;
    })
    .join("");
  return `<section class="opening">
    <div class="story"><span class="k">Consumer economics &nbsp; / &nbsp; Inventory risk</span>
    <h1>The price of a<br><em>late delivery.</em></h1>
    <p class="lead">A shop orders 100 toys. Delivered today, they earn <b class="positive">$390</b>. Three months late, the same order loses <b class="negative">$41.50</b>.</p>
    <p class="sub">A hypothetical launch with an $8 selling price, a $3 unit cost and demand falling 25% each month.</p>
    <div class="actions"><a href="#lab/100/3" class="btn">Trace the loss</a><a href="docs/finance.html">Check the maths</a></div></div>
    ${orderGrid()}</section>
    <a class="switch-link" href="#case"><span class="k">Nintendo Switch &nbsp; / &nbsp; FY2018–20</span><strong>Pageviews fell 25.9%. Hardware sell-in rose 39.7%.</strong><span>Read the case ↗</span></a>
    <section class="below"><div class="replay-ad"><div><span class="k">Historical replay &nbsp; / &nbsp; June 2017</span><h2>Would you have bought the spinners?</h2>
    <p>One wholesaler was waiting on 10,000 units. A Michigan toy shop kept selling out. You have $600 and a supplier on the phone.</p><a class="inline" href="#replay">Make the buying decision</a></div>
    <img src="media/spinner-cutout.webp" alt="Red fidget spinner"></div>
    <div class="casebook"><span class="k">The archive &nbsp; / &nbsp; 2016–2025</span><h2>What held people’s attention?</h2><p class="sub">Average readership four to six months after each peak, as a share of that peak. Lines show the first year.</p>${cases}<a class="inline" href="#archive">Explore all 24 histories</a></div></section>
    <section class="verdict"><span class="k">Forecast evaluation &nbsp; / &nbsp; 278 observations per test</span><h2>When does a historical comparison help?</h2><p>With six months of history, carrying the last reading forward slightly beat a forecast based on three similar articles. With a year of history, the order reversed.</p>
    <div class="actions"><a href="#twins">Inspect the matches</a><a href="data/backtest-6.csv" download>Six-month test CSV</a><a href="data/backtest-12.csv" download>Twelve-month test CSV</a></div></section>`;
}
