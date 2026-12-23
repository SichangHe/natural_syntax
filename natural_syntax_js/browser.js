import { createPOSModel } from './index.js';
import { highlight } from './highlight.js';

const text = document.querySelector('#text');
const status = document.querySelector('#status');
const LEGEND_TYPES = ['parameter', 'property', 'function', 'type', 'enumMember', 'keyword', 'number', 'string'];
let [busy, stale] = [true, false];

/** Color the latest text; edits made while tagging cause one more pass. */
async function refresh() {
    if (busy) { stale = true; return; }
    busy = true;
    do {
        stale = false;
        const result = await highlight([text], loaded.value);
        document.querySelectorAll('#legend span').forEach((span, i) => {
            const range = new Range();
            range.selectNodeContents(span);
            CSS.highlights?.get(`natural-syntax-${LEGEND_TYPES[i]}`)?.add(range);
        });
        status.textContent = result.ok ? `${result.value} words colored` : result.error;
    } while (stale);
    busy = false;
}

text.addEventListener('input', refresh);
const loaded = await createPOSModel();
busy = false;
if (loaded.ok) await refresh();
else status.textContent = loaded.error;
