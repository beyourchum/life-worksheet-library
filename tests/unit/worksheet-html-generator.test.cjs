const assert = require('node:assert/strict');
const { renderWorksheet } = require('../../scripts/generate/worksheet-html.cjs');

const item = {
  ep: 'EP1', title: '測試學習單', category: '測試分類',
  worksheetUrl: 'worksheets/EP1/', videoUrl: 'https://youtu.be/abcdefghijk'
};
const source = {
  version: 1,
  ep: 'EP1',
  videoTitle: '測試影片',
  hero: { kicker: '測試引言', titleHtml: '測試<em>學習單</em>', question: '我可以怎麼測試？' },
  layoutVariants: ['wide-other-input'],
  useComponents: true,
  pages: [
    { bodyHtml: '<p><strong>學習目標：</strong>完成測試。</p>', footer: '第一頁' },
    { bodyHtml: '<p>特殊題型元件</p>', footer: '第二頁' }
  ]
};
const html = renderWorksheet(source, item, ['wide-other-input']);
for (const addition of [
  { pages: [{ bodyHtml: '<p>沒有相關經驗時，可以使用假設案例。</p>', footer: '第一頁' }] },
  { contentSyncHtml: ['<p>沒有相關經驗時，可以使用假設案例。</p>'] },
  { textReplacements: [{ page: 0, from: '完成測試。', to: '可用假設案例作答。' }] },
]) assert.throws(() => renderWorksheet({ ...source, ...addition }, item, ['wide-other-input']), /替代自身經驗提示/);
const combinedPrompt = {
  ...source,
  pages: [{ bodyHtml: '<p>沒有相關經驗時，可以使用範例。</p>', footer: '第一頁' }],
  textReplacements: [{ page: 0, from: '範例', to: '假設案例' }],
};
assert.throws(() => renderWorksheet(combinedPrompt, item, ['wide-other-input']), /產生後經驗提示不通過/);
assert(renderWorksheet({ ...source, fallbackGlyphs: ['假'], pages: [{ bodyHtml: '<p>這是假設檢驗的知識判斷題。</p>', footer: '第一頁' }] }, item, ['wide-other-input']).includes('glyph-system-fallback'));
const oldEp19 = require('node:fs').readFileSync(require('node:path').join(__dirname, '../fixtures/ep19-inline-answer.html'), 'utf8');
const ep19Source = JSON.parse(require('node:fs').readFileSync('worksheet-sources/EP19.json', 'utf8'));
const ep19Item = JSON.parse(require('node:fs').readFileSync('catalog/worksheets.json', 'utf8')).find(entry => entry.ep === 'EP19');
const layoutVariants = JSON.parse(require('node:fs').readFileSync('config/worksheet-layouts.json', 'utf8')).variants;
assert.doesNotThrow(() => renderWorksheet(ep19Source, ep19Item, layoutVariants));
const ep19Regression = structuredClone(ep19Source);
ep19Regression.pages[3].bodyHtml = oldEp19;
assert.throws(() => renderWorksheet(ep19Regression, ep19Item, layoutVariants), /EP19[\s\S]*pages\[3\]\.bodyHtml[\s\S]*ep19-w4-cycle-minutes[\s\S]*容器樣式/);
assert.throws(() => renderWorksheet({ ...source, pages: [{ bodyHtml: oldEp19, footer: 'x' }] }, item, ['wide-other-input']), /EP1[\s\S]*pages\[0\]\.bodyHtml[\s\S]*ep19-w4-cycle-minutes[\s\S]*容器樣式/);
for (const addition of [
  { textReplacements: [{ page: 0, from: '完成測試。', to: '<input class="inline-answer" id="replacement-bad">' }] },
  { contentSyncHtml: ['<input class="inline-answer" id="sync-bad">'] },
]) assert.throws(() => renderWorksheet({ ...source, ...addition }, item, ['wide-other-input']), /EP1[\s\S]*套用 textReplacements／contentSyncHtml 後欄位樣式錯誤[\s\S]*容器樣式/);
assert(html.includes('<title>EP1｜測試學習單</title>'));
assert.throws(() => renderWorksheet({ ...source, hero: { ...source.hero, titleHtml: '舊主標' } }, item, ['wide-other-input']), /hero.titleHtml 文字與 catalog/);
assert.throws(() => renderWorksheet({ ...source, hero: { ...source.hero, kicker: '測試 分類' } }, item, ['wide-other-input']), /hero.kicker 不可重複/);
const aiItem = { ...item, title: '測試 AI 提問' };
assert.throws(() => renderWorksheet({ ...source, hero: { ...source.hero, titleHtml: '測試<em>AI 提問</em>' } }, aiItem, ['wide-other-input']), /中英文間距/);
assert.doesNotThrow(() => renderWorksheet({ ...source, hero: { ...source.hero, titleHtml: '測試 <em>AI 提問</em>' } }, aiItem, ['wide-other-input']));
const escapedTitle = renderWorksheet({ ...source, hero: { ...source.hero, titleHtml: '測試<em> &amp; &#x63d0;醒</em>' } }, { ...item, title: '測試 & 提醒' }, ['wide-other-input']);
assert(escapedTitle.includes('<title>EP1｜測試 &amp; 提醒</title>'));
assert(html.includes('data-layout-variant="wide-other-input"'));
assert(renderWorksheet({ ...source, calculator: { name: 'planning-buffer', layout: true } }, item, ['wide-other-input']).includes('data-calculator="planning-buffer" data-calculator-layout'));
assert(renderWorksheet({ ...source, calculator: { name: 'heart-rate' } }, item, ['wide-other-input']).includes('data-calculator="heart-rate"'));
assert.throws(() => renderWorksheet({ ...source, calculator: { name: 'unknown' } }, item, ['wide-other-input']), /calculator.name/);
assert.throws(() => renderWorksheet({ ...source, calculator: { name: 'heart-rate', layout: 'yes' } }, item, ['wide-other-input']), /calculator.layout/);
assert.throws(() => renderWorksheet({ ...source, useComponents: false, calculator: { name: 'heart-rate' } }, item, ['wide-other-input']), /useComponents/);
assert(html.includes('01 / 02') && html.includes('02 / 02'));
assert(html.includes('https://www.youtube.com/embed/abcdefghijk'));
assert.equal((html.match(/class="worksheet-hero"/g) || []).length, 1);
assert.throws(() => renderWorksheet({ ...source, layoutVariants: ['unknown'] }, item, ['wide-other-input']), /未登錄/);
assert.throws(() => renderWorksheet({ ...source, pages: [{ bodyHtml: '<style>p{}</style>', footer: 'x' }] }, item, ['wide-other-input']), /不得包含/);
assert.throws(() => renderWorksheet({ ...source, hero: { ...source.hero, titleHtml: '<script>錯誤</script>' } }, item, ['wide-other-input']), /只允許/);
const noVideo = { ...item, videoUrl: '' };
const approved = [{ ep: item.ep, reason: '本篇無影片', approvalReference: '測試用核准紀錄' }];
assert.throws(() => renderWorksheet(source, noVideo, ['wide-other-input']), /缺少影片連結/);
assert.throws(() => renderWorksheet(source, noVideo, ['wide-other-input'], [{ ...approved[0], approvalReference: '' }]), /核准依據/);
assert.throws(() => renderWorksheet(source, noVideo, ['wide-other-input'], [{ ...approved[0], ep: 'EP999' }]), /缺少影片連結/);
assert.throws(() => renderWorksheet(source, item, ['wide-other-input'], approved), /已有影片/);
const withoutVideo = renderWorksheet({ ...source, videoTitle: '' }, noVideo, ['wide-other-input'], approved);
assert(!withoutVideo.includes('class="video-embed"') && !withoutVideo.includes('<iframe'));
assert(withoutVideo.includes('<h1>測試<em>學習單</em></h1>') && withoutVideo.includes('學習目標'));
assert.throws(() => renderWorksheet(source, { ...item, videoUrl: 'https://example.invalid/watch?v=abcdefghijk' }, ['wide-other-input']), /YouTube HTTPS/);
const section = '<div class="section-heading"><span class="section-number">01</span><h2>整理情境</h2></div><p>每週一、兩次</p>';
const sectionSource = { ...source, pages: [{ bodyHtml: section, footer: '第一頁' }] };
assert(renderWorksheet(sectionSource, item, ['wide-other-input']).includes(section));
for (const title of ['一、整理情境', '二、整理情境', '（一）整理情境']) {
  assert.throws(() => renderWorksheet({ ...sectionSource, pages: [{ bodyHtml: section.replace('整理情境', title), footer: '第一頁' }] }, item, ['wide-other-input']), /EP1[\s\S]*pages\[0\]\.bodyHtml 標題含序數/);
}
assert.throws(() => renderWorksheet({ ...sectionSource, contentSyncHtml: ['<h2>一、補充</h2>'] }, item, ['wide-other-input']), /套用 textReplacements／contentSyncHtml 後標題含序數/);
assert.throws(() => renderWorksheet({ ...sectionSource, textReplacements: [{ page: 0, from: '整理情境', to: '一、整理情境' }] }, item, ['wide-other-input']), /套用 textReplacements／contentSyncHtml 後標題含序數/);
const ai = '<aside class="closing prompt-intro"><span class="closing-mark">→</span><h2>AI 幫幫忙</h2><p>將前文作答整理成下一步。</p></aside><aside class="prompt-quote"><div class="prompt-copy-text" data-prompt-text><p>請依我的作答提出一個行動。</p></div><button type="button" data-prompt-copy>複製提示詞</button></aside>';
const aiSource = {...source, pages:[{bodyHtml:ai,footer:'第一頁'}]};
assert(renderWorksheet(aiSource,item,['wide-other-input']).includes(ai));
for (const invalid of [
  ai.replace('<h2>AI 幫幫忙</h2>',''),
  ai.replace('<p>將前文','<p>AI 幫幫忙：將前文'),
  ai.replace('prompt-quote">','prompt-quote"><h3>切片</h3><h3>抽象任務</h3>'),
]) assert.throws(()=>renderWorksheet({...aiSource,pages:[{bodyHtml:invalid,footer:'第一頁'}]},item,['wide-other-input']),/AI 區結構錯誤/);
