from dataclasses import asdict
import json
import subprocess
import unittest
from ledger.finance import Terms, simulate, break_even_units

class FinanceTests(unittest.TestCase):
    def test_hand_calculation(self):
        self.assertEqual(simulate()['profit'], 39000)
        self.assertEqual(simulate(Terms(lead=2))['profit'],12650)
        self.assertEqual(simulate(Terms(order=0))['profit'],0)
        self.assertIsNone(break_even_units(Terms(lead=4)))

    def test_browser_python_agree(self):
        scenarios=[Terms(order=n,lead=l,delay=d,reorder=r,reorder_month=4,demand=u)
                   for n in (0,40,100,250) for l in range(5) for d in (0,1)
                   for r in (0,50) for u in (0,55,200)]
        code="""const {simulate}=require('./dist/shop.js');
        const terms=JSON.parse(require('fs').readFileSync(0,'utf8'));
        process.stdout.write(JSON.stringify(terms.map(t=>simulate(t))));"""
        rows=json.loads(subprocess.check_output(['node','-e',code],text=True,input=json.dumps([asdict(t) for t in scenarios])))
        for t,r in zip(scenarios,rows,strict=True):
            self.assertEqual(simulate(t),r)
            self.assertEqual(r['cash_flow']+r['ending_inventory'],r['profit'])
            self.assertEqual(r['ordered'],r['full']+r['marked']+r['bulk']+r['transit'])
