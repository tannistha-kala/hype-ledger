import unittest
from ledger.twins import asof_matches, backtest, change, descriptive_matches, donor_library, nearest, rmse, scale, validate_panel


class TwinsTests(unittest.TestCase):
    def test_scale_distance_and_gaps(self):
        self.assertEqual(rmse(scale([10,20]),scale([50,100])),0)
        self.assertAlmostEqual(rmse(scale([10,20]),scale([20,20])),1/3)
        self.assertIsNone(scale([None,5]))
        self.assertIsNone(scale([0,0]))
        self.assertEqual(scale([0,2]),(0,2))
        self.assertIsNone(change([0,2]))

    def test_calendar_gap(self):
        with self.assertRaises(ValueError):
            validate_panel(["2022-12","2023-02"],[{"id":"a","daily":[1,2]}])

    def test_bad_series(self):
        for values in ([1],[1,float("inf")],[1,-1]):
            with self.assertRaises(ValueError):
                validate_panel(["2023-01","2023-02"],[{"id":"a","daily":values}])

    def test_descriptive_requires_complete_span(self):
        topics=[{"id":k,"daily":v} for k,v in [("a",[1,2]),("gap",[None,2]),("b",[2,4])]]
        matches=descriptive_matches(["2022-01","2022-02"],topics,0)
        self.assertEqual([(r["id"],r["distance"]) for r in matches["a"]],[("b",0)])
        self.assertEqual(matches["gap"],[])

    def test_prior_outcome_and_forecast_units(self):
        target={"id":"target","daily":[5,20,40,None]}
        peer={"id":"peer","daily":[10,20,30,1000]}
        pool=donor_library([target,peer],2,3)
        self.assertEqual(nearest(target,1,2,pool),[])
        self.assertEqual(nearest(target,2,2,pool),[(0.0,"peer",1,60.0)])

    def test_distinct_peers_and_earliest_tie(self):
        q={"id":"q","daily":[1]*9}
        p={"id":"p","daily":[2]*9}
        matches=nearest(q,8,2,donor_library([q,p],2,8))
        self.assertEqual([(r[1],r[2]) for r in matches],[("p",1)])

    def test_revising_future_does_not_change_asof_matches(self):
        months=[f"2017-{m:02d}" for m in range(1,13)]+[f"2018-{m:02d}" for m in range(1,7)]
        topics=[{"id":str(j),"daily":[i+j+1 for i in range(18)]} for j in range(4)]
        initial=asof_matches(months,topics)["2017-12"]
        altered=[{**t,"daily":t["daily"][:12]+[None,1e7,1,1,1,0]} for t in topics]
        self.assertTrue(initial["0"])
        self.assertEqual(initial,asof_matches(months,altered)["2017-12"])

    def test_frozen_library_and_baselines(self):
        months=[f"{y}-{m:02d}" for y in (2021,2022,2023) for m in range(1,13)]
        topics=[{"id":str(j),"daily":[(i+j+1)**2 for i in range(36)]} for j in range(4)]
        stats,rows=backtest(months,topics,6)
        self.assertEqual((stats["firstTarget"],stats["n"]),("2023-01",16))
        self.assertEqual(rows[0]["last"],topics[0]["daily"][23])
        self.assertEqual(rows[0]["seasonal"],topics[0]["daily"][12])
        changed=[{**t,"daily":t["daily"] if i==0 else t["daily"][:24]+[9999]*12}
                 for i,t in enumerate(topics)]
        _,after=backtest(months,changed,6)
        self.assertEqual([r for r in rows if r["id"]=="0"],[r for r in after if r["id"]=="0"])
