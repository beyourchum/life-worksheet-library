const assert = require('node:assert/strict');
const { mobileHeadingIssues, answerPlaceholderIssues } = require('../../scripts/check/rules/mobile-heading-check.cjs');
const { mobileHeadingWidths } = require('../../config/quality-policy.json');

async function testMobileHeading(page) {
  const original = page.viewportSize();
  await page.setContent(`<main><h1>練習<br><em>說明</em><small>書</small></h1>
    <input readonly placeholder="完成後自動加總"><textarea id="note" placeholder="例如：看書"></textarea>
    <input id="task" placeholder="寫下任務"></main>`);
  assert.deepEqual(await mobileHeadingIssues(page, mobileHeadingWidths), []);
  assert.deepEqual((await answerPlaceholderIssues(page)).map(item => item.id), ['note', 'task']);
  await page.addStyleTag({ content: 'h1 { line-height: .8; }' });
  for (const tail of ['書', '？']) {
    await page.locator('h1').evaluate((title, last) => { title.innerHTML = '說明<br><em>' + last + '</em>'; }, tail);
    const issues = await mobileHeadingIssues(page, mobileHeadingWidths);
    assert.deepEqual(issues.map(issue => issue.width), mobileHeadingWidths);
    assert(issues.every(issue => issue.lines.at(-1) === tail));
  }
  assert.deepEqual(page.viewportSize(), original);
}

module.exports = { testMobileHeading };
