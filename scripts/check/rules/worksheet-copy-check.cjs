const { displayHeading } = require('./worksheet-heading-check.cjs');

function worksheetCopyIssues(html) {
  const body = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
  // 保留句中強調與備援字型兩側的實際間距，分開不同題目和欄位。
  const visible = body.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const lines = visible.split(/<\/?(?:article|aside|header|footer|div|p|li|h[1-6]|td|th|label|button|input|textarea|br|option|blockquote)\b[^>]*>/i);
  const issues = new Set();
  // 內文可能在解釋原稿的指示。編輯用語僅檢查標題與範例標籤。
  const editorial = /原稿|底稿|修訂稿/;
  for (const [, heading] of visible.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
    const title = displayHeading(heading);
    if (editorial.test(title)) issues.add('移除學生版中的編輯用語：' + title);
  }
  for (const line of lines) {
    const text = displayHeading(line);
    if (!text || /^來源(?:影片)?[：:]/.test(text)) continue;
    if (/^(?:原稿|底稿|修訂稿)範例[：:]/.test(text))
      issues.add('移除學生版中的編輯用語：' + text.slice(0, 60));
    for (const match of text.matchAll(/\p{Script=Han}[A-Za-z]+|[A-Za-z]+\p{Script=Han}/gu))
      issues.add('中英文之間需要空格：' + text.slice(Math.max(0, match.index - 10), match.index + match[0].length + 10));
  }
  return [...issues];
}

module.exports = { worksheetCopyIssues };
