
const $ = id => document.getElementById(id);

let list = [];
let filter = 'all';

const root = document.getElementById('templates');

async function thumb(t) {
    return await renderLayout(t, {}, 55);
}

async function load() {
    list = await DB.all();
    await render();
}

async function render() {
    root.innerHTML = '';

    const filtered = list.filter(t =>
        filter === 'all' || t.format === filter
    );

    $('empty').hidden = list.length > 0;

    for (const t of filtered) {
        const card = document.createElement('article');
        card.className = 'templatecard';

        const wrap = document.createElement('div');
        wrap.className = 'thumb';

        const preview = await thumb(t);

        wrap.appendChild(preview);

        const h = document.createElement('h3');
        h.textContent = t.name;

        const sm = document.createElement('small');

        sm.textContent =
            `${t.width} × ${t.height} in · ` +
            `${(t.elements || []).filter(e => e.type === 'frame').length} photo frames`;

        const start = document.createElement('button');
        start.textContent = 'Start session →';

        start.onclick = () => {
            sessionStorage.setItem('booth-template', t.id);
            location.href = 'capture.html';
        };

        const edit = document.createElement('a');
        edit.className = 'button';
        edit.textContent = 'Edit';
        edit.href = 'designer.html?edit=' + encodeURIComponent(t.id);

        const dup = document.createElement('button');
        dup.className = 'secondary';
        dup.textContent = 'Duplicate';

        dup.onclick = async () => {
            const copy = JSON.parse(JSON.stringify(t));

            copy.id = uid();
            copy.name += ' Copy';
            copy.updated = Date.now();

            await DB.put(copy);
            await load();
        };

        const del = document.createElement('button');
        del.className = 'secondary';
        del.textContent = 'Delete';

        del.onclick = async () => {
            if (confirm('Delete this template?')) {
                await DB.del(t.id);
                await load();
            }
        };

        card.append(
            wrap,
            h,
            sm,
            start,
            edit,
            dup,
            del
        );

        root.appendChild(card);
    }
}

document.querySelectorAll('[data-filter]').forEach(b => {
    b.onclick = () => {
        filter = b.dataset.filter;
        render();
    };
});

load();
