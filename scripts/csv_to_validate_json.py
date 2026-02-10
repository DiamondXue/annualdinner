import csv
import json
from pathlib import Path

IN = Path("material/NameList.csv")
OUT = Path("cloudfunctions/validateStaffId/validateStaffId.json")

rows = []
with IN.open("r", encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f)
    for r in reader:
        emp_id = (r.get("Employee ID") or "").strip()
        if not emp_id:
            continue
        participate = (r.get("是否参与活动(Yes or No)") or r.get("是否参与活动") or "").strip().lower()
        if not participate or not participate.startswith("y"):
            continue
        dept = (r.get("BF Level 5") or r.get("BF Level 4") or "").strip()
        name = (r.get("Short Name") or r.get("Short Name ") or "").strip()
        table = (r.get("tableNum") or r.get("tableNum ") or "").strip()
        rows.append({
            "_id": emp_id,
            "department": dept,
            "name": name,
            "staffId": emp_id,
            "tableNumber": table
        })

OUT.parent.mkdir(parents=True, exist_ok=True)
with OUT.open("w", encoding="utf-8") as f:
    for obj in rows:
        json.dump(obj, f, ensure_ascii=False)
        f.write("\n")

print(f"Wrote {len(rows)} records to {OUT}")
