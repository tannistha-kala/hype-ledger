/* Browser implementation of ledger/finance.py. Core amounts are integer US cents. */
(() => {
  "use strict";
  const defaultTerms = {
    capital: 60000,
    order: 100,
    delay: 0,
    lead: 0,
    reorder: 0,
    reorder_month: 3,
    cost: 300,
    price: 800,
    fee: 50,
    marketing: 6000,
    demand: 55,
    decay: 25,
    clearance: 30,
    markdown: 450,
    salvage: 100,
  };
  const fields = [
    ["order", "Initial order (units)", 10000],
    ["demand", "First-month demand (units)", 10000],
    ["capital", "Starting cash ($)", 100000000, true],
    ["cost", "Unit purchase cost ($)", 1000000, true],
    ["price", "Full selling price ($)", 1000000, true],
    ["decay", "Monthly demand decline (%)", 100],
    ["delay", "Months before ordering", 3],
    ["lead", "Supplier lead (months)", 4],
    ["reorder", "Second order (units)", 10000],
    ["reorder_month", "Second order month (1 to 4)", 4],
    ["fee", "Selling fee per retail unit ($)", 1000000, true],
    ["marketing", "One-off marketing spend ($)", 100000000, true],
    ["clearance", "Leftover units sold at clearance (%)", 100],
    ["markdown", "Clearance price ($)", 1000000, true],
    ["salvage", "Bulk recovery per unit ($)", 1000000, true],
  ];
  function simulate(t) {
    for (const [key, label, limit] of fields) {
      const lower = key === "reorder_month" ? 1 : 0;
      if (!Number.isInteger(t[key]) || t[key] < lower || t[key] > limit) {
        throw new Error("Check the value for " + label + ".");
      }
    }
    if (t.reorder && t.reorder_month < t.delay + 1) {
      throw new Error(
        "Schedule the second order on or after the first order month.",
      );
    }
    if (t.markdown < t.salvage || t.markdown > t.price) {
      throw new Error(
        "Clearance price must lie between bulk recovery and full price.",
      );
    }
    const orders = [0, 0, 0, 0];
    orders[t.delay] = t.order;
    orders[t.reorder_month - 1] += t.reorder;
    let onHand = 0,
      transit = 0,
      cash = t.capital,
      minimumCash = cash,
      peakStock = 0;
    let spent = false,
      marketing = 0,
      revenue = 0,
      cogs = 0,
      fees = 0;
    let full = 0,
      marked = 0,
      bulk = 0;
    const rows = orders.map((ordered, i) => {
      const starting = cash;
      cash -= ordered * t.cost;
      if (ordered && !spent) {
        marketing = t.marketing;
        cash -= marketing;
        spent = true;
      }
      minimumCash = Math.min(minimumCash, cash);
      transit += ordered;
      const arrived = i >= t.lead ? orders[i - t.lead] : 0;
      transit -= arrived;
      onHand += arrived;
      peakStock = Math.max(peakStock, (onHand + transit) * t.cost);
      const demand = Math.floor((t.demand * (100 - t.decay) ** i) / 100 ** i);
      const regular = Math.min(onHand, demand);
      onHand -= regular;
      let clearance = 0,
        liquidation = 0;
      if (i === 3) {
        clearance = Math.floor((onHand * t.clearance) / 100);
        liquidation = onHand - clearance;
        onHand = 0;
      }
      const receipts =
        regular * t.price + clearance * t.markdown + liquidation * t.salvage;
      const sellingFees = (regular + clearance) * t.fee;
      cash += receipts - sellingFees;
      minimumCash = Math.min(minimumCash, cash);
      revenue += receipts;
      cogs += (regular + clearance + liquidation) * t.cost;
      fees += sellingFees;
      full += regular;
      marked += clearance;
      bulk += liquidation;
      return {
        month: i + 1,
        ordered,
        arrived,
        demand,
        full: regular,
        marked: clearance,
        bulk: liquidation,
        stock: onHand,
        transit,
        cash,
        flow: cash - starting,
      };
    });
    const gross = revenue - cogs;
    const contribution = gross - fees;
    const profit = contribution - marketing;
    return {
      rows,
      ordered: orders.reduce((a, b) => a + b, 0),
      full,
      marked,
      bulk,
      transit,
      ending_inventory: transit * t.cost,
      revenue,
      cogs,
      gross,
      fees,
      contribution,
      marketing,
      profit,
      cash,
      cash_flow: cash - t.capital,
      funding: t.capital - minimumCash,
      shortfall: Math.max(0, -minimumCash),
      peak_stock: peakStock,
      breakeven_price: full
        ? Math.max(0, t.price - Math.floor(profit / full))
        : null,
    };
  }
  function breakEvenUnits(t, r = simulate(t)) {
    const available = r.ordered - r.transit;
    for (let full = 0; full <= available; full++) {
      const remaining = available - full;
      const marked = Math.floor((remaining * t.clearance) / 100);
      const proceeds =
        full * (t.price - t.fee) +
        marked * (t.markdown - t.fee) +
        (remaining - marked) * t.salvage;
      if (proceeds >= available * t.cost + r.marketing) return full;
    }
    return null;
  }
  const money = (cents) =>
    (cents / 100).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
  const num = (n) => n.toLocaleString("en-US");
  function inputField([name, label, limit, dollars]) {
    const value = dollars
      ? (defaultTerms[name] / 100).toFixed(2)
      : defaultTerms[name];
    return (
      '<label class="field">' +
      label +
      '<input name="' +
      name +
      '" type="number" min="' +
      (name === "reorder_month" ? 1 : 0) +
      '" max="' +
      (dollars ? limit / 100 : limit) +
      '" step="' +
      (dollars ? "0.01" : "1") +
      '" value="' +
      value +
      '" required></label>'
    );
  }
  function shopView() {
    return `<section class="intro"><div class="k">The cash ledger</div>
      <h1>Inventory simulator</h1>
      <p class="lead">Change the order, delivery date or selling price to see how cash moves through the shop over four months.</p></section>
      <section class="split" aria-label="Launch simulator"><div>
      <h2>Your shop</h2><p>Enter a hypothetical order in US dollars. Demand is an independent estimate in units.</p>
      <form id="hl-shop-form"><div class="fields">${fields.slice(0, 6).map(inputField).join("")}</div>
      <details><summary>Timing, replenishment and clearance</summary><div class="fields">${fields.slice(6).map(inputField).join("")}</div></details>
      <div class="actions"><button type="button" id="hl-shop-reset">Restore starting terms</button></div></form></div>
      <div><h2>Four months later</h2><p id="hl-shop-status" role="status" class="sub"></p><div id="hl-shop-accounts"></div></div></section>
      <div id="hl-shop-detail"></div>`;
  }
  function table(caption, headers, body) {
    return (
      '<div class="scroll" tabindex="0" aria-label="' +
      caption +
      '"><table><caption style="text-align:left;font-weight:600;margin:.5rem 0">' +
      caption +
      "</caption><thead><tr>" +
      headers.map((h) => '<th scope="col">' + h + "</th>").join("") +
      "</tr></thead><tbody>" +
      body
        .map(
          (row) =>
            "<tr>" +
            row
              .map((cell, i) =>
                i === 0
                  ? '<th scope="row">' + cell + "</th>"
                  : "<td>" + cell + "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>"
    );
  }
  function accounts(r, t) {
    const stat = (value, label) =>
      "<div><strong>" + value + "</strong><small>" + label + "</small></div>";
    const margin = r.revenue
      ? ((100 * r.contribution) / r.revenue).toFixed(1) + "%"
      : "No sales";
    return (
      '<div class="stats">' +
      stat(money(r.profit), "Operating profit") +
      stat(money(r.cash), "Ending cash") +
      "</div>" +
      table(
        "Income statement",
        ["Item", "Amount"],
        [
          ["Sales and bulk recovery", money(r.revenue)],
          ["Cost of units sold", money(r.cogs)],
          ["Gross profit", money(r.gross)],
          ["Selling fees", money(r.fees)],
          ["Contribution after fees", money(r.contribution)],
          ["Contribution margin", margin],
          ["Marketing", money(r.marketing)],
          ["Operating profit", money(r.profit)],
        ],
      ) +
      '<p class="note">This shop needs <b style="display:inline">' +
      money(r.funding) +
      "</b> at the tightest point before receipts arrive. " +
      (r.shortfall
        ? "It would need an extra " +
          money(r.shortfall) +
          " above the opening cash to carry out these orders. Financing charges are excluded."
        : "The opening cash covers the plan.") +
      "</p>"
    );
  }
  function detail(r, t) {
    const units = breakEvenUnits(t, r);
    const scenarios = [
      ["Avoid the launch", { order: 0, reorder: 0, delay: 0 }],
      ["Pilot · 25 now", { order: 25, reorder: 0, delay: 0 }],
      ["Large order · 150 now", { order: 150, reorder: 0, delay: 0 }],
      ["Wait two months · 100", { order: 100, reorder: 0, delay: 2 }],
    ];
    const comparison = scenarios.map(([name, override]) => {
      const s = simulate({ ...t, ...override });
      return [
        name,
        num(s.full),
        money(s.profit),
        money(s.funding),
        money(s.shortfall),
      ];
    });
    const stress = [50, 75, 100, 125, 150].map((pct) => {
      const demand = Math.min(10000, Math.floor((t.demand * pct) / 100));
      const s = simulate({ ...t, demand });
      return [
        pct + "% · " + num(demand) + " units",
        num(s.full),
        num(s.marked + s.bulk),
        money(s.profit),
        money(s.cash),
      ];
    });
    return (
      "<section><h2>Follow the cash</h2><p>Pay for stock when you order. Demand starts in the first calendar month, even if your supplier has yet to deliver. At the end, a share of the leftover units sells at clearance. A bulk buyer takes the rest for the recovery price.</p>" +
      table(
        "Monthly unit and cash ledger",
        [
          "Month",
          "Ordered",
          "Arrived",
          "Demand",
          "Full price",
          "Clearance",
          "Bulk",
          "On hand",
          "In transit",
          "Cash flow",
          "End cash",
        ],
        r.rows.map((m) => [
          m.month,
          m.ordered,
          m.arrived,
          m.demand,
          m.full,
          m.marked,
          m.bulk,
          m.stock,
          m.transit,
          money(m.flow),
          money(m.cash),
        ]),
      ) +
      '<p class="note">Peak cash tied in stock and goods on the way is ' +
      money(r.peak_stock) +
      ". At month four, " +
      num(r.marked + r.bulk) +
      " units enter clearance or bulk recovery and " +
      num(r.transit) +
      " paid units are still in transit. Ending stock at cost is " +
      money(r.ending_inventory) +
      ".</p>" +
      '<p class="note">Profit as a share of peak cash required: ' +
      (r.funding
        ? ((100 * r.profit) / r.funding).toFixed(1) +
          "%. This is a four-month, pre-tax cash-on-cash measure."
        : "undefined because the plan requires no external cash.") +
      "</p>" +
      '<p class="sub">Cash check: ' +
      money(r.cash_flow) +
      " change in cash + " +
      money(r.ending_inventory) +
      " ending stock = " +
      money(r.profit) +
      " operating profit. The model omits tax, debt, rent, returns and owner pay.</p></section>" +
      "<section><h2>Where does it break?</h2><p>" +
      (r.breakeven_price === null
        ? "No units sell at full price, so changing that price cannot move this result."
        : "With the same quantities sold at each price, the lowest full price that covers all modelled costs is <strong>" +
          money(r.breakeven_price) +
          "</strong>.") +
      " With this sales mix, " +
      (r.contribution < 0
        ? "the shop loses money even with zero marketing spend."
        : "the most it can spend on marketing and still break even is <strong>" +
          money(r.contribution) +
          "</strong>.") +
      "</p>" +
      ('<p class="note">' +
        (units === null
          ? "No mix of full-price sales and the specified clearance terms breaks even on the units that arrive."
          : "At the same order size and exit terms, the smallest full-price volume that covers costs is <strong>" +
            num(units) +
            " units</strong>. Each remaining delivered unit goes through the clearance and bulk split.") +
        "</p>") +
      table(
        "Change only first-month demand",
        [
          "Demand assumption",
          "Full-price units",
          "Units at exit",
          "Profit",
          "End cash",
        ],
        stress,
      ) +
      '<p class="sub">These five cases have no assigned probabilities. Prices and purchasing decisions are held fixed. Unit counts round down.</p></section>' +
      "<section><h2>What if you ordered differently?</h2><p>These alternatives use your current demand, supplier lead, costs and selling prices. Each makes at most one purchase.</p>" +
      table(
        "Alternative commitments",
        [
          "Decision",
          "Full-price units",
          "Profit",
          "Cash needed",
          "Funding gap",
        ],
        comparison,
      ) +
      "</section>"
    );
  }
  function initShop(params = []) {
    const form = document.getElementById("hl-shop-form");
    if (!form) return;
    const status = document.getElementById("hl-shop-status"),
      totals = document.getElementById("hl-shop-accounts"),
      more = document.getElementById("hl-shop-detail");
    function render() {
      try {
        const t = {};
        for (const [name, label, , dollars] of fields) {
          const input = form.elements.namedItem(name);
          if (!input.validity.valid)
            throw new Error("Check " + label + " to update the results.");
          t[name] = dollars
            ? Math.round(input.valueAsNumber * 100)
            : input.valueAsNumber;
        }
        const r = simulate(t);
        totals.innerHTML = accounts(r, t);
        more.innerHTML = detail(r, t);
        status.textContent =
          num(r.full) +
          " of " +
          num(r.ordered) +
          " units sell at full price under these assumptions.";
      } catch (e) {
        status.textContent = e.message;
        totals.replaceChildren();
        more.replaceChildren();
      }
    }
    const [order, lead, delay = 0, demand] = params.map(Number);
    if (
      Number.isInteger(order) &&
      order >= 0 &&
      order <= 10000 &&
      Number.isInteger(lead) &&
      lead >= 0 &&
      lead <= 4 &&
      Number.isInteger(delay) &&
      delay >= 0 &&
      delay <= 3
    ) {
      if (Number.isInteger(demand) && demand >= 0 && demand <= 10000)
        form.elements.namedItem("demand").value = demand;
      form.elements.namedItem("order").value = order;
      form.elements.namedItem("lead").value = lead;
      form.elements.namedItem("delay").value = delay;
      form.querySelector("details").open = Boolean(lead || delay);
    }
    form.oninput = render;
    form.onsubmit = (event) => event.preventDefault();
    document.getElementById("hl-shop-reset").onclick = () => {
      form.reset();
      render();
    };
    render();
  }
  function shopOutcome(order, delay = 0) {
    const r = simulate({ ...defaultTerms, order, delay });
    const item = (label, value) =>
      `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return `<div class="statement">
      <div class="statementHead">Hype Ledger</div>
      <p>Simulated result · Four months</p>
      <dl>
        ${item("Units ordered", num(order))}
        ${item("Sold at full price", num(r.full))}
        ${item("Clearance", num(r.marked))}
        ${item("Bulk sale", num(r.bulk))}
      </dl>
      <dl>
        ${item("Total revenue", money(r.revenue))}
        ${item("Inventory cost", money(-r.cogs))}
        ${item("Selling fees", money(-r.fees))}
        ${item("Marketing", money(-r.marketing))}
      </dl>
      <dl class="bottomline">
        ${item("Operating profit", '<b class="' + (r.profit < 0 ? "negative" : "positive") + '">' + money(r.profit) + "</b>")}
        ${item("Closing cash", money(r.cash))}
      </dl>
      ${r.shortfall ? `<p class="negative">This order needs ${money(r.shortfall)} beyond the opening budget.</p>` : ""}
    </div>
    <details><summary>Shop assumptions</summary><p class="sub">Opening cash is $600. Each unit costs $3 and sells for $8 with a $0.50 fee per retail sale. Marketing costs $60 on the first purchase. Demand starts at 55 units and falls by 25% per month. At exit, 30% of leftovers sell for $4.50 and the rest recover $1 each. Delivery is immediate. These cash flows are hypothetical.</p></details>`;
  }
  Object.assign(globalThis, {
    shopView,
    initShop,
    shopOutcome,
    launchCase: (order, lead, delay = 0) =>
      simulate({ ...defaultTerms, order, lead, delay }),
  });
  if (typeof module !== "undefined" && module.exports)
    module.exports = {
      simulate,
      breakEvenUnits,
      defaultTerms,
      shopOutcome,
      shopView,
    };
})();
