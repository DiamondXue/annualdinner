#!/usr/bin/env python3
import csv
import json
from pathlib import Path

BASE = Path(__file__).parent
CSV_PATH = BASE / 'NameList - 0225.csv'
OUT_PATH = BASE / 'validateStaffId_0225.json'

def clean(s):
    if s is None:
        return ''
    return s.strip().strip('"')

def is_yes(s):
    return (s or '').strip().lower() == 'yes'

def main():
    if not CSV_PATH.exists():
        print('CSV not found:', CSV_PATH)
        return

    count = 0
    with CSV_PATH.open('r', encoding='utf-8-sig', newline='') as fh, OUT_PATH.open('w', encoding='utf-8') as out:
        reader = csv.DictReader(fh)
        for row in reader:
            participate = row.get('是否参与活动(Yes or No)') or row.get('是否参与活动(Yes or No)')
            if not is_yes(participate):
                continue

            staff_id = clean(row.get('Employee ID'))
            name = clean(row.get('Full Name'))
            bf5 = clean(row.get('BF Level 5'))
            bf4 = clean(row.get('BF Level 4'))
            table = clean(row.get('Table Number'))

            dept = bf5 or bf4

            obj = {
                '_id': staff_id,
                'department': dept,
                'name': name,
                'staffId': staff_id,
                'tableNumber': table,
            }

            out.write(json.dumps(obj, ensure_ascii=False) + '\n')
            count += 1

    print(f'Wrote {count} records to', OUT_PATH)

if __name__ == '__main__':
    main()
