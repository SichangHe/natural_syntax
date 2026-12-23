import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    page.on('console', message => { if (message.type() === 'error') console.error(message.text()); });
    await page.goto(`${server.resolvedUrls.local[0]}browser.html`);
    const colored = n_words => page.waitForFunction(n => document.querySelector('#status').textContent === `${n} words colored`,
        n_words, { timeout: 20_000 });
    /** Text of `#text` colored as each token type. */
    const type2words = () => page.evaluate(() => Object.fromEntries([...CSS.highlights].map(([name, ranges]) =>
        [name.replace('natural-syntax-', ''), [...ranges].filter(range => document.querySelector('#text').contains(range.startContainer)).map(String)])));
    await page.waitForFunction(() => !document.querySelector('#status').textContent.startsWith('Loading'), null, { timeout: 60_000 });
    await colored(31);
    const text = page.locator('#text');
    await text.fill('The quick brown fox jumps over the lazy dog.');
    await colored(9);
    let words = await type2words();
    assert.deepEqual(words.type, ['quick', 'brown', 'lazy']);
    assert.deepEqual(words.string, ['The', 'the']);
    await text.fill('');
    await colored(0);
    await text.pressSequentially('😀 Dogs run.\nThey bark.');
    await page.waitForFunction(() => [...CSS.highlights.get('natural-syntax-property')].some(range => `${range}` === 'They'));
    words = await type2words();
    assert.ok(words.parameter.includes('Dogs') && Object.values(words).flat().includes('bark'));
    await text.fill('The dog runs. '.repeat(160));
    await colored(480);
    // A word split across nodes is one range, and markup stays untouched.
    const html = 'The <b>qu</b>ick <i>dog</i> runs.';
    await text.evaluate((element, html) => { element.innerHTML = html; element.dispatchEvent(new Event('input')); }, html);
    await colored(4);
    assert.deepEqual((await type2words()).type, ['quick']);
    assert.equal(await text.innerHTML(), html);
} finally {
    await browser?.close();
    await server.close();
}
