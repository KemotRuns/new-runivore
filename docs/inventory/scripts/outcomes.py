"""Produce inventory CSV, redirect map, operational list, internal-link analysis and stats JSON."""
import sys, json, csv, re, difflib, collections
from urllib.parse import urlsplit, unquote

out = sys.argv[1]
W = json.load(open(f'{out}/wxr.json')); R = json.load(open(f'{out}/rows.json')); A = json.load(open(f'{out}/joined_aux.json'))
items = {r['id']: r for r in W['items']}
G, EXT, GINT, CIN, EDGES = A['gsc'], A['ext'], A['gint'], A['content_in'], A['edges']
H = 'https://runivore.com'
SITEWIDE = {u for u, n in GINT.items() if n >= 200}

OPERATIONAL = {
    'testing-embeds': ('Remove', 'Test page for embeds; no public purpose'),
    'testing': ('Remove', 'Test page'),
    'elementor-221531': ('Remove', 'Unnamed Elementor draft of a welcome/home page'),
    'elementor-221957': ('Merge', 'Untitled duplicate of the Backyard Ultra results page'),
    'honey-stinger-verification-page': ('Retain outside search', 'Brand verification page; keep only if Honey Stinger still needs it'),
    'secret-expense-tracking-page': ('Remove', 'Private expense tool; must not be public on the new site'),
    'simple-race-timing-clipboard': ('Retain outside search', 'Race timing tool; rebuild as a separate app or drop'),
    'bts2025-registration': ('Retain outside search', 'Past event registration form; archive or drop'),
    'bts2025-participants': ('Retain outside search', 'Participant list with personal names; noindex or drop'),
    'taipei-backyard-ultra-participants-2025': ('Retain outside search', 'Participant list with personal names; noindex or drop'),
    'ai-running-coach': ('Retain outside search', 'Chatbot plugin page; rebuild only if you want the feature'),
    'volunteer': ('Improve', 'Volunteer form page in the sitewide menu; needs a new form service'),
    'can-you-beat-eliud-kipchoge-in-a-marathon-probability-calculator': ('Improve', 'Interactive calculator; rebuild as a component'),
    'elementor-222524': ('Merge', 'Not in export but has search clicks; likely an old results page'),
}
RESULTS_RE = re.compile(r'results|backyard|bts20|beat-the-sunset|world-team', re.I)


def hub(r):
    s = (r.get('slug') or '') + ' ' + (r.get('title') or '').lower()
    c = set(r.get('categories') or [])
    if 'interviews' in c or 'interview' in s or 'runners-and-their-workouts' in s:
        return 'Interviews'
    if c & {'races', 'ultramission'} or re.search(r'race|marathon|ultra-|backyard|trail-104|50km|100k|results', s):
        if re.search(r'taipei|taiwan|formosa', s):
            return 'Races and Community'
        return 'Races and Community'
    if re.search(r'taipei|taiwan|formosa|tuesday-night', s):
        return 'Races and Community'  # decided 2026-12-11: Running in Taiwan folds into this hub
    if 'review' in s or 'reivew' in s or 'reviews' in c:
        return 'Reviews'
    if c & {'energygels', 'protein', 'running-and-superfoods'} or re.search(r'gel|fuel|carb|protein|nutrition|electrolyte|caffeine|eat|drink|bar', s):
        return 'Nutrition and Fueling'
    if c & {'workouts', 'running-tips', 'advice'} or re.search(r'workout|training|tempo|interval|repeats|pace|habit|run', s):
        return 'Training'
    if 'inspiration' in c:
        return 'Interviews'
    return 'Unassigned'


def g(u):
    x = G.get(u)
    if not x:
        return 0, 0, ''
    return x['clicks'], x['impr'], round(x['pos_w'] / x['impr'], 1) if x['impr'] else ''

# ---- overlap candidates among posts (slug token overlap, generic words removed)
STOP = set('review reivew energy energygel energygels gel gels the a of for and to in on vs is what best your you how with from by it its are be not do does'.split())
def toks(u):
    return {t for t in re.split(r'[-_/]+', unquote(urlsplit(u).path.lower())) if t and t not in STOP and not t.isdigit() and len(t) > 2}
