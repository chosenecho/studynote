"""Enrich independently authored Markdown through native MkDocs events."""
from pathlib import Path
import json
import logging
import re
from html import escape
from xml.etree import ElementTree
from mkdocs.utils import get_relative_url

REPO = Path(__file__).resolve().parents[2]
COURSES = json.loads((REPO / 'config/courses.json').read_text(encoding='utf-8'))
TOOLBAR = (
    '<div class="study-toolbar" data-search-exclude data-chapter="{id}">'
    '<label><input type="checkbox" data-complete> 本章已复习</label>'
    '<label class="reading-size">字号<select data-reading-size aria-label="正文字号">'
    '<option value="16">标准</option><option value="18">较大</option><option value="20">大号</option>'
    '</select></label><span class="save-status" role="status"></span></div>'
)
DIALOG = (
    '<dialog class="image-dialog" aria-label="插图预览">'
    '<div class="image-dialog-tools">'
    '<button type="button" class="md-button image-fit" aria-pressed="false">查看原图</button>'
    '<button type="button" class="md-button close-dialog" autofocus>关闭 · Esc</button>'
    '</div><div class="image-viewport" tabindex="0" role="region" aria-label="插图，可在原图模式下滚动">'
    '<img alt=""></div><p></p></dialog>'
)
EXERCISE_SECTION = re.compile(r'(^## 练习[^\n]*\n)([\s\S]*?)(?=^## |\Z)', re.M)
FENCE = re.compile(r'^ {0,3}(`{3,}|~{3,})(.*)$')
SECTION_LINE = re.compile(r'^(## \d+ [^\n]*? \{#s\d+)\}([ \t]*)$')
# Syllabus groups in the reference pages, keyed by course id. Chinese headings get
# generated `_N` anchors, so the groups carry explicit ASCII ids.
REFERENCE_ANCHORS = {
    'os': 'os',
    'co': 'co',
    'cn': 'cn',
    'mm': 'multimedia',
}


def layer_exits(links):
    """A one-line exit row: no heading, so page templates and TOC stay unchanged."""
    return '<div class="layer-exits" markdown="1">\n\n' + links + '\n\n</div>'


def exam_exits(number):
    return layer_exits(
        f'[学习导航：本章讲解与练习](../learn/index.md) · '
        f'[本章练习](../chapter-{number:02}.md#exercise-1) · '
        '[易错点](../../../reference/pitfalls.md) · '
        '[术语与缩写表](../../../reference/glossary.md)')


def chapter_exits(course):
    """Point the reading-side page back at its own reference groups."""
    anchor = REFERENCE_ANCHORS.get(course['id'], course['title'])
    return layer_exits(
        f'相关速查：[易错点清单](../../reference/pitfalls.md#{anchor}) · '
        f'[术语与缩写表](../../reference/glossary.md#{anchor})')


def exercise(match):
    question, rest = match.group(1), match.group(2)
    prompt, marker, answer = rest.partition('**答案：**')
    if not marker or not answer.strip():
        raise ValueError('Every independent exercise requires an authored answer: ' + question)
    return (
        '<section class="exercise-item" id="exercise-' + re.search(r'[0-9]+', question)[0]
        + '" markdown="1">\n\n' + question + '\n\n' + prompt.strip()
        + '\n\n<details class="exercise-answer" markdown="1">\n<summary>答案与解析</summary>\n\n'
        + '**参考答案：** ' + answer.strip()
        + '\n\n</details>\n\n</section>\n\n'
    )


def format_exercises(text):
    def section(match):
        body = re.sub(r'(^\*\*[0-9]+\.[^\n]*)([\s\S]*?)(?=^\*\*[0-9]+\.|\Z)', exercise, match.group(2), flags=re.M)
        return match.group(1) + body
    return EXERCISE_SECTION.sub(section, text)


def exercise_navigation(text):
    """Resolve question-number cells without mistaking syllabus numbers for exercises."""
    def links(match):
        numbers = re.findall(r'\d+', match[2])
        return match[1] + ' ' + '、'.join(f'[{n}](#exercise-{n})' for n in numbers) + ' |'
    head, separator, body = text.partition('\n## 1 ')
    head = head.replace('| 练习 |', '| 题号 |')
    sections = r'\[第 \d+ 节\]\(#s\d+\)'
    head = re.sub(
        rf'(\|\s*{sections}(?:\s*[、，,]\s*{sections})*\s*\|)\s*([\d、，, ]+)\s*\|',
        links, head)
    return head + separator + body


def focus_section_headings(markdown):
    """Let existing native section headings receive focus without a Tab stop."""
    lines, fence = [], None
    for line in markdown.splitlines(keepends=True):
        text = line.rstrip('\r\n')
        marker = FENCE.match(text)
        if marker:
            token, info = marker.groups()
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence) and not info.strip():
                fence = None
        elif fence is None:
            heading = SECTION_LINE.match(text)
            if heading:
                line = heading.group(1) + ' tabindex="-1"}' + heading.group(2) + line[len(text):]
        lines.append(line)
    return ''.join(lines)


