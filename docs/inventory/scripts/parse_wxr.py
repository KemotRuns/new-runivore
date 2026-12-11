"""Parse a WordPress WXR export into JSON rows (no author emails, no comments bodies)."""
import sys, json, re, html
import xml.etree.ElementTree as ET

NS = {
    'wp': 'http://wordpress.org/export/1.2/',
    'content': 'http://purl.org/rss/1.0/modules/content/',
    'excerpt': 'http://wordpress.org/export/1.2/excerpt/',
    'dc': 'http://purl.org/dc/elements/1.1/',
}
WP = '{%s}' % NS['wp']
KEEP_META = {'_yoast_wpseo_title', '_yoast_wpseo_metadesc', '_yoast_wpseo_focuskw',
             '_yoast_wpseo_meta-robots-noindex', '_yoast_wpseo_canonical',
             '_yoast_wpseo_primary_category', '_wp_page_template', '_thumbnail_id',
             '_wp_attached_file', '_wp_attachment_image_alt', '_elementor_edit_mode',
             'wpil_links_inbound_internal_count', 'wpil_links_outbound_internal_count'}

HREF = re.compile(r'href=\\?["\']([^"\'\\]+)', re.I)
SHORTCODE = re.compile(r'\[([a-zA-Z_][\w-]*)[\s\]]')


def t(el, path):
    x = el.find(path, NS)
    return (x.text or '') if x is not None else ''


def scan(body):
    links = HREF.findall(body)
    return {
        'links': links,
        'imgs': len(re.findall(r'<img\b|"image":\{"url"', body)),
        'tables': len(re.findall(r'<table\b|\[table id', body)),
        'iframes': len(re.findall(r'<iframe\b|youtube\.com/|youtu\.be/|"youtube_url"', body)),
        'forms': len(re.findall(r'<form\b|\[contact-form|wpforms|\[mc4wp|"form_fields"|ninja_form|gravityform', body, re.I)),
        'scripts': len(re.findall(r'<script\b', body, re.I)),
        'shortcodes': sorted(set(s for s in SHORTCODE.findall(body)
                                 if s.lower() not in {'cdata', 'caption'} and not s.isdigit())),
        'toc': 'table-of-contents' in body,
        'uploads': sorted(set(re.sub(r'-\d+x\d+(?=\.)', '', u) for u in re.findall(r'wp-content\\?/uploads\\?/([\w\\/.%-]+?\.(?:jpe?g|png|gif|webp|pdf|svg|xlsx?))', body, re.I))),
    }


def main(src, dst):
    rows, terms = [], []
    root = ET.parse(src).getroot()
    ch = root.find('channel')
    for c in ch.findall('wp:category', NS):
        terms.append({'type': 'category', 'slug': t(c, 'wp:category_nicename'),
                      'name': html.unescape(t(c, 'wp:cat_name')), 'parent': t(c, 'wp:category_parent')})
    for c in ch.findall('wp:tag', NS):
        terms.append({'type': 'post_tag', 'slug': t(c, 'wp:tag_slug'), 'name': html.unescape(t(c, 'wp:tag_name'))})
    authors = {t(a, 'wp:author_login'): t(a, 'wp:author_display_name') for a in ch.findall('wp:author', NS)}
    for it in ch.findall('item'):
        meta = {}
        for m in it.findall('wp:postmeta', NS):
            k = t(m, 'wp:meta_key')
            if k in KEEP_META:
                meta[k] = t(m, 'wp:meta_value')
            elif k == '_elementor_data':
                meta['_elementor_data'] = t(m, 'wp:meta_value')
        body = t(it, 'content:encoded')
        el = meta.pop('_elementor_data', '')
        sc = scan(body + '\n' + el)
        text = re.sub(r'<[^>]+>', ' ', body)
        if not text.strip() and el:
            try:
                text = ' '.join(re.findall(r'"(?:editor|title|description|text)":"((?:[^"\\]|\\.)*)"', el))
                text = re.sub(r'<[^>]+>|\\[nrt/]', ' ', text)
            except Exception:
                pass
        cats = [(c.get('domain'), c.get('nicename')) for c in it.findall('category')]
        rows.append({
            'id': t(it, 'wp:post_id'), 'type': t(it, 'wp:post_type'), 'status': t(it, 'wp:status'),
            'title': html.unescape(t(it, 'title')), 'link': t(it, 'link'), 'slug': t(it, 'wp:post_name'),
            'parent': t(it, 'wp:post_parent'), 'author': authors.get(t(it, 'dc:creator'), t(it, 'dc:creator')),
            'date': t(it, 'wp:post_date'), 'modified': t(it, 'wp:post_modified'),
            'attachment_url': t(it, 'wp:attachment_url'),
            'categories': [n for d, n in cats if d == 'category'],
            'tags': [n for d, n in cats if d == 'post_tag'],
            'words': len(text.split()), 'has_elementor': bool(el), 'meta': meta, **sc,
        })
    json.dump({'items': rows, 'terms': terms, 'author_names': sorted(set(authors.values()))},
              open(dst, 'w'), ensure_ascii=False)
    print(len(rows), 'items', len(terms), 'terms')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