posts = [u for u, v in R.items() if v['kind'] == 'post']
overlap = collections.defaultdict(set)
for i, u1 in enumerate(posts):
    for u2 in posts[i + 1:]:
        a, b = toks(u1), toks(u2)
        if (len(a & b) >= 2 and len(a & b) / len(a | b) >= 0.5) or urlsplit(u1).path.rstrip('/').removesuffix('-2') == urlsplit(u2).path.rstrip('/').removesuffix('-2'):
            overlap[u1].add(u2); overlap[u2].add(u1)
dupe = {}  # no automatic article merges: overlap pairs go to Tom as decisions
HUBS = {'Reviews': H + '/reviews/', 'Nutrition and Fueling': H + '/nutrition/', 'Training': H + '/training/',
'Interviews': H + '/interviews/', 'Races and Community': H + '/races/'}
pub_posts = [r for r in W['items'] if r['type'] == 'post' and r['status'] == 'publish']
def majority(key):
    m = collections.defaultdict(collections.Counter)
    for r in pub_posts:
        for t_ in r[key]:
            m[t_][hub(r)] += 1
    return {k: c.most_common(1)[0][0] for k, c in m.items()}
tag_hub = majority('tags')
cat_hub = {'advice': 'Training', 'energygels': 'Nutrition and Fueling', 'inspiration': 'Training', 'interviews': 'Interviews',
           'protein': 'Nutrition and Fueling', 'races': 'Races and Community', 'reviews': 'Reviews',
           'running-and-superfoods': 'Nutrition and Fueling', 'running-tips': 'Training', 'ultramission': 'Races and Community',
           'workouts': 'Training', 'uncategorized': ''}
rows, redirects, ops = [], [], []
# Tom's decisions, 2026-12-11
DROP = 'Decided Dec 11: drop from the new site (410)'
DECIDED = {
    'review-what-is-maurten-hydrogel-the-no-nonsense-energy-gel': ('Merge', H + '/review-energygels-maurten-hydrogel/', 'Decided Dec 11: merge the Maurten Hydrogel pair into the stronger review'),
    'review-energy-gel-ucan-edge': ('Merge', H + '/review-ucan-edge-energy-gel-livsteady/', 'Decided Dec 11: merge the UCAN Edge pair into the stronger review'),
    'about-us-2': ('Merge', H + '/about/', 'Decided Dec 11: About page moves to /about/'),
    'secret-expense-tracking-page': ('Remove', '', DROP), 'bts2025-participants': ('Remove', '', DROP),
    'taipei-backyard-ultra-participants-2025': ('Remove', '', DROP), 'simple-race-timing-clipboard': ('Remove', '', DROP),
    'ai-running-coach': ('Remove', '', DROP), 'BackyardUltra-GroupRegistration2025.xlsx': ('Remove', '', DROP),
    'volunteer': ('Improve', '', 'Decided Dec 11: rebuild the volunteer form with a new form service'),
    'can-you-beat-eliud-kipchoge-in-a-marathon-probability-calculator': ('Improve', '', 'Decided Dec 11: rebuild the calculator as a component'),
}
upload_refs = collections.Counter()
for r in W['items']:
    if r['status'] == 'publish':
        for p in r['uploads']:
            upload_refs[unquote(p.replace('\\/', '/'))] += 1