def on_config(config):
    """Share the canonical registry with reader progress and quiz rendering."""
    config['extra']['study_courses'] = COURSES
    config['site_description'] = (
        '、'.join(course['title'] for course in COURSES)
        + '的原创课程笔记、练习与交互实验。'
    )
    return config


def on_nav(nav, config, files):
    """Keep each course's footer and head prev/next chain inside that course."""
    prefixes = tuple(f'courses/{course["slug"]}/' for course in COURSES)
    for page in nav.pages:
        prefix = next((prefix for prefix in prefixes if page.file.src_uri.startswith(prefix)), None)
        if not prefix:
            continue
        # Material renders footer and head links from these shared Page properties.
        for direction in ('previous_page', 'next_page'):
            neighbor = getattr(page, direction, None)
            if neighbor and not neighbor.file.src_uri.startswith(prefix):
                setattr(page, direction, None)
    return nav


def link_chapters(text, course):
    """Resolve explicit references using the referenced course's bounds."""
    def resolve(match):
        title, number = match['title'], int(match['number'])
        target = next((c for c in COURSES if c['title'] == title), None) if title else course
        if target is None:
            return match[0]
        if not 1 <= number <= target['chapters']:
            logging.getLogger('mkdocs').warning(
                '[link_chapters] %s 越界章号引用: 第 %d 章', target['title'], number)
            return match[0]
        prefix = '../' + target['slug'] + '/' if title else ''
        label = f'《{title}》第 {number} 章' if title else match['label']
        return f'见[{label}]({prefix}chapter-{number:02}.md)'

    return re.sub(r'见(?:《(?P<title>[^》]+)》\s*)?(?P<label>第\s*(?P<number>[0-9]+)\s*章)', resolve, text)


def course_index(markdown, course):
    """Add progress markers and omit repository-only provenance sections."""
    private = {'资料与核对规则', '资料依据与使用边界', '原有笔记处理'}
    sections = re.split(r'(?=^## )', markdown, flags=re.M)
    text = ''.join(section for section in sections
                   if section.split('\n', 1)[0].removeprefix('## ').strip() not in private)
    text = re.sub(r'^# [^\n]+', '# ' + course['title'], text, count=1)
    for number in range(1, course['chapters'] + 1):
        text = text.replace(
            f'](chapter-{number:02}.md)',
            f'](chapter-{number:02}.md) <span class="progress-badge" '
            f'data-progress-chapter="{course["id"]}-{number}">待复习</span>',
        )
    return text


def progress_badges(markdown, course):
    """Attach the per-chapter review badge where chapter links are listed."""
    def badge(match):
        href, number = match[1] or '', int(match[2])
        return (f']({href}chapter-{number:02}.md) <span class="progress-badge" '
                f'data-progress-chapter="{course["id"]}-{number}">待复习</span>')
    return re.sub(r'\]\((\.\./)?chapter-(\d{2})\.md\)', badge, markdown)


def chapter_images(markdown, page):
    source = Path(page.file.abs_src_path).parent.resolve()

    def image(match):
        if match['code'] is not None:
            return match[0]
        relative = match['path'] or match['htmlpath']
        asset = (source / relative).resolve()
        if not asset.is_relative_to(source) or asset.suffix != '.svg' or not asset.is_file():
            raise ValueError(f'Expected an existing course-local SVG: {relative}')
        svg = asset.read_text(encoding='utf-8-sig')
        root = ElementTree.fromstring(svg)
        width, height = root.get('width', ''), root.get('height', '')
        if not re.fullmatch(r'[\d.]+', width) or not re.fullmatch(r'[\d.]+', height):
            viewbox = root.get('viewBox', '').replace(',', ' ').split()
            if len(viewbox) != 4:
                raise ValueError(f'SVG requires positive dimensions or viewBox: {relative}')
            width, height = viewbox[2:]
        if float(width) <= 0 or float(height) <= 0:
            raise ValueError(f'SVG requires positive dimensions: {relative}')
        size = (f' width="{width}" height="{height}"'
                f' style="aspect-ratio:{width}/{height};max-width:{width}px"')
        uri = (Path(page.file.src_uri).parent / relative).as_posix()
        url = get_relative_url(uri, page.url)
        alt = escape(match['alt'] or asset.stem, quote=True)
        url = escape(url, quote=True)
        return (f'<a class="figure-zoom" href="{url}" aria-label="放大插图：{alt}">'
                f'<img src="{url}" alt="{alt}"{size} loading="lazy">'
                '<span class="zoom-hint" aria-hidden="true">放大插图</span></a>')

    # Preserve complete code samples before resolving real course images.
    pattern = (
        r'(?P<code>^(?P<fence>`{3,}|~{3,})[^\n]*\n[\s\S]*?^(?P=fence)[ \t]*$'
        r'|(?<!`)(?P<ticks>`+)(?!`)[\s\S]*?(?<!`)(?P=ticks)(?!`))'
        r'|!\[(?P<alt>[^\]]*)\]\((?P<path>[^)]+)\)'
        r'|<img\s+src="(?P<htmlpath>[^"]+)"[^>]*>'
    )
    return re.sub(pattern, image, markdown, flags=re.M)


