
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

const MIN_SIZE = 1;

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

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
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

/* =====================================================
   DRAW CANVAS
===================================================== */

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

        n.style.position = 'absolute';
        n.style.left = a.x + '%';
        n.style.top = a.y + '%';
        n.style.width = a.w + '%';
        n.style.height = a.h + '%';
        n.style.boxSizing = 'border-box';
        n.style.transformOrigin = 'center center';
        n.style.transform = `rotate(${Number(a.rotation) || 0}deg)`;
        n.style.display = 'flex';
        n.style.alignItems = a.type === 'text' ? 'flex-start' : 'center';
        n.style.justifyContent = a.type === 'text' ? 'flex-start' : 'center';
        n.style.padding = '0';
        margin = '0';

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
            n.style.margin = '0';
            n.style.padding = '0';
            n.style.textAlign = 'left';
            n.style.transformOrigin = 'top left';

            const mc = document.createElement('canvas');
            const ctx = mc.getContext('2d');

            ctx.font = `${a.weight} ${fontSize}px "${a.font}"`;

            const textWidth = ctx.measureText(a.text || '').width;
            const availableWidth = cv.clientWidth * a.w / 100;

            const fitScale = textWidth > availableWidth && textWidth > 0
                ? availableWidth / textWidth
                : 1;

            n.style.transform =
            `rotate(${Number(a.rotation) || 0}deg) ` +
            `scale(${fitScale * (a.flipH ? -1 : 1)}, ${a.flipV ? -1 : 1})`;
        }

        else if (a.type === 'image') {
            n.style.backgroundImage = `url("${a.src}")`;
            n.style.backgroundPosition = 'center';
            n.style.backgroundRepeat = 'no-repeat';
            n.style.backgroundSize = 'contain';
        }

        // Add editing handles to the selected element.
        if (a.id === sel) {
            addTransformHandles(n);
        }

        cv.appendChild(n);
    });

    renderLayers();
}

/* =====================================================
   TRANSFORM HANDLES
===================================================== */

function addTransformHandles(node) {
    const handleStyle = `
        position:absolute;
        width:12px;
        height:12px;
        background:#818cf8;
        border:2px solid white;
        border-radius:3px;
        box-sizing:border-box;
        z-index:20;
        pointer-events:auto;
        touch-action:none;
    `;

    const positions = {
        nw: 'left:-7px;top:-7px;cursor:nwse-resize;',
        ne: 'right:-7px;top:-7px;cursor:nesw-resize;',
        sw: 'left:-7px;bottom:-7px;cursor:nesw-resize;',
        se: 'right:-7px;bottom:-7px;cursor:nwse-resize;'
    };

    Object.entries(positions).forEach(([name, position]) => {
        const handle = document.createElement('div');

        handle.className = 'resize-handle';
        handle.dataset.handle = name;
        handle.style.cssText = handleStyle + position;

        node.appendChild(handle);
    });

    // Rotation stem.
    const stem = document.createElement('div');

    stem.style.cssText = `
        position:absolute;
        left:50%;
        top:-27px;
        width:2px;
        height:20px;
        background:#818cf8;
        transform:translateX(-50%);
        pointer-events:none;
        z-index:19;
    `;

    node.appendChild(stem);

    // Rotation handle.
    const rotate = document.createElement('div');

    rotate.className = 'rotate-handle';
    rotate.dataset.handle = 'rotate';

    rotate.innerHTML = '↻';

    rotate.style.cssText = `
        position:absolute;
        left:50%;
        top:-39px;
        transform:translateX(-50%);
        width:22px;
        height:22px;
        border-radius:50%;
        background:#4f46e5;
        color:white;
        border:2px solid white;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:15px;
        font-weight:bold;
        cursor:grab;
        z-index:25;
        pointer-events:auto;
        touch-action:none;
        box-shadow:0 1px 5px rgba(0,0,0,.25);
    `;

    node.appendChild(rotate);
}

/* =====================================================
   LAYERS
===================================================== */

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

/* =====================================================
   POINTER INTERACTION
   Move / Resize / Rotate
===================================================== */

