import { DEFAULT_TOKEN_MAP, TOKEN_TYPES, highlightableWords } from './tokens.js';

/**
 * Color the words of `elements` in place by part of speech, without changing the DOM.
 * Fill one CSS custom highlight per token type, styled by `::highlight(natural-syntax-TYPE)`
 * as in `highlight.css`, replacing those of the previous call.
 * Tag each element separately, so pass paragraphs rather than a whole page.
 * An element whose text changes meanwhile gets no color; call again after edits.
 * `map` maps tags to `{type}`; tags without an entry get no color.
 * Return `{ok: true, value: n_words_highlighted}` or `{ok: false, error}`.
 */
export async function highlight(elements, model, map = DEFAULT_TOKEN_MAP) {
    if (!globalThis.CSS?.highlights) return { ok: false, error: 'This browser lacks the CSS Custom Highlight API.' };
    const type2ranges = Object.fromEntries(TOKEN_TYPES.map(type => [type, []]));
    let n_words = 0;
    for (const element of elements) {
        const text = element.textContent;
        const result = await model.predict(text);
        if (!result.ok) return result;
        if (element.textContent !== text) continue;
        const words = highlightableWords(result.value, map);
        const ranges = wordRanges(element, words);
        words.forEach(({ tag }, i) => type2ranges[map[tag].type].push(ranges[i]));
        n_words += words.length;
    }
    for (const [type, ranges] of Object.entries(type2ranges)) CSS.highlights.set(`natural-syntax-${type}`, new Highlight(...ranges));
    return { ok: true, value: n_words };
}

/** DOM ranges of ordered `words`, whose code-point offsets index the text of `element`. */
function wordRanges(element, words) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const chars = [];
    while (walker.nextNode()) {
        const node = walker.currentNode;
        for (let i = 0; i < node.length; i++) chars.push([node, i]);
    }
    const unitOffsets = [];
    let i_unit = 0;
    for (const char of element.textContent) {
        unitOffsets.push(i_unit);
        i_unit += char.length;
    }
    unitOffsets.push(i_unit);
    return words.map(({ offset_begin, offset_end }) => {
        const [lastNode, i_last] = chars[unitOffsets[offset_end] - 1];
        const range = new Range();
        range.setStart(...chars[unitOffsets[offset_begin]]);
        range.setEnd(lastNode, i_last + 1);
        return range;
    });
}
