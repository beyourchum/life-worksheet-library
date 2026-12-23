async function answerPlaceholderIssues(page) {
  return page.locator('main input[placeholder], main textarea[placeholder]').evaluateAll(fields =>
    fields.filter(field => !field.readOnly && field.placeholder.trim())
      .map(field => ({ id: field.id, placeholder: field.placeholder })));
}

async function mobileHeadingIssues(page, widths) {
  if (!widths?.length) throw new Error('缺少手機主標驗收寬度');
  const original = page.viewportSize();
  const issues = [];
  try {
    for (const width of widths) {
      await page.setViewportSize({ ...original, width });
      const lines = await page.locator('main h1').evaluate(async title => {
        // 先觸發新寬度的排版，等實際字型套用後再量測各字的位置。
        title.getBoundingClientRect();
        await document.fonts.ready;
        const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' });
        const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
        const rows = [];
        while (walker.nextNode()) {
          const node = walker.currentNode;
          for (const { index, segment } of segmenter.segment(node.data)) {
            if (!segment.trim()) continue;
            range.setStart(node, index);
            range.setEnd(node, index + segment.length);
            const { top, bottom, width } = range.getBoundingClientRect();
            if (!width) continue;
            // 字框可能高於行距而跨行重疊。以行高限制比較區域，再依中心所在行分群。
            const row = rows.at(-1);
            const center = (top + bottom) / 2;
            if (row && Math.abs(center - row.center) < (lineHeight || bottom - top) / 2) {
              row.characters.push(segment);
            } else rows.push({ center, characters: [segment] });
          }
        }
        return rows.map(row => row.characters);
      });
      if (!lines.length || (lines.length > 1 && lines.at(-1).length === 1))
        issues.push({ width, lines: lines.map(line => line.join('')) });
    }
  } finally { await page.setViewportSize(original); }
  return issues;
}

module.exports = { mobileHeadingIssues, answerPlaceholderIssues };
