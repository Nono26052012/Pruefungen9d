# Wählt aus der freien Lichess-Aufgabensammlung (CC0, database.lichess.org) gut bewertete Aufgaben aus:
# je 50-Elo-Stufe von 300 bis 2800 bis zu 40 Stück. Ausgabe: taktik-aufgaben.json = [[id, fen, züge, rating], ...]
import sys, csv, json
per, lo, hi = 40, 300, 2850
buckets = {}
r = csv.reader(sys.stdin)
next(r, None)
for row in r:
    try:
        pid, fen, moves, rating, rd, pop, plays = row[0], row[1], row[2], int(row[3]), int(row[4]), int(row[5]), int(row[6])
    except Exception:
        continue
    if rating < lo or rating >= hi or rd > 90 or pop < 85 or plays < 300:
        continue
    b = rating // 50 * 50
    l = buckets.setdefault(b, [])
    if len(l) < per:
        l.append([pid, fen, moves, rating])
    if len(buckets) == (hi - lo) // 50 and all(len(v) >= per for v in buckets.values()):
        break
out = [p for b in sorted(buckets) for p in buckets[b]]
json.dump(out, open('taktik-aufgaben.json', 'w'), separators=(',', ':'))
print(len(out), 'Aufgaben in', len(buckets), 'Stufen')