for u, v in R.items():
    src = items.get(v.get('src_id', ''), {})
    clicks, impr, pos = g(u)
    ext_links, ext_sites = EXT.get(u, [0, 0])
    gin = GINT.get(u, 0); cin = CIN.get(u, 0)
    meta = src.get('meta', {})
    slug = unquote(urlsplit(u).path.strip('/'))
    kind = v['kind']; outcome = reason = target = ''; topic = ''
    if kind in ('post', 'page', 'post-draft', 'page-draft'):
        topic = hub(src)
    if kind in ('post-draft', 'page-draft'):
        outcome, reason = 'Retain outside search', 'Unpublished draft; import as draft: true'
    elif slug in OPERATIONAL:
        outcome, reason = OPERATIONAL[slug]
        if slug == 'elementor-221957':
            target = H + '/taipei-backyard-ultra-results-2024/'
        if slug == 'elementor-222524':
            target = H + '/taipei-backyard-ultra-results-2025/'
        ops.append(u)
    elif kind == 'page':
        outcome, reason = 'Keep', 'Core or event page'
        if slug == 'about-us-2':
            outcome, reason = 'Improve', 'About page; consider a clean /about/ slug with a 301 from /about-us-2/'
        if RESULTS_RE.search(slug):
            reason = 'Race results or event page; keep for community and backlinks'
            ops.append(u)
    elif kind == 'post':
        if u in dupe and not ext_links and clicks < 20:
            outcome, target = 'Merge', dupe[u]
            reason = f'Overlaps a stronger article ({clicks} clicks vs {g(target)[0]})'
        elif clicks >= 50 or ext_links:
            low_ctr = impr and clicks / impr < 0.015
            outcome = 'Improve' if low_ctr and impr >= 30000 else 'Keep'
            reason = (f'{clicks} clicks, {impr} impressions, position {pos}; title and description rewrite could lift CTR'
                      if outcome == 'Improve' else f'{clicks} clicks, {ext_sites} linking sites')
        elif impr:
            outcome, reason = 'Keep', f'Some search demand ({impr} impressions)'
            if impr >= 30000 and pos and pos > 10:
                outcome, reason = 'Improve', f'{impr} impressions at position {pos}; update content and add internal links'
        else:
            outcome, reason = 'Keep', 'No search impressions in 16 months; keep (no analytics to judge), review quality later'
        if src.get('words', 0) < 300 and outcome == 'Keep':
            reason += f'; thin ({src.get("words")} words)'
        if u in dupe and outcome != 'Merge':
            pass
        if overlap.get(u) and outcome != 'Merge':
            reason += '; possible overlap: ' + ' , '.join(sorted(urlsplit(o).path.strip('/') for o in overlap[u]))
    elif kind == 'category':
        if slug.endswith('uncategorized'):
            outcome, target, reason = 'Remove', H + '/blog/', 'Uncategorized archive; 301 to the article archive'
        else:
            h_ = cat_hub.get(slug.split('/')[-1]); target = HUBS.get(h_, '')
            outcome, reason = 'Merge', f'Old category ({v.get("posts")} posts); 301 to the {h_} hub (mapping is a proposal)'
    elif kind == 'tag':
        h_ = tag_hub.get(slug.split('/')[-1])
        if h_:
            outcome, target, reason = 'Merge', HUBS[h_], f'Tag archive ({v.get("posts")} posts, {impr} impressions); 301 to its topic hub'
        else:
            outcome, reason = 'Remove', 'Tag archive with no published posts; 410'
    elif kind == 'attachment-file':
        p = urlsplit(u).path.split('/wp-content/uploads/')[-1]
        p0 = re.sub(r'-\d+x\d+(?=\.)', '', p)
        used = upload_refs.get(p0, 0) or upload_refs.get(p, 0)
        if used or impr:
            outcome, reason = 'Keep', f'Image used in content ({used} refs)' + (f', {impr} image-search impressions' if impr else '')
        else:
            outcome, reason = 'Retain outside search', 'Not referenced in exported content; keep in backup, do not migrate unless needed'
    elif kind == 'attachment-file-legacy':
        outcome, reason = 'Keep', 'http:// image URL in Google; serve the same path over https'
    elif kind in ('gsc-only', 'file'):
        if not v.get('nearest') and kind == 'gsc-only':
            tk = toks(u); best = max(posts, key=lambda p_: len(tk & toks(p_)) / (len(tk | toks(p_)) or 1))
            if tk and len(tk & toks(best)) >= 2 and len(tk & toks(best)) / len(tk | toks(best)) >= 0.4:
                v['nearest'] = best
        MANUAL = {'review-what-is-isotonic-energy-gel-hype-or-real-deal': 'review-what-is-sis-isotonic-energy-gel',
                  'to-eat-or-not-to-eat-before-a-workouts-energy-gels-as-daily-fuel': 'to-eat-or-not-to-eat-before-a-workout',
                  'to-eat-or-not-to-eat-before-workouts-energy-gels-as-daily-fuel': 'to-eat-or-not-to-eat-before-a-workout',
                  'tips-how-to-choose-sports-drinks-higher-sugar-and-electrolyte-levels-for-running': 'tips-how-to-choose-sports-drinks-complete-guide',
                  'products/luna-bar-lemonzest': 'review-energybar-lunabar-lemonszest',
                  'energy-gel-alternatives-change-of-pace-for-your-tastes-buds': 'energy-gel-alternatives',
                  'primer-on-common-issues': None}
        if slug in MANUAL:
            v['nearest'] = H + '/' + MANUAL[slug] + '/' if MANUAL[slug] else ''
        if v.get('nearest'):
            outcome, target, reason = 'Merge', v['nearest'], 'Misspelled or old slug that shows impressions; 301 to the live article'
        elif kind == 'file':
            outcome, reason = 'Remove', 'Registration spreadsheet in site root; should not be public'
            ops.append(u)
        else:
            outcome, reason = 'Remove', 'URL Google knows but not in the export; check, then 410 or map by hand'
            if slug == 'running-god-series-chapter-1-mysterious-ways':
                reason = 'Linked from an Elementor template but missing from the export; deleted or private post? Confirm'
    rows.append({
        'url': u, 'kind': kind, 'title': src.get('title', v.get('title', '')), 'author': src.get('author', ''),
        'published': src.get('date', ''), 'modified': src.get('modified', ''), 'proposed_topic': topic,
        'categories': '|'.join(src.get('categories', [])), 'tags': '|'.join(src.get('tags', [])),
        'words': src.get('words', ''), 'gsc_clicks_16m': clicks, 'gsc_impressions_16m': impr, 'gsc_avg_position': pos,
        'url_variants_in_gsc': ' ; '.join(G.get(u, {}).get('variants', [])),
        'variant_flags': '|'.join(G.get(u, {}).get('flags', [])),
        'external_links': ext_links, 'external_linking_sites': ext_sites,
        'gsc_internal_links': gin, 'content_internal_inlinks': cin, 'content_internal_outlinks': A['content_out'].get(u, ''),
        'yoast_title_set': 'yes' if meta.get('_yoast_wpseo_title') else '', 'meta_description_set': 'yes' if meta.get('_yoast_wpseo_metadesc') else '',
        'focus_keyword': meta.get('_yoast_wpseo_focuskw', ''), 'elementor': 'yes' if src.get('has_elementor') else '',
        'images': src.get('imgs', ''), 'tables': src.get('tables', ''), 'embeds': src.get('iframes', ''), 'forms': src.get('forms', ''),
        'scripts': src.get('scripts', ''), 'shortcodes': '|'.join(src.get('shortcodes', [])), 'elementor_toc': 'yes' if src.get('toc') else '',
        'outcome': outcome, 'reason': reason, 'redirect_to': target,
    })
    if slug in DECIDED:
        outcome, target, reason = DECIDED[slug]
        rows[-1].update(outcome=outcome, redirect_to=target, reason=reason)
    if target:
        redirects.append((u, target, '301', reason))

