
const $ = id => document.getElementById(id);
const cv = $('canvas');

let d = {
    id: null,
    name: 'My Photo Strip',
    format: '2x6',
    width: 2,
    height: 6,
    bg: '#fffaf4',
    background: null,
    elements: []
};

let sel = null;
let drag = null;

function el(type, o = {}) {
    return {
        id: uid(),
        type,
        x: 10,
        y: 10,
        w: 80,
        h: type === 'frame' ? 20 : 8,
        text: type === 'frame' ? 'PHOTO FRAME' : 'Your text',
        font: 'Manrope',
        size: 24,
        weight: 700,
        color: '#272321',
        rotation: 0,
        flipH: false,
        flipV: false,
        src: null,
        ...o
    };
}

function getSelected() {
    return d.elements.find(a => a.id === sel);
}

function sizeCanvas() {
    let h = 600;
    let w = h * d.width / d.height;

    if (w > 390) {
        w = 390;
        h = w * d.height / d.width;
    }

    cv.style.width = w + 'px';
    cv.style.height = h + 'px';

    $('dims').textContent = d.width + ' × ' + d.height + ' in';

    draw();
}

function draw() {
    cv.innerHTML = '';

    cv.style.backgroundColor = d.bg;
    cv.style.backgroundImage = d.background
        ? `url("${d.background}")`
        : 'none';

    d.elements.forEach(a => {
        const n = document.createElement('div');

        n.className =
            'el ' +
            (a.type === 'frame' ? 'frame ' : '') +
            (a.id === sel ? 'sel' : '');

        n.dataset.id = a.id;

        n.style.left = a.x + '%';
        n.style.top = a.y + '%';
        n.style.width = a.w + '%';
        n.style.height = a.h + '%';

        n.style.boxSizing = 'border-box';
        n.style.display = 'flex';
        n.style.alignItems = 'center';
        n.style.justifyContent = 'center';

        if (a.type === 'frame') {
            n.textContent = '＋ PHOTO';
            n.style.background = '#eee8df';
            n.style.border = '1px dashed #aaa';
            n.style.color = '#777';
        }

        else if (a.type === 'text') {
            n.textContent = a.text;

            const fontSize = a.size / 100 * cv.clientWidth;

            n.style.fontFamily = `"${a.font}", sans-serif`;
            n.style.fontSize = fontSize + 'px';
            n.style.fontWeight = a.weight;
            n.style.color = a.color;
            n.style.whiteSpace = 'nowrap';
            n.style.lineHeight = '1';

            const mc = document.createElement('canvas');
            const ctx = mc.getContext('2d');

            ctx.font = `${a.weight} ${fontSize}px "${a.font}"`;

            const textWidth = ctx.measureText(a.text || '').width;
            const availableWidth = cv.clientWidth * a.w / 100;

            const fitScale = textWidth > availableWidth && textWidth > 0
                ? availableWidth / textWidth
                : 1;

            n.style.transformOrigin = 'center center';

            n.style.transform =
                `rotate(${a.rotation || 0}deg) ` +
                `scale(${fitScale * (a.flipH ? -1 : 1)}, ${a.flipV ? -1 : 1})`;

            n.style.color = a.color;
        }

        else if (a.type === 'image') {
            n.style.backgroundImage = `url("${a.src}")`;
            n.style.backgroundPosition = 'center';
            n.style.backgroundRepeat = 'no-repeat';
            n.style.backgroundSize = 'contain';
            n.style.pointerEvents = 'none';
        }

        cv.appendChild(n);
    });

    renderLayers();
}

function renderLayers() {
    $('layers').innerHTML = '';

    d.elements.forEach(a => {
        const b = document.createElement('button');

        b.className = 'layer' + (a.id === sel ? ' active' : '');

        b.textContent =
            a.type === 'frame'
                ? '▣ Photo frame'
                : a.type === 'image'
                    ? '▧ Logo / Image'
                    : 'T ' + a.text;

        b.onclick = () => {
            sel = a.id;
            sync();
            draw();
        };

        $('layers').appendChild(b);
    });
}

// Drag elements using the canvas.
cv.onpointerdown = e => {
    const node = e.target.closest('.el');

    if (!node) return;

    const a = d.elements.find(x => x.id === node.dataset.id);

    if (!a) return;

    e.preventDefault();

    sel = a.id;

    drag = {
        id: a.id,
        startX: e.clientX,
        startY: e.clientY,
        originalX: a.x,
        originalY: a.y
    };

    cv.setPointerCapture(e.pointerId);

    sync();
    draw();
};

