"""Casos donde unir puntos o interpretar mal los datos produciría métricas engañosas."""

import unittest

from gpx import analyze, InvalidGPX


class RouteAnalysis(unittest.TestCase):
    def test_separate_segments(self):
        raw = b"""<gpx><trk><trkseg>
        <trkpt lat="0" lon="0"><ele>10</ele><time>2026-01-01T09:00:00Z</time></trkpt>
        <trkpt lat="0" lon="1"><ele>30</ele><time>2026-01-01T09:10:00Z</time></trkpt>
        </trkseg><trkseg>
        <trkpt lat="45" lon="50"><ele>500</ele><time>2026-01-01T16:00:00Z</time></trkpt>
        <trkpt lat="45" lon="50"><ele>400</ele><time>2026-01-01T16:02:00Z</time></trkpt>
        </trkseg></trk></gpx>"""
        route = analyze(raw)
        self.assertAlmostEqual(route["distance_m"], 111195, delta=1)
        self.assertEqual((route["segments"], route["ascent_m"], route["duration_s"]), (2, 20, 720))

    def test_rte_and_missing_measurements(self):
        route = analyze(b'<gpx xmlns="urn:gpx"><rte><rtept lat="0" lon="179.99"/>'
                        b'<rtept lat="0" lon="-179.99"/></rte></gpx>')
        self.assertAlmostEqual(route["distance_m"], 2224, delta=1)
        self.assertIsNone(route["duration_s"])
        self.assertIsNone(route["ascent_m"])

    def test_reverse_timestamps(self):
        route = analyze(b'<gpx><rte><rtept lat="0" lon="0"><time>2026-01-02T00:00:00Z</time>'
                        b'</rtept><rtept lat="0" lon="1"><time>2026-01-01T00:00:00Z</time>'
                        b'</rtept></rte></gpx>')
        self.assertIsNone(route["duration_s"])

    def test_invalid_files(self):
        for raw in [b"broken", b"<gpx/>", b"<gpx><wpt lat='0' lon='0'/></gpx>",
                    b"<gpx><rte><rtept lat='91' lon='0'/><rtept lat='2' lon='3'/></rte></gpx>"]:
            with self.subTest(raw=raw), self.assertRaises(InvalidGPX):
                analyze(raw)


if __name__ == "__main__":
    unittest.main()