order = ['page', 'post', 'post-draft', 'page-draft', 'category', 'tag', 'gsc-only', 'file', 'attachment-file-legacy', 'attachment-file']
rows.sort(key=lambda x: (order.index(x['kind']), -x['gsc_clicks_16m'], -x['gsc_impressions_16m'], x['url']))
with open(f'{out}/url-inventory.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
# flatten redirect chains so every source points at its final URL
final = {a: b for a, b, *_ in redirects}
def resolve(u, seen=()):
    return resolve(final[u], seen + (u,)) if u in final and u not in seen else u
redirects = [(a, resolve(b), c, d) for a, b, c, d in redirects]
for x in rows:
    if x['redirect_to']:
        x['redirect_to'] = resolve(x['redirect_to'])
with open(f'{out}/url-inventory.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
with open(f'{out}/redirect-map-draft.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['from', 'to', 'status', 'reason']); w.writerows(sorted(redirects))
byurl = {x['url']: x for x in rows}
with open(f'{out}/operational-pages.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['url', 'title', 'clicks', 'impressions', 'external_links', 'forms', 'shortcodes', 'proposed_outcome', 'reason'])
    for u in ops:
        x = byurl[u]
        w.writerow([u, x['title'], x['gsc_clicks_16m'], x['gsc_impressions_16m'], x['external_links'], x['forms'], x['shortcodes'], x['outcome'], x['reason']])

# ---- internal link analysis
art = [x for x in rows if x['kind'] == 'post']
money = sorted(art, key=lambda x: -x['gsc_clicks_16m'])[:40]
under = [x for x in money if x['gsc_internal_links'] < 10]
orphans = [x for x in art if not x['gsc_internal_links'] and not x['content_internal_inlinks']]
near = [x for x in art if 0 < max(x['gsc_internal_links'], x['content_internal_inlinks']) <= 2]
topics = collections.defaultdict(list)
for x in art:
    topics[x['proposed_topic']].append(x)
links_to = collections.defaultdict(set)
for s_, outs in EDGES.items():
    for t_ in outs:
        links_to[t_].add(s_)
def ptype(u):
    p_ = urlsplit(u).path
    for k, rx in (('bar', r'bar[s/-]|bars?$|stroopwafel|yokan|solid'), ('drink', r'drink|hydro|nuun|mix|isotonic-vs'), ('chew', r'chew'),
                  ('electrolyte', r'electrolyte|salt|sodium|potassium|caps'), ('gel', r'gel')):
        if re.search(rx, p_):
            return k
    return 'other'
sugg = []
for m in money[:25]:
    peers = sorted((x for x in topics[m['proposed_topic']] if x['url'] != m['url'] and x['url'] not in links_to[m['url']]
                    and x['outcome'] != 'Merge'), key=lambda x: (ptype(x['url']) != ptype(m['url']), -x['gsc_impressions_16m']))[:5]
    sugg.append({'target': m['url'], 'topic': m['proposed_topic'], 'clicks': m['gsc_clicks_16m'],
                 'gsc_internal_links': m['gsc_internal_links'], 'add_links_from': [p['url'] for p in peers]})
with open(f'{out}/internal-link-suggestions.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['target_page', 'topic_hub', 'clicks_16m', 'internal_links_now', 'add_contextual_links_from'])
    for s in sugg:
        w.writerow([s['target'], s['topic'], s['clicks'], s['gsc_internal_links'], ' ; '.join(s['add_links_from'])])
stats = {
    'counts': collections.Counter(x['kind'] for x in rows),
    'outcomes': {k: collections.Counter(x['outcome'] for x in rows if x['kind'] == k) for k in order},
    'topics': {k: (len(v), sum(x['gsc_clicks_16m'] for x in v)) for k, v in topics.items()},
    'sitewide': sorted(SITEWIDE), 'under_linked': [(x['url'], x['gsc_clicks_16m'], x['gsc_internal_links'], x['content_internal_inlinks']) for x in under],
    'orphans': len(orphans), 'near_orphans': len(near), 'orphan_list': [x['url'] for x in orphans],
    'posts_no_impr': sum(1 for x in art if not x['gsc_impressions_16m']),
    'clicks_total': sum(x['gsc_clicks_16m'] for x in rows), 'top10_share': sum(x['gsc_clicks_16m'] for x in money[:10]),
    'overlap_groups': sorted({tuple(sorted({u} | o)) for u, o in overlap.items()}),
    'cat_hub': cat_hub,
    'merges': [(x['url'], x['redirect_to']) for x in rows if x['kind'] == 'post' and x['outcome'] == 'Merge'],
    'improve': [(x['url'], x['gsc_clicks_16m'], x['gsc_impressions_16m'], x['gsc_avg_position']) for x in art if x['outcome'] == 'Improve'],
    'unassigned': [x['url'] for x in art if x['proposed_topic'] == 'Unassigned'],
    'variants': sum(1 for x in rows if x['url_variants_in_gsc']), 'redirects': len(redirects),
    'toc_variants': sum(1 for x in rows if 'toc-anchor' in x['variant_flags']),
    'no_metadesc_posts': sum(1 for x in art if not x['meta_description_set']),
    'elementor_posts': sum(1 for x in art if x['elementor']),
}
json.dump(stats, open(f'{out}/stats.json', 'w'), indent=1, default=str)
print(json.dumps({k: stats[k] for k in ('counts', 'outcomes', 'topics', 'orphans', 'near_orphans', 'posts_no_impr', 'clicks_total', 'top10_share', 'variants', 'redirects', 'toc_variants', 'no_metadesc_posts', 'elementor_posts')}, default=str))
print('UNDER', stats['under_linked']); print('MERGES', stats['merges']); print('IMPROVE', stats['improve']); print('UNASSIGNED', stats['unassigned'])