def on_page_markdown(markdown, page, config, files):
    """Transform pages in place; source paths are the public paths."""
    uri = Path(page.file.src_uri)
    if uri.as_posix() == 'index.md':
        page.meta['description'] = config['site_description'] + '按大纲查章节，记录复习进度并回查术语。'
    parts = uri.parts
    course = next((course for course in COURSES
                   if len(parts) >= 3 and parts[0] == 'courses' and parts[1] == course['slug']), None)
    if course and len(parts) == 3:
        if uri.name == 'index.md':
            page.meta['title'] = f'{course["title"]}：课程笔记与复习指南'
            page.meta['description'] = f'{course["title"]}课程目录与复习指南。'
            return course_index(markdown, course)
        chapter = re.fullmatch(r'chapter-(\d{2})\.md', uri.name)
        if chapter:
            number = int(chapter[1])
            title, body = markdown.split('\n', 1)
            page.meta['title'] = f'{title.lstrip("# ")} · {course["title"]}'
            page.meta['description'] = (
                f'{course["title"]}复习笔记：{title.lstrip("# ")}。'
                '含大纲索引、独立讲解与附解析的练习。'
            )
            body = chapter_images(link_chapters(format_exercises(exercise_navigation(body.strip())), course), page)
            body = focus_section_headings(body)
            toolbar = TOOLBAR.format(id=f'{course["id"]}-{number}')
            # Python-Markdown needs a block wrapper around the dialog element.
            dialog = '<div class="image-dialog-holder">\n\n' + DIALOG + '\n\n</div>\n'
            body = body + '\n\n' + chapter_exits(course)
            return title + '\n\n' + toolbar + '\n\n' + body + ('\n\n' + dialog if '<img' in body else '')
    if course and len(parts) == 4 and parts[2] in ('exam', 'learn'):
        if uri.name == 'index.md':
            part = '应试导航' if parts[2] == 'exam' else '学习导航'
            page.meta['title'] = f'{course["title"]}：{part}'
            detail = ('各章必背名词、必背清单、数字与公式、易混对照、简答模板与默写自测。'
                      if parts[2] == 'exam' else '各章大纲条目、概念讲解与练习。')
            page.meta['description'] = f'{course["title"]}{part}：{detail}'
            if parts[2] == 'learn':
                return progress_badges(markdown, course)
        else:
            number = re.fullmatch(r'(\d{2})\.md', uri.name)
            if number:
                label = markdown.split('\n', 1)[0].lstrip('# ').strip()
                page.meta['title'] = f'{label} · {course["title"]}'
                page.meta['description'] = (
                    f'{course["title"]}{label}：必背名词、必背清单、数字与公式、易混对照、简答模板与默写自测。'
                )
                return markdown.rstrip('\n') + '\n\n' + exam_exits(int(number[1]))
        return markdown
    if uri.parent.as_posix() == 'reference':
        title = markdown.split('\n', 1)[0].lstrip('# ').strip()
        page.meta['description'] = f'各门课程的{title}，含概念辨析、计算条件与章节回查链接。'
    return markdown


def on_page_content(html, page, **kwargs):
    # Exclude dynamic controls and no-script notices before the search plugin indexes HTML.
    html = re.sub(
        r'<(noscript|form|div)([^>]*)>',
        lambda m: m.group(0) if 'data-search-exclude' in m.group(2) or not (
            m.group(1) == 'noscript' or 'data-study-lab' in m.group(2)
            or 'data-scheduler' in m.group(2) or (m.group(1) == 'form' and page.file.src_uri.startswith('labs/'))
        ) else '<' + m.group(1) + ' data-search-exclude' + m.group(2) + '>',
        html,
    )
    # Table header cells carry no scope by default; add it so screen readers can
    # associate data cells with their row/column headers (WCAG 1.3.1).
    html = re.sub(
        r'<thead>([\s\S]*?)</thead>',
        lambda m: '<thead>' + re.sub(r'<th(?![^>]*\bscope=)', '<th scope="col"', m.group(1)) + '</thead>',
        html,
    )
    html = re.sub(
        r'<tbody>([\s\S]*?)</tbody>',
        lambda m: '<tbody>' + re.sub(r'<th(?![^>]*\bscope=)', '<th scope="row"', m.group(1)) + '</tbody>',
        html,
    )
    return html
