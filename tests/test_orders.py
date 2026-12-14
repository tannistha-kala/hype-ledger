import csv
import json
from pathlib import Path
import subprocess
import unittest

from ledger.orders import grid, evaluate, choose


class OrderPolicy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cases = grid()
        cls.rows = evaluate(cls.cases)

    def test_download_and_display(self):
        d = Path('dist/data')
        self.assertEqual(json.loads((d / 'orders.json').read_text()),
                         dict(cases=self.cases, rows=self.rows))
        with (d / 'orders.csv').open() as f:
            table = list(csv.DictReader(f))
        self.assertEqual(len(table), 2172)
        for i, row in enumerate(table):
            c = self.cases[i // 181]
            q = i % 181
            self.assertEqual(list(map(int, row.values())),
                             [q, c['demand'], c['lead'], c['profits'][q], c['units'],
                              c['best'], c['best'] - c['profits'][q]])

    def test_worked_example(self):
        self.assertEqual(choose(self.rows, 10000),
                         dict(order=96, low=-9900, high=37200, regret=37800))
        self.assertEqual(self.cases[3]['profits'][96], 9600 + 11250 + 5900 - 1850 - 34800)
        self.assertEqual(self.cases[3]['profits'][100], -10400)
        self.assertEqual(choose(self.rows, 0)['order'], 0)
        self.assertEqual(choose(self.rows, 15400)['order'], 146)

    def test_browser_matches_all_limits(self):
        js = """const {pick}=require('./dist/orders.js');
        const {rows}=require('./dist/data/orders.json');
        console.log(JSON.stringify(Array.from({length:201},(_,i)=>pick(rows,i*100))));"""
        data = json.loads(subprocess.check_output(['node', '-e', js]))
        for limit, result in enumerate(data):
            self.assertEqual(result, choose(self.rows, 100*limit))

    def test_all_scenario_ledgers(self):
        js = """const {simulate,defaultTerms}=require('./dist/shop.js');
        const {cases}=require('./dist/data/orders.json');
        console.log(JSON.stringify(cases.map(({demand,lead})=>Array.from({length:181},
        (_,order)=>simulate({...defaultTerms,order,demand,lead}).profit))));"""
        values = json.loads(subprocess.check_output(['node', '-e', js]))
        self.assertEqual(values, [c['profits'] for c in self.cases])
