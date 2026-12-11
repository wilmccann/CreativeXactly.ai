"""Rebuild base44/shared/sleepReference.ts from "Sleep tech conditions.xlsx".

Usage: python3 -I scripts/build_reference.py "../Sleep tech conditions.xlsx"
Standard library only. Re-run whenever the spreadsheet changes.
"""
import json, os, re, sys, zipfile
import xml.etree.ElementTree as ET

N = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'

# How each "Conditions & Treatments" row is regulated. Keyed by the exact
# treatment name so a renamed or new row fails loudly instead of being guessed.
KINDS = {
    'PAP therapy (CPAP / APAP / BiPAP)': ('device', 'PAP therapy (CPAP / APAP / BiPAP)'),
    'Custom oral appliance (mandibular advancement)': ('device', 'Custom oral appliance for OSA'),
    'OTC anti-snoring mouthpiece / tongue-retaining device': ('device', 'OTC anti-snoring mouthpiece'),
    'Nasal EPAP valve': ('device', 'Nasal EPAP valve'),
    'Hypoglossal nerve stimulation (implant)': ('device', 'Hypoglossal nerve stimulation'),
    'Phrenic nerve stimulation (implant)': ('device', 'Phrenic nerve stimulation'),
    'Daytime tongue neuromuscular stimulation': ('device', 'Daytime tongue neuromuscular stimulation'),
    'Anti-snore pillows, wedges, positional wearables': ('wellness', 'Cervical pillow for mild sleep apnea'),
    'Home sleep apnea test (HSAT)': ('device', 'Home sleep apnea test (HSAT)'),
    'Smartwatch sleep-apnea notification': ('device', 'Smartwatch sleep-apnea notification'),
    'Prescription digital CBT-I': ('device', 'Prescription digital CBT-I'),
    'Sleep, meditation and coaching apps': ('wellness', 'Wellness sleep / meditation apps'),
    'Cranial electrotherapy stimulation (CES)': ('device', 'Cranial electrotherapy stimulation (CES)'),
    'Forehead cooling': ('device', 'Forehead cooling'),
    'Consumer neurostimulation and neurofeedback headbands': ('wellness', 'Consumer neurostimulation / neurofeedback headbands'),
    'Temperature-regulating beds, pads and covers': ('wellness', 'Temperature-regulating beds and pads'),
    'Sound machines and sleep earbuds': ('wellness', 'Sound machines and sleep earbuds'),
    'Sleep-tracking wearables and rings': ('wellness', 'Sleep-tracking wearables and rings'),
    'Bright-light therapy (boxes, glasses)': ('wellness', 'Bright-light therapy'),
    'Tonic motor activation (TOMAC)': ('device', 'Tonic motor activation for RLS'),
    'Night guards / occlusal splints': ('device', 'Night guards for bruxism'),
    'Smartwatch vibrotactile digital therapy': ('device', 'Nightmare digital therapy'),
    'Rx medications (oxybates, wake-promoting agents)': ('rx_drug', 'Rx sleep drugs (insomnia, narcolepsy)'),
    'Rx hypnotics, incl. orexin receptor antagonists': ('rx_drug', 'Rx sleep drugs (insomnia, narcolepsy)'),
    'Detection and risk screening': ('unauthorized', "RBD / Parkinson's-risk detection from sleep"),
    'Melatonin, magnesium, botanical blends': ('supplement', 'Sleep supplements (melatonin etc.)'),
}
# The FDA row describes a cleared pillow; most advertised pillows are not
# cleared, so that scope only applies once an FDA number is given.
NEEDS_CLEARANCE = {'Anti-snore pillows, wedges, positional wearables': 'Comfort or positioning only, unless the product has its own FDA clearance'}


def load(path):
    z = zipfile.ZipFile(path)
    strings = [''.join(t.text or '' for t in si.iter(N + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    out = {}
    for s in ET.fromstring(z.read('xl/workbook.xml')).iter(N + 'sheet'):
        target = rels[s.get(R)].lstrip('/')
        target = target if target.startswith('xl/') else 'xl/' + target
        rows = []
        for row in ET.fromstring(z.read(target)).iter(N + 'row'):
            cells = {}
            for c in row.iter(N + 'c'):
                v, inline = c.find(N + 'v'), c.find(N + 'is')
                text = ''.join(t.text or '' for t in inline.iter(N + 't')) if inline is not None else (v.text if v is not None else '')
                if c.get('t') == 's' and text:
                    text = strings[int(text)]
                cells[re.sub(r'\d', '', c.get('r'))] = (text or '').strip()
            rows.append(cells)
        header = rows[0]
        out[s.get('name')] = [{header[k]: r.get(k, '') for k in header} for r in rows[1:] if any(r.values())]
    return out


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def blank(s):
    return '' if s == '—' else s


book = load(sys.argv[1])
fda = {r['Treatment / product type']: r for r in book['2 FDA Regulation']}
products, used = [], set()
for r in book['1 Conditions & Treatments']:
    name = r['Treatment / product type']
    if name not in KINDS:
        sys.exit(f'Unmapped treatment in spreadsheet: {name!r}. Add it to KINDS.')
    kind, fda_name = KINDS[name]
    f = fda[fda_name]
    used.add(fda_name)
    products.append({
        'id': slug(name), 'domain': r['Domain'], 'condition': r['Condition'], 'treatment': name,
        'howItWorks': r['How it works'], 'examples': blank(r['Example US products']), 'kind': kind,
        'regulatoryBucket': r['Regulatory bucket'], 'baselineRisk': r['Baseline ad risk'],
        'reviewNotes': r['Notes for compliance review'], 'fdaPathway': f['FDA pathway'],
        'deviceClass': blank(f['Device class']), 'regulation': blank(f['Regulation']),
        'productCode': blank(f['Product code']), 'rxOtc': blank(f['Rx / OTC']),
        'exampleAuthorization': blank(f['Example authorization']),
        'authorizedScope': NEEDS_CLEARANCE.get(name, blank(f['Authorized claim scope (what an ad can say)'])),
        'clearedScope': blank(f['Authorized claim scope (what an ad can say)']) if name in NEEDS_CLEARANCE else '',
        'exceedingClaims': blank(f['Claims that exceed it']), 'policedBy': f['Who polices the ad'],
    })
missing = set(fda) - used
if missing:
    sys.exit(f'FDA rows not linked to a treatment: {missing}')

flags = [{
    'id': r['ID'], 'title': r['Red flag'], 'detect': r['What to detect in the video'],
    'example': blank(r['Example phrasing']), 'appliesTo': r['Applies to'], 'risk': r['Risk'],
    'legalBasis': r['Legal basis'], 'precedent': blank(r['Precedent']), 'saferAlternative': r['Safer alternative'],
} for r in book['3 Ad Red Flags']]

ids = [p['id'] for p in products]
assert len(ids) == len(set(ids)), 'duplicate product ids'
here = os.path.dirname(os.path.abspath(__file__))
dest = os.path.join(here, '..', 'base44', 'shared', 'sleepReference.ts')
with open(dest, 'w') as fh:
    fh.write('// GENERATED by scripts/build_reference.py from "Sleep tech conditions.xlsx". Do not edit.\n')
    fh.write('import type { SleepProduct, RedFlag } from "./types.ts";\n\n')
    fh.write('export const SLEEP_PRODUCTS: SleepProduct[] = ' + json.dumps(products, indent=2, ensure_ascii=False) + ';\n\n')
    fh.write('export const RED_FLAGS: RedFlag[] = ' + json.dumps(flags, indent=2, ensure_ascii=False) + ';\n')
print(len(products), 'product types,', len(flags), 'red flags')
