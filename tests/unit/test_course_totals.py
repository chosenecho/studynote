"""Run the count checker against isolated course files, including stale totals."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
CHECK = Path('tools/checks/counts.py')
SUMMARY = '两章共 2 个讲解小节、2 道练习，随堂自测另提供每章 4 道。'


class CourseTotalsTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / CHECK.parent).mkdir(parents=True)
        shutil.copyfile(ROOT / CHECK, self.root / CHECK)
        (self.root / 'config').mkdir()
        (self.root / 'config/courses.json').write_text(
            '[{"slug":"demo","chapters":2}]', encoding='utf-8')
        self.course = self.root / 'docs/courses/demo'
        (self.course / 'exam').mkdir(parents=True)
        (self.course / 'learn').mkdir()
        cards = []
        for n in ('01', '02'):
            self.write(f'chapter-{n}.md', '## 1 示例 {#s1}\n\n## 练习\n\n**1. 提问**\n')
            self.write(f'exam/{n}.md', '## 必背名词\n## 必背清单\n**第 1 节**\n1. 条目\n'
                       '## 必背数字与公式\n## 默写自测\n1. 甲\n2. 乙\n')
            cards.append(f'**[第 {n} 章]({n}.md)**\n\n必背 1 条 · 默写 2 题')
        self.write('exam/index.md', '\n\n'.join(cards))

    def write(self, name, content):
        (self.course / name).write_text(content, encoding='utf-8')

    def check(self, intro=SUMMARY, expected=0):
        self.write('index.md', intro)
        result = subprocess.run([sys.executable, '-X', 'utf8', CHECK], cwd=self.root,
                                capture_output=True, encoding='utf-8')
        self.assertFalse(result.stderr, result.stderr)
        self.assertEqual(result.returncode, expected, result.stdout)
        return result.stdout

    def test_matching_summary(self):
        self.check()

    def test_no_summary_required(self):
        self.check('从学习导航开始。')

    def test_stale_sections_only(self):
        output = self.check('3个讲解小节，2道练习', expected=1)
        self.assertIn('3 个讲解小节, chapters have 2', output)
        self.assertNotIn('道练习', output)

    def test_stale_exercises_only(self):
        output = self.check('2 个讲解小节、3 道练习', expected=1)
        self.assertIn('3 道练习, chapters have 2', output)
        self.assertNotIn('个讲解小节', output)

    def test_memo_questions_do_not_count(self):
        self.assertIn('6 道练习, chapters have 2', self.check('2 个讲解小节、6 道练习', expected=1))

    def test_one_chapter_and_its_card_change_but_course_total_is_stale(self):
        with (self.course / 'chapter-01.md').open('a', encoding='utf-8') as chapter:
            chapter.write('\n**2. 新问题**\n')
        self.write('learn/index.md', '**[第一章](../chapter-01.md)**\n\n2 道练习\n\n'
                   '**[第二章](../chapter-02.md)**\n\n1 道练习\n')
        self.assertIn('2 道练习, chapters have 3', self.check(expected=1))

    def test_numbered_text_outside_practice_does_not_count(self):
        with (self.course / 'chapter-02.md').open('a', encoding='utf-8') as chapter:
            chapter.write('\n## 延伸阅读\n\n**1. 参考资料**\n')
        self.check()

    def test_existing_multimedia_summary_is_recognised(self):
        intro = (ROOT / 'docs/courses/multimedia-technology/index.md').read_text(encoding='utf-8')
        self.assertIn('demo/index:', self.check(intro, expected=1))


if __name__ == '__main__':
    unittest.main()
