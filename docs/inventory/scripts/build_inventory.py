"""Join WXR rows with Search Console exports into a URL inventory + link graph."""
import sys, json, csv, re, difflib, collections
from urllib.parse import urlsplit, unquote

wxr_path, pages_csv, ext_csv, int_csv, outdir = sys.argv[1:6]
D = json.load(open(wxr_path))
items = D['items']
HOST = 'runivore.com'
FILE_RE = re.compile(r'\.(jpe?g|png|gif|webp|svg|pdf|xlsx?|csv|docx?|mp4|zip)$', re.I)


def norm(u):
    """Return (normalized_url, flags) for a runivore URL, or (None, flags) if external."""
    flags = []
    s = urlsplit(u.strip())
    host = (s.netloc or HOST).lower()
    if host.startswith('www.'):
        flags.append('www'); host = host[4:]
    if host != HOST:
        return None, flags
    if s.scheme == 'http':
        flags.append('http')
    if s.query:
        flags.append('query')
    if s.fragment:
        flags.append('toc-anchor' if 'elementor-toc' in s.fragment else 'fragment')
    path = unquote(s.path or "/")
    if not FILE_RE.search(path) and not path.endswith('/'):
        flags.append('no-trailing-slash'); path += '/'
    if path != path.lower() and not FILE_RE.search(path):
        flags.append('uppercase'); path = path.lower()
    return 'https://' + HOST + path, flags


def read_csv(p):
    with open(p, newline='', encoding='utf-8-sig') as f:
        return list(csv.reader(f))[1:]

# ---- GSC aggregation by normalized URL
gsc = collections.defaultdict(lambda: {'clicks': 0, 'impr': 0, 'pos_w': 0.0, 'variants': [], 'flags': set()})
for u, cl, im, ctr, pos in read_csv(pages_csv):
    n, fl = norm(u)
    if not n:
        continue
    g = gsc[n]; cl, im = int(cl), int(im)
    g['clicks'] += cl; g['impr'] += im; g['pos_w'] += float(pos) * im
    if u != n:
        g['variants'].append(f'{u} ({cl}c/{im}i)'); g['flags'].update(fl)
ext = {}
for u, links, sites in read_csv(ext_csv):
    n, _ = norm(u); ext[n] = (ext.get(n, (0, 0))[0] + int(links), ext.get(n, (0, 0))[1] + int(sites))
gint = {}
for u, links in read_csv(int_csv):
    n, _ = norm(u); gint[n] = gint.get(n, 0) + int(links)

# ---- WXR URLs
rows = {}
by_id = {r['id']: r for r in items}


def add(url, **kw):
    n, _ = norm(url)
    if n and n not in rows:
        rows[n] = {'url': n, **kw}
    return n

for r in items:
    if r['type'] in ('post', 'page') and r['status'] in ('publish', 'draft'):
        add(r['link'] if r['status'] == 'publish' else f"https://{HOST}/?p={r['id']}#draft-{r['id']}",
            src=r, kind=r['type'] + ('' if r['status'] == 'publish' else '-draft'))
    elif r['type'] == 'tablepress_table' and r['status'] == 'publish':
        pass  # embedded via shortcode, no public URL
    elif r['type'] == 'attachment' and r['attachment_url']:
        add(r['attachment_url'], src=r, kind='attachment-file')
cat_count = collections.Counter(c for r in items if r['type'] == 'post' and r['status'] == 'publish' for c in r['categories'])
tag_count = collections.Counter(c for r in items if r['type'] == 'post' and r['status'] == 'publish' for c in r['tags'])
for t in D['terms']:
    base = 'category' if t['type'] == 'category' else 'tag'
    add(f"https://{HOST}/{base}/{t['slug']}/", kind=base, title=t['name'],
        posts=(cat_count if base == 'category' else tag_count).get(t['slug'], 0))

# ---- content link graph (posts + pages + templates), excluding nav menus
content_in = collections.Counter(); content_out = {}; edges = {}; template_targets = collections.Counter()
for r in items:
    if r['status'] != 'publish' or r['type'] not in ('post', 'page', 'elementor_library'):
        continue
    src, _ = norm(r['link'])
    outs = set()
    for h in r['links']:
        h = h.replace('\\/', '/')
        if h.startswith('/'):
            h = 'https://' + HOST + h
        n, _ = norm(h) if h.startswith('http') else (None, [])
        if not n or n == src or FILE_RE.search(n) or '/wp-' in n:
            continue
        outs.add(n)
    if r['type'] == 'elementor_library':
        template_targets.update(outs)
        continue
    content_out[src] = len(outs); edges[src] = sorted(outs)
    content_in.update(outs)

# ---- GSC URLs not in WXR (typos, old slugs, authors, files)
slugs = {urlsplit(u).path.strip('/'): u for u, v in rows.items() if v['kind'] in ('post', 'page')}
for n in list(gsc):
    if n in rows:
        continue
    path = urlsplit(n).path.strip('/')
    kind = 'gsc-only'
    if path.startswith('author/'): kind = 'author-archive'
    elif path.startswith('wp-content/'): kind = 'attachment-file-legacy'
    elif path.startswith('page/') or '/page/' in path: kind = 'pagination'
    elif FILE_RE.search(path): kind = 'file'
    close = difflib.get_close_matches(path, slugs, n=1, cutoff=0.8)
    rows[n] = {'url': n, 'kind': kind, 'nearest': slugs[close[0]] if close else ''}

json.dump({'gsc': {k: {**v, 'flags': sorted(v['flags'])} for k, v in gsc.items()},
           'ext': ext, 'gint': gint, 'content_in': content_in, 'content_out': content_out,
           'template_targets': template_targets, 'edges': edges},
          open(f'{outdir}/joined_aux.json', 'w'))
json.dump({k: {kk: vv for kk, vv in v.items() if kk != 'src'} | ({'src_id': v['src']['id']} if 'src' in v else {})
           for k, v in rows.items()}, open(f'{outdir}/rows.json', 'w'))
print(collections.Counter(v['kind'] for v in rows.values()))
print('gsc urls', len(gsc), 'unmatched', sum(1 for k in gsc if rows[k]['kind'] in ('gsc-only',)))
print('template targets', template_targets.most_common(15))
