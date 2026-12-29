"""Regression coverage for focusable chapter section headings."""
import importlib.util
import re
from pathlib import Path
from types import SimpleNamespace
import unittest

import markdown

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('section_focus_content', ROOT / 'tools/mkdocs/content.py')
content = importlib.util.module_from_spec(spec)
spec.loader.exec_module(content)


def markdown_page(uri):
    return SimpleNamespace(
        file=SimpleNamespace(src_uri=uri, abs_src_path=str(ROOT / 'docs' / uri)),
        meta={},
    )


def render(source):
    return markdown.markdown(
        source,
        extensions=['toc', 'attr_list', 'md_in_html', 'pymdownx.superfences', 'pymdownx.highlight'],
        extension_configs={'toc': {'permalink': True}},
    )


class SectionFocusTests(unittest.TestCase):
    def test_native_section_headings_get_programmatic_focus_without_changing_content(self):
        source = (
            '# 第 2 章 进程管理\n\n'
            '## 1 顺序执行与交错执行 {#s1}\n\n'
            '正文里的 `## 不生效 {#s5}` 保持不变。\n\n'
            '## 2 进程与 PCB {#s2}\n\n'
            '```md\n'
            '## 3 代码块示例 {#s3}\n'
            '```\n\n'
            '## 3 普通标题\n'
        )
        result = content.focus_section_headings(source)
        self.assertIn('## 1 顺序执行与交错执行 {#s1 tabindex="-1"}', result)
        self.assertIn('## 2 进程与 PCB {#s2 tabindex="-1"}', result)
        self.assertEqual(result.count('tabindex="-1"'), 2)
        self.assertEqual(result.replace(' tabindex="-1"}', '}'), source)
        self.assertNotIn('## 3 代码块示例 {#s3 tabindex', result)
        self.assertEqual(content.focus_section_headings(result), result)

        original, changed = render(source), render(result)
        self.assertIn('<h2 id="s1" tabindex="-1">1 顺序执行与交错执行', changed)
        self.assertIn('<h2 id="s2" tabindex="-1">2 进程与 PCB', changed)
        self.assertEqual(changed.replace(' tabindex="-1">', '>'), original)
        heading = r'<h2\b[^>]*>(.*?)</h2>'
        self.assertEqual(re.findall(heading, changed, re.S), re.findall(heading, original, re.S))
        self.assertEqual(re.findall(r'<h2[^>]*\bid="([^"]+)"', changed),
                         re.findall(r'<h2[^>]*\bid="([^"]+)"', original))

    def test_fenced_and_indented_code_are_not_changed(self):
        source = (
            '## 1 正文 {#s1}\n\n'
            '~~~md\n'
            '## 2 围栏示例 {#s2}\n'
            '~~~\n\n'
            '````md\n'
            '```\n'
            '## 3 嵌套示例 {#s3}\n'
            '```\n'
            '````\n\n'
            '    ## 4 缩进代码 {#s4}\n\n'
            '> ## 5 引用 {#s5}\n\n'
            '## 6 后续 {#s6}\n'
        )
        result = content.focus_section_headings(source)
        self.assertIn('## 1 正文 {#s1 tabindex="-1"}', result)
        self.assertIn('## 6 后续 {#s6 tabindex="-1"}', result)
        self.assertEqual(result.count('tabindex="-1"'), 2)
        self.assertEqual(result.replace(' tabindex="-1"}', '}'), source)

    def test_only_registered_chapter_pages_are_changed(self):
        source = '# 第 2 章\n\n## 1 顺序执行 {#s1}\n\n正文\n'
        chapter = content.on_page_markdown(source, markdown_page('courses/operating-systems/chapter-02.md'), {}, [])
        self.assertIn('## 1 顺序执行 {#s1 tabindex="-1"}', chapter)
        self.assertIn('data-chapter="os-2"', chapter)
        self.assertIn('<h2 id="s1" tabindex="-1">1 顺序执行', render(chapter))
        for uri in [
            'courses/operating-systems/exam/02.md',
            'courses/operating-systems/learn/index.md',
            'courses/operating-systems/chapter-2.md',
            'courses/unknown/chapter-02.md',
            'reference/glossary.md',
        ]:
            with self.subTest(uri=uri):
                result = content.on_page_markdown(source, markdown_page(uri), {}, [])
                self.assertNotIn('tabindex', result)

    def test_all_real_chapter_section_headings_are_covered(self):
        chapters = sorted((ROOT / 'docs/courses').glob('*/chapter-*.md'))
        self.assertGreater(len(chapters), 0)
        total = 0
        for chapter in chapters:
            with self.subTest(chapter=chapter.name):
                source = chapter.read_text(encoding='utf-8')
                expected = len(re.findall(r'^## \d+ [^\n]+ \{#s\d+\}$', source, re.M))
                self.assertGreater(expected, 0)
                result = content.focus_section_headings(source)
                self.assertEqual(result.count(' tabindex="-1"}'), expected)
                self.assertEqual(result.replace(' tabindex="-1"}', '}'), source)
                total += expected
        self.assertEqual(total, len(re.findall(r'^## \d+ [^\n]+ \{#s\d+\}$',
                                               ''.join(path.read_text(encoding='utf-8') for path in chapters), re.M)))


if __name__ == '__main__':
    unittest.main()
