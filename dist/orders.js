"use strict";
function orderView() {
  return `<section class="intro"><div class="k">Order strategy</div><h1>How much stock can you risk?</h1>
<p class="lead">A shop has $600 and one chance to order. Sales could start strong or stall, and the shipment might take three months. How many units would you order if you could afford to lose $100? Move the slider to change that limit.</p></section>
<section class="split policy">
<div><h2>Choose a loss limit</h2>
<div class="riskctrl"><label for="risk">Maximum four-month loss</label><output id="dollars" for="risk"></output><input id="risk" type="range" min="0" max="200" step="1" value="100"><div><span>$0</span><span>$200</span></div></div>
<div id="answer" aria-live="polite"></div>
<p>Each unit costs $3 and sells for $8. Marketing costs $60 if you order. This leaves enough cash for at most 180 units. Demand falls 25% a month, starting in month one even if stock arrives later.</p>
</div>
<div><h2>Profit by arrival date</h2>
<p class="sub">Rows show first-month demand in units. Select any result to open the full cash ledger for that scenario.</p>
<div id="matrix"></div><p id="explanation"></p></div>
</section>
<section class="bench"><h2>How the alternatives compare</h2>
<div id="alternatives"></div>
<p class="sub">The largest missed profit is the biggest gap between your result and what you could have earned with perfect foresight in any one scenario. Both orders face the same $600 cash limit.</p></section>
<section class="split editorial"><div><h2>Why this order?</h2><p>First, discard orders that breach the loss limit in any of the 12 scenarios. For each remaining order, find the largest missed profit. Choose the order where that gap is smallest. A tie goes to the smaller order.</p>
<p>This rule is called minimax regret. It works without assigning odds to delivery times or treating pageviews as orders.</p></div>
<div><h2>What could change the answer?</h2><p>These are hypothetical cases. Slower delivery, lower resale prices or a sharper drop in demand could lead to a larger loss. Check a supplier’s track record and local sales before committing cash.</p>
<div class="actions"><a href="docs/order-policy.html">Calculation notes</a><a download href="data/orders.csv">All 2,172 results (CSV)</a><a href="brief.pdf">Analyst brief</a></div></div></section>`;
}
function pick(rows, limit) {
  return rows
    .filter((r) => r.low >= -limit)
    .reduce((a, b) => (b.regret < a.regret ? b : a));
}
function initOrders({ rows, cases }) {
  const el = (id) => document.getElementById(id),
    slider = el("risk");
  const initial = location.hash.split("/")[1];
  if (initial !== undefined && /^\d{1,3}$/.test(initial))
    slider.value = initial;
  const free = pick(rows, Infinity),
    fund = (q) => (q ? 6000 + 300 * q : 0);
  function update() {
    const limit = Number(slider.value) * 100;
    const r = pick(rows, limit),
      q = r.order;
    const hardest = cases.find((c) => c.best - c.profits[q] === r.regret);
    el("dollars").textContent = priceLabel(limit);
    slider.setAttribute("aria-valuetext", priceLabel(limit));
    el("answer").innerHTML =
      `<h3>${q ? "Order " + q + " units" : "Pass on the order"}</h3>
  <p>${q ? "You spend " + priceLabel(fund(q)) + " up front and have " + priceLabel(60000 - fund(q)) + " left before your first sale." : "Every positive order breaks this limit in at least one case."} ${q ? "After four months, outcomes range from a <strong>" + profitDescription(r.low) + "</strong> to a <strong>" + profitDescription(r.high) + "</strong>." : "The shop keeps its $600."}</p>`;
    const cells = [30, 55, 80]
      .map(
        (d) =>
          `<tr><th scope="row">${d}</th>${cases
            .filter((c) => c.demand === d)
            .map((c) => {
              const p = c.profits[q],
                shade =
                  p < 0
                    ? "loss"
                    : p === 0
                      ? "zero"
                      : p < 10000
                        ? "low"
                        : p < 30000
                          ? "mid"
                          : "high";
              return `<td><a class="cell ${shade}" href="#lab/${q}/${c.lead}/0/${d}" aria-label="Initial demand of ${d} units, ${c.lead ? "delivery in " + c.lead + (c.lead === 1 ? " month" : " months") : "immediate delivery"}, ${profitDescription(p)}">${priceLabel(p)}</a></td>`;
            })
            .join("")}</tr>`,
      )
      .join("");
    el("matrix").innerHTML =
      `<table class="matrix"><caption>Operating profit for ${q} units, USD</caption><thead><tr><th>Units</th><th>Now</th><th>+1 mo</th><th>+2 mo</th><th>+3 mo</th></tr></thead><tbody>${cells}</tbody></table>`;
    el("explanation").innerHTML =
      `The largest gap is <b>${priceLabel(r.regret)}</b>. With initial demand of ${hardest.demand} units and ${hardest.lead ? "a " + hardest.lead + "-month wait" : "immediate delivery"}, the best order in hindsight is ${hardest.units} units. It earns ${priceLabel(hardest.best)}. Your plan ${hardest.profits[q] === 0 ? "breaks even" : "gives you a " + profitDescription(hardest.profits[q])}.`;
    el("alternatives").innerHTML = table(
      [
        "Order policy",
        "Units",
        "Cash used",
        "Lowest profit",
        "Highest profit",
        "Largest missed profit",
        "Within limit",
      ],
      [
        ["Selected limit", r],
        ["Fixed order", rows[100]],
        ["No loss cap", free],
        ["Do nothing", rows[0]],
      ].map(([name, a]) => [
        name,
        a.order,
        priceLabel(fund(a.order)),
        priceLabel(a.low),
        priceLabel(a.high),
        priceLabel(a.regret),
        a.low >= -limit ? "Yes" : '<span class="negative">No</span>',
      ]),
    );
  }
  slider.oninput = update;
  slider.onchange = () =>
    history.replaceState(null, "", "#orders/" + slider.value);
  update();
}
if (typeof module !== "undefined") module.exports = { pick };