cv.onpointermove = e => {
    if (!drag) return;

    const a = getSelected();

    if (!a || a.id !== drag.id) return;

    const rect = cv.getBoundingClientRect();

    a.x = Math.max(
        0,
        Math.min(
            100 - a.w,
            drag.originalX +
                (e.clientX - drag.startX) / rect.width * 100
        )
    );

    a.y = Math.max(
        0,
        Math.min(
            100 - a.h,
            drag.originalY +
                (e.clientY - drag.startY) / rect.height * 100
        )
    );

    const node = cv.querySelector(`[data-id="${a.id}"]`);

    if (node) {
        node.style.left = a.x + '%';
        node.style.top = a.y + '%';
    }

    $('x').value = a.x.toFixed(2);
    $('y').value = a.y.toFixed(2);
};

cv.onpointerup = () => {
    drag = null;
};

cv.onpointercancel = () => {
    drag = null;
};

function sync() {
    const a = getSelected();

    const fields = {
        content: 'text',
        x: 'x',
        y: 'y',
        w: 'w',
        h: 'h',
        font: 'font',
        size: 'size',
        weight: 'weight',
        color: 'color',
        rotation: 'rotation'
    };

    Object.entries(fields).forEach(([id, property]) => {
        $(id).value = a ? (a[property] ?? '') : '';
    });

    $('flipH').checked = a ? !!a.flipH : false;
    $('flipV').checked = a ? !!a.flipV : false;

    const isText = a && a.type === 'text';

    [
        'content',
        'font',
        'size',
        'weight',
        'color',
        'rotation',
        'flipH',
        'flipV',
        'rotateLeft',
        'rotateRight',
        'resetTransform'
    ].forEach(id => {
        $(id).disabled = !isText;
    });

    [
        'x',
        'y',
        'w',
        'h'
    ].forEach(id => {
        $(id).disabled = !a;
    });
}

function update() {
    const a = getSelected();

    if (!a) return;

    if (a.type === 'text') {
        a.text = $('content').value;
        a.font = $('font').value;
        a.size = Math.max(8, Number($('size').value) || 24);
        a.weight = Number($('weight').value) || 700;
        a.color = $('color').value;

        a.rotation = Number($('rotation').value) || 0;
        a.flipH = $('flipH').checked;
        a.flipV = $('flipV').checked;
    }

    a.x = Math.max(0, Math.min(100 - a.w, Number($('x').value) || 0));
    a.y = Math.max(0, Math.min(100 - a.h, Number($('y').value) || 0));
    a.w = Math.max(1, Math.min(100, Number($('w').value) || 1));
    a.h = Math.max(1, Math.min(100, Number($('h').value) || 1));

    draw();
}

[
    'content',
    'x',
    'y',
    'w',
    'h',
    'font',
    'size',
    'weight',
    'color',
    'rotation',
    'flipH',
    'flipV'
].forEach(id => {
    $(id).oninput = update;
    $(id).onchange = update;
});

$('rotateLeft').onclick = () => {
    const a = getSelected();

    if (!a || a.type !== 'text') return;

    a.rotation = (Number(a.rotation || 0) - 90) % 360;

    sync();
    draw();
};

$('rotateRight').onclick = () => {
    const a = getSelected();

    if (!a || a.type !== 'text') return;

    a.rotation = (Number(a.rotation || 0) + 90) % 360;

    sync();
    draw();
};

$('resetTransform').onclick = () => {
    const a = getSelected();

    if (!a || a.type !== 'text') return;

    a.rotation = 0;
    a.flipH = false;
    a.flipV = false;

    sync();
    draw();
};

$('frame').onclick = () => {
    const a = el('frame', {
        y: 8 + d.elements.filter(x => x.type === 'frame').length * 23
    });

    d.elements.push(a);
    sel = a.id;

    sync();
    draw();
};

$('text').onclick = () => {
    const a = el('text', {
        y: 85
    });

    d.elements.push(a);
    sel = a.id;

    sync();
    draw();
};

$('delete').onclick = () => {
    d.elements = d.elements.filter(a => a.id !== sel);
    sel = null;

    sync();
    draw();
};

