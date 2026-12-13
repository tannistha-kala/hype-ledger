"""Four-month, integer-cent product-launch ledger. All demand is hypothetical."""
from dataclasses import asdict, dataclass

MONTHS = 4


@dataclass(frozen=True)
class Terms:
    capital: int = 60000
    order: int = 100
    delay: int = 0
    lead: int = 0
    reorder: int = 0
    reorder_month: int = 3
    cost: int = 300
    price: int = 800
    fee: int = 50
    marketing: int = 6000
    demand: int = 55
    decay: int = 25
    clearance: int = 30
    markdown: int = 450
    salvage: int = 100


BOUNDS = {
    'capital': 100000000, 'order': 10000, 'delay': 3, 'lead': 4,
    'reorder': 10000, 'reorder_month': 4, 'cost': 1000000, 'price': 1000000,
    'fee': 1000000, 'marketing': 100000000, 'demand': 10000, 'decay': 100,
    'clearance': 100, 'markdown': 1000000, 'salvage': 1000000,
}


def simulate(terms=Terms()):
    """Return operating results and month-end cash in cents, plus unit balances."""
    for name, value in asdict(terms).items():
        minimum = 1 if name == 'reorder_month' else 0
        if type(value) is not int or not minimum <= value <= BOUNDS[name]:
            raise ValueError(f'{name} must be an integer from {minimum} to {BOUNDS[name]}')
    if terms.reorder and terms.reorder_month < terms.delay + 1:
        raise ValueError('Schedule the second order on or after the first order month.')
    if not terms.salvage <= terms.markdown <= terms.price:
        raise ValueError('Clearance price must lie between bulk recovery and full price.')

    orders = [0] * MONTHS
    orders[terms.delay] = terms.order
    orders[terms.reorder_month - 1] += terms.reorder
    cash = minimum_cash = terms.capital
    on_hand = in_transit = 0
    revenue = fees = cost_of_sales = ad_spend = peak_stock = 0
    full = marked = bulk = 0
    rows = []
    for index, ordered in enumerate(orders):
        starting_cash = cash
        cash -= ordered * terms.cost
        if ordered and not any(orders[:index]):
            ad_spend = terms.marketing
            cash -= ad_spend
        minimum_cash = min(minimum_cash, cash)
        in_transit += ordered
        arrived = orders[index - terms.lead] if index >= terms.lead else 0
        in_transit -= arrived
        on_hand += arrived
        peak_stock = max(peak_stock, (on_hand + in_transit) * terms.cost)
        demand = terms.demand * (100 - terms.decay)**index // 100**index
        regular = min(on_hand, demand)
        on_hand -= regular
        clearance = liquidation = 0
        if index == MONTHS - 1:
            clearance = on_hand * terms.clearance // 100
            liquidation = on_hand - clearance
            on_hand = 0
        receipts = regular * terms.price + clearance * terms.markdown + liquidation * terms.salvage
        selling_fees = (regular + clearance) * terms.fee
        cash += receipts - selling_fees
        minimum_cash = min(minimum_cash, cash)
        revenue += receipts
        fees += selling_fees
        cost_of_sales += (regular + clearance + liquidation) * terms.cost
        full += regular
        marked += clearance
        bulk += liquidation
        rows.append(dict(month=index+1, ordered=ordered, arrived=arrived, demand=demand,
                         full=regular, marked=clearance, bulk=liquidation, stock=on_hand,
                         transit=in_transit, cash=cash, flow=cash-starting_cash))

    gross = revenue - cost_of_sales
    contribution = gross - fees
    profit = contribution - ad_spend
    # Holding quantities fixed, each extra cent of retail price changes profit by 'full' cents.
    breakeven_price = max(0, terms.price - profit // full) if full else None
    return dict(rows=rows, ordered=sum(orders), full=full, marked=marked, bulk=bulk,
                transit=in_transit, ending_inventory=in_transit*terms.cost, revenue=revenue,
                cogs=cost_of_sales, gross=gross, fees=fees, contribution=contribution,
                marketing=ad_spend, profit=profit, cash=cash, cash_flow=cash-terms.capital,
                funding=terms.capital-minimum_cash, shortfall=max(0, -minimum_cash),
                peak_stock=peak_stock, breakeven_price=breakeven_price)


def break_even_units(terms, result=None):
    """Smallest full-price quantity covering costs at the same order and exit terms.

    This asks how many arrived units must sell at full price. Demand and timing
    could prevent that volume. Enumerating integers also handles a selling fee
    so high that a regular sale earns less than a bulk sale.
    """
    result = simulate(terms) if result is None else result
    available = result['ordered'] - result['transit']
    for full in range(available + 1):
        remaining = available - full
        marked = remaining * terms.clearance // 100
        proceeds = (full * (terms.price - terms.fee)
                    + marked * (terms.markdown - terms.fee)
                    + (remaining - marked) * terms.salvage)
        if proceeds >= available * terms.cost + result['marketing']:
            return full
    return None
