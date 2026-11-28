
async function image(src) {
    return new Promise(resolve => {
        if (!src) return resolve(null);

        const img = new Image();

        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

async function renderLayout(t, photos = {}, dpi = 300) {
    if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
    }

    const c = document.createElement('canvas');

    c.width = Math.round(t.width * dpi);
    c.height = Math.round(t.height * dpi);

    const ctx = c.getContext('2d');

    ctx.fillStyle = t.bg || '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);

    const bg = await image(t.background);

    if (bg) {
        ctx.drawImage(bg, 0, 0, c.width, c.height);
    }

    for (const a of (t.elements || [])) {
        const X = a.x / 100 * c.width;
        const Y = a.y / 100 * c.height;
        const W = a.w / 100 * c.width;
        const H = a.h / 100 * c.height;

        if (a.type === 'frame') {
            ctx.fillStyle = '#eee8df';
            ctx.fillRect(X, Y, W, H);

            const photo = await image(photos[a.id]);

            if (photo) {
                const scale = Math.max(
                    W / photo.width,
                    H / photo.height
                );

                const sw = W / scale;
                const sh = H / scale;

                ctx.drawImage(
                    photo,
                    (photo.width - sw) / 2,
                    (photo.height - sh) / 2,
                    sw,
                    sh,
                    X,
                    Y,
                    W,
                    H
                );
            } else {
                ctx.strokeStyle = '#aaa';
                ctx.strokeRect(X, Y, W, H);
            }
        }

        else if (a.type === 'text') {
            const fontSize = Math.max(
                8,
                Number(a.size || 24) / 100 * c.width
            );

            const weight = a.weight || 700;
            const family = a.font || 'Arial';

            ctx.save();

            ctx.font = `${weight} ${fontSize}px "${family}"`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = a.color || '#272321';

            const textWidth = ctx.measureText(a.text || '').width;

            const fitScale = textWidth > W && textWidth > 0
                ? W / textWidth
                : 1;

            ctx.translate(
                X + W / 2,
                Y + H / 2
            );

            ctx.rotate(
                (Number(a.rotation) || 0) * Math.PI / 180
            );

            ctx.scale(
                fitScale * (a.flipH ? -1 : 1),
                a.flipV ? -1 : 1
            );

            ctx.fillText(a.text || '', 0, 0);

            ctx.restore();
        }

        else if (a.type === 'image') {
            const img = await image(a.src);

            if (img) {
                const scale = Math.min(
                    W / img.width,
                    H / img.height
                );

                const iw = img.width * scale;
                const ih = img.height * scale;

                ctx.drawImage(
                    img,
                    X + (W - iw) / 2,
                    Y + (H - ih) / 2,
                    iw,
                    ih
                );
            }
        }
    }

    return c;
}
