"""Regression coverage for syllabus exercise links and course reading boundaries."""
import importlib.util
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from types import SimpleNamespace
import unittest

import markdown
import material
from jinja2 import Environment, FileSystemLoader
from mkdocs.config.defaults import MkDocsConfig
from mkdocs.structure.files import File, Files
from mkdocs.structure.nav import get_navigation
import yaml

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('navigation_content', ROOT / 'tools/mkdocs/content.py')
content = importlib.util.module_from_spec(spec)
spec.loader.exec_module(content)


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = Counter()
        self.hrefs = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.targets[attrs['id']] += 1
        if tag == 'a':
            self.hrefs.append(attrs.get('href'))


class NavigationTests(unittest.TestCase):
    def test_single_and_multiple_section_cells_link_only_question_numbers(self):
        source = (
            '## 学习导航\n\n'
            '| 条目 | 层次 | 讲解 | 练习 |\n| --- | --- | --- | --- |\n'
            '| 10 条目 | 识记 | [第 1 节](#s1) | 1 |\n'
            '| 20 条目 | 领会 | [第 2 节](#s2)、[第 3 节](#s3) | 2、3，4, 5 |\n'
            '| 普通数据 | 10 | 20 | 30 |\n\n'
            '## 1 正文\n\n| [第 1 节](#s1) | 99 |\n'
        )
        result = content.exercise_navigation(source)
        self.assertIn('| 题号 |', result)
        self.assertIn('| [第 1 节](#s1) | [1](#exercise-1) |', result)
        self.assertIn('| [第 2 节](#s2)、[第 3 节](#s3) | '
                      '[2](#exercise-2)、[3](#exercise-3)、[4](#exercise-4)、[5](#exercise-5) |', result)
        self.assertIn('| 10 条目 |', result)
        self.assertIn('| 普通数据 | 10 | 20 | 30 |', result)
        self.assertIn('| [第 1 节](#s1) | 99 |', result)
        self.assertEqual(content.exercise_navigation(result), result)

    def test_network_security_first_two_rows_have_unique_live_exercise_targets(self):
        source = (ROOT / 'docs/courses/computer-networks/chapter-09.md').read_text(encoding='utf-8')
        converted = content.exercise_navigation(source)
        rows = [line for line in converted.splitlines() if line.startswith(('| 1 ', '| 2 '))]
        expected = [[1, 4, 9], [2, 3, 4, 5]]
        self.assertEqual(len(rows), 2)
        for row, numbers in zip(rows, expected):
            self.assertEqual(row.rsplit('|', 2)[1].strip(),
                             '、'.join(f'[{n}](#exercise-{n})' for n in numbers))
        document = markdown.markdown(content.format_exercises(converted),
                                     extensions=['tables', 'attr_list', 'md_in_html'])
        links = Links()
        links.feed(document)
        for number in {n for row in expected for n in row}:
            target = f'exercise-{number}'
            self.assertIn('#' + target, links.hrefs)
            self.assertEqual(links.targets[target], 1, target)

    def test_real_navigation_stops_at_all_course_ends_and_preserves_internal_next(self):
        # Construct native MkDocs navigation only: no build, output, or browser process.
        nav_config = yaml.safe_load((ROOT / 'mkdocs.yml').read_text(encoding='utf-8'))['nav']

        def paths(items):
            for item in items:
                for value in item.values():
                    if isinstance(value, str):
                        yield value
                    else:
                        yield from paths(value)

        config = MkDocsConfig()
        config.load_dict({'site_name': 'Navigation test', 'nav': nav_config})
        files = Files([File(uri, str(ROOT / 'docs'), str(ROOT / 'dist'), True)
                       for uri in paths(nav_config)])
        nav = get_navigation(files, config)
        before = {page.file.src_uri: (page.next_page, page.previous_page) for page in nav.pages}
        self.assertIs(content.on_nav(nav, config, files), nav)
        cut = []
        for page in nav.pages:
            uri = page.file.src_uri
            old_next, old_previous = before[uri]
            prefix = next((f'courses/{c["slug"]}/' for c in content.COURSES
                           if uri.startswith(f'courses/{c["slug"]}/')), None)
            self.assertIs(page.previous_page, old_previous)
            if prefix and old_next and not old_next.file.src_uri.startswith(prefix):
                self.assertIsNone(page.next_page, uri)
                cut.append(uri)
            else:
                self.assertIs(page.next_page, old_next, uri)
        self.assertEqual(cut, [f'courses/{c["slug"]}/exam/{c["chapters"]:02}.md'
                               for c in content.COURSES])
        # The last learning chapter must still advance to the same course's exam overview.
        for course in content.COURSES:
            prefix = f'courses/{course["slug"]}/'
            page = next(p for p in nav.pages if p.file.src_uri == prefix + f'chapter-{course["chapters"]:02}.md')
            self.assertEqual(page.next_page.file.src_uri, prefix + 'exam/index.md')
        content.on_nav(nav, config, files)
        self.assertTrue(all(p.next_page is None for p in nav.pages if p.file.src_uri in cut))

    def test_material_footer_and_head_use_the_same_next_boundary(self):
        env = Environment(loader=FileSystemLoader(Path(material.__file__).parent / 'templates'))
        env.filters.update(url=lambda value: value, script_tag=lambda value: value,
                           d=lambda value, fallback=None: value or fallback)
        config = dict(theme=dict(language='zh', icon={}), extra=dict(generator=False), plugins={})
        footer = env.from_string('{% import "partials/language.html" as lang with context %}'
                                 '{% include "partials/footer.html" %}')
        base = env.get_template('base.html')
        for course in content.COURSES:
            with self.subTest(course=course['id']):
                prefix = f'courses/{course["slug"]}/'
                target = SimpleNamespace(file=SimpleNamespace(src_uri=prefix + 'exam/02.md'),
                                         url='next/', title='Next')
                page = SimpleNamespace(file=SimpleNamespace(src_uri=prefix + 'exam/01.md'),
                                       previous_page=None, next_page=target, meta={}, canonical_url=None)

                def render():
                    context = dict(page=page, config=config, features=['navigation.footer'])
                    head = ''.join(base.blocks['site_meta'](base.new_context(context)))
                    return head, footer.render(context)

                content.on_nav(SimpleNamespace(pages=[page]), {}, [])
                head, visible = render()
                self.assertIn('rel="next" href="next/"', head)
                self.assertIn('md-footer__link--next', visible)
                target.file.src_uri = 'reference/index.md'
                content.on_nav(SimpleNamespace(pages=[page]), {}, [])
                head, visible = render()
                self.assertNotIn('rel="next"', head)
                self.assertNotIn('md-footer__link--next', visible)

    def test_similarly_named_course_does_not_count_as_same_course(self):
        page = SimpleNamespace(file=SimpleNamespace(src_uri='courses/computer-networks/exam/09.md'),
                               next_page=SimpleNamespace(file=SimpleNamespace(
                                   src_uri='courses/computer-networks-extra/index.md')))
        content.on_nav(SimpleNamespace(pages=[page]), {}, [])
        self.assertIsNone(page.next_page)


if __name__ == '__main__':
    unittest.main()