cv.onpointerdown = e => {
    const node = e.target.closest('.el');

    if (!node) {
        sel = null;
        sync();
        draw();
        return;
    }

    const a = d.elements.find(x => x.id === node.dataset.id);

    if (!a) return;

    e.preventDefault();

    sel = a.id;

    const handle = e.target.dataset.handle || 'move';
    const rect = cv.getBoundingClientRect();

    const centerX = rect.left + (a.x + a.w / 2) / 100 * rect.width;
    const centerY = rect.top + (a.y + a.h / 2) / 100 * rect.height;

    const startAngle = Math.atan2(
        e.clientY - centerY,
        e.clientX - centerX
    ) * 180 / Math.PI;

    drag = {
        id: a.id,
        type: handle,
        startX: e.clientX,
        startY: e.clientY,

        originalX: a.x,
        originalY: a.y,
        originalW: a.w,
        originalH: a.h,
        originalRotation: Number(a.rotation) || 0,

        centerX,
        centerY,
        startAngle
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

    const dx = (e.clientX - drag.startX) / rect.width * 100;
    const dy = (e.clientY - drag.startY) / rect.height * 100;

    /* ---------------------------------------------
       MOVE
    --------------------------------------------- */

    if (drag.type === 'move') {
        a.x = clamp(
            drag.originalX + dx,
            0,
            100 - a.w
        );

        a.y = clamp(
            drag.originalY + dy,
            0,
            100 - a.h
        );
    }

    /* ---------------------------------------------
       ROTATE
    --------------------------------------------- */

    else if (drag.type === 'rotate') {
        const currentAngle = Math.atan2(
            e.clientY - drag.centerY,
            e.clientX - drag.centerX
        ) * 180 / Math.PI;

        let difference = currentAngle - drag.startAngle;

        // Keep rotation continuous while crossing -180/180.
        if (difference > 180) difference -= 360;
        if (difference < -180) difference += 360;

        a.rotation = Math.round(
            drag.originalRotation + difference
        );
    }

    /* ---------------------------------------------
       RESIZE
    --------------------------------------------- */

    else {
        // Convert pointer movement into the element's
        // unrotated coordinate space.
        const angle = (Number(a.rotation) || 0) * Math.PI / 180;

        const localDX = dx * Math.cos(angle) + dy * Math.sin(angle);
        const localDY = -dx * Math.sin(angle) + dy * Math.cos(angle);

        let x = drag.originalX;
        let y = drag.originalY;
        let w = drag.originalW;
        let h = drag.originalH;

        if (drag.type.includes('e')) {
            w = drag.originalW + localDX;
        }

        if (drag.type.includes('w')) {
            w = drag.originalW - localDX;
            x = drag.originalX + localDX;
        }

        if (drag.type.includes('s')) {
            h = drag.originalH + localDY;
        }

        if (drag.type.includes('n')) {
            h = drag.originalH - localDY;
            y = drag.originalY + localDY;
        }

        // Keep dimensions within the canvas.
        w = Math.max(MIN_SIZE, w);
        h = Math.max(MIN_SIZE, h);

        x = clamp(x, 0, 100 - w);
        y = clamp(y, 0, 100 - h);

        a.x = x;
        a.y = y;
        a.w = w;
        a.h = h;
    }

    sync();
    draw();
};

function stopDrag() {
    drag = null;
}

cv.onpointerup = stopDrag;
cv.onpointercancel = stopDrag;
cv.onlostpointercapture = stopDrag;

/* =====================================================
   PROPERTY SIDEBAR
===================================================== */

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

    a.w = clamp(Number($('w').value) || 1, MIN_SIZE, 100);
    a.h = clamp(Number($('h').value) || 1, MIN_SIZE, 100);

    a.x = clamp(Number($('x').value) || 0, 0, 100 - a.w);
    a.y = clamp(Number($('y').value) || 0, 0, 100 - a.h);

    sync();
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

/* =====================================================
   ROTATION BUTTONS
===================================================== */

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

/* =====================================================
   ADD ELEMENTS
===================================================== */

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

/* =====================================================
   FORMAT
===================================================== */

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

/* =====================================================
   BACKGROUND
===================================================== */

$('bg').oninput = () => {
    d.bg = $('bg').value;
    draw();
};

$('background').onchange = async e => {
    if (!e.target.files[0]) return;

    d.background = await fileData(e.target.files[0]);

    draw();
};

/* =====================================================
   LOGO / IMAGE
===================================================== */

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

/* =====================================================
   PRESETS
===================================================== */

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

/* =====================================================
   SAVE TEMPLATE
===================================================== */

$('save').onclick = async () => {
    d.name = $('name').value.trim() || 'Untitled';
    d.updated = Date.now();

    if (!d.id) d.id = uid();

    // Save dimensions, positions, rotation, and flip settings.
    const saved = JSON.parse(JSON.stringify(d));

    await DB.put(saved);

    toast('Template saved!');
};

/* =====================================================
   LOAD TEMPLATE / INITIALIZE
===================================================== */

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
