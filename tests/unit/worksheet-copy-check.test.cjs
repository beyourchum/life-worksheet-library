const assert = require('node:assert/strict');
const { worksheetCopyIssues } = require('../../scripts/check/rules/worksheet-copy-check.cjs');

for (const html of [
  '<h3>看完<em>AI</em>的分析後</h3>',
  '<label><input type="checkbox"><span>AI科技</span></label>',
  '<p>請聽podcast</p>',
  '<p class="example-note">例如：和AI討論</p>',
  '<h2>原<span>稿</span>範例：把資本換成低成本行動</h2>',
]) assert.ok(worksheetCopyIssues(html).length, html);
assert.deepEqual(worksheetCopyIssues(
  '<main><!-- 原稿 --><h2>範例：把資本換成低成本行動</h2><p>看完 <em>AI</em> 的分析後</p>' +
  '<label><input value="AI科技">AI 科技</label><p>聽&nbsp;podcast</p>' +
  '<p>來源：EP10〈避免NG行為〉</p></main>'
), []);
