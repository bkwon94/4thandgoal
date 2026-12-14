import json
import sys

data = json.load(open(sys.argv[1]))
print("season", data["season"], "through week", data["through"])
for row in sorted(data["managers"], key=lambda m: -m["points_for"]):
    print(row["points_for"], row["team"]["name"])