$('format').onchange = () => {
    d.format = $('format').value;

    $('custom').hidden = d.format !== 'custom';

    const formats = {
        '2x6': [2, 6],
        '4x6': [4, 6],
        square: [6, 6]
    };

    if (formats[d.format]) {
        [d.width, d.height] = formats[d.format];
    } else {
        d.width = Number($('width').value) || 4;
        d.height = Number($('height').value) || 6;
    }

    $('width').value = d.width;
    $('height').value = d.height;

    sizeCanvas();
};

['width', 'height'].forEach(id => {
    $(id).oninput = () => {
        d.width = Math.max(1, Number($('width').value) || 1);
        d.height = Math.max(1, Number($('height').value) || 1);

        sizeCanvas();
    };
});

$('bg').oninput = () => {
    d.bg = $('bg').value;
    draw();
};

$('background').onchange = async e => {
    if (!e.target.files[0]) return;

    d.background = await fileData(e.target.files[0]);

    draw();
};

$('logo').onchange = async e => {
    if (!e.target.files[0]) return;

    const a = el('image', {
        src: await fileData(e.target.files[0]),
        x: 30,
        y: 3,
        w: 40,
        h: 12
    });

    d.elements.push(a);
    sel = a.id;

    sync();
    draw();
};

function preset(p) {
    d.elements = [];

    if (p === 'strip') {
        d.format = '2x6';
        d.width = 2;
        d.height = 6;

        for (let i = 0; i < 3; i++) {
            d.elements.push(
                el('frame', {
                    x: 12,
                    y: 5 + i * 24,
                    w: 76,
                    h: 21
                })
            );
        }

        d.elements.push(
            el('text', {
                x: 8,
                y: 82,
                w: 84,
                text: 'CTRLZi • PHOTOBOOTH',
                size: 15
            })
        );
    }

    if (p === 'collage') {
        d.format = '4x6';
        d.width = 4;
        d.height = 6;

        for (let i = 0; i < 4; i++) {
            d.elements.push(
                el('frame', {
                    x: 7 + i % 2 * 49,
                    y: 7 + Math.floor(i / 2) * 39,
                    w: 43,
                    h: 34
                })
            );
        }

        d.elements.push(
            el('text', {
                x: 7,
                y: 87,
                w: 86,
                text: 'A DAY TO REMEMBER',
                size: 18
            })
        );
    }

    if (p === 'single') {
        d.format = '4x6';
        d.width = 4;
        d.height = 6;

        d.elements.push(
            el('frame', {
                x: 8,
                y: 6,
                w: 84,
                h: 75
            }),
            el('text', {
                x: 8,
                y: 85,
                w: 84,
                text: 'THE GOOD TIMES',
                size: 19
            })
        );
    }

    if (p === 'double') {
        d.format = '4x6';
        d.width = 4;
        d.height = 6;

        d.elements.push(
            el('frame', {
                x: 7,
                y: 7,
                w: 41,
                h: 77
            }),
            el('frame', {
                x: 52,
                y: 7,
                w: 41,
                h: 77
            }),
            el('text', {
                x: 7,
                y: 88,
                w: 86,
                text: 'TOGETHER IS BETTER',
                size: 15
            })
        );
    }

    $('format').value = d.format;
    $('width').value = d.width;
    $('height').value = d.height;

    $('custom').hidden = d.format !== 'custom';

    sel = null;

    sync();
    sizeCanvas();
}

document.querySelectorAll('[data-preset]').forEach(b => {
    b.onclick = () => preset(b.dataset.preset);
});

$('save').onclick = async () => {
    d.name = $('name').value.trim() || 'Untitled';
    d.updated = Date.now();

    if (!d.id) d.id = uid();

    // Store all template settings, including rotation and flips.
    const saved = JSON.parse(JSON.stringify(d));

    await DB.put(saved);

    toast('Template saved!');
};

(async () => {
    const id = new URLSearchParams(location.search).get('edit');

    if (id) {
        const v = await DB.get(id);

        if (v) {
            d = v;

            d.elements = (d.elements || []).map(a => ({
                rotation: 0,
                flipH: false,
                flipV: false,
                ...a
            }));

            $('name').value = d.name;
            $('format').value = d.format;
            $('bg').value = d.bg;
            $('width').value = d.width;
            $('height').value = d.height;
        }
    } else {
        preset('strip');
    }

    $('name').value = d.name;
    $('bg').value = d.bg;
    $('format').value = d.format;
    $('width').value = d.width;
    $('height').value = d.height;

    $('custom').hidden = d.format !== 'custom';

    sync();
    sizeCanvas();
})();
