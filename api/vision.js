const API_URL = 'https://vision.googleapis.com/v1/images:annotate';
const MAX_TOTAL_LENGTH = 4_000_000;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

module.exports = async function (req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({error: 'POST krävs.'});
    }

    const key = process.env.GOOGLE_VISION_API_KEY;
    if (!key) return res.status(503).json({error: 'Cloud Vision är inte konfigurerat.'});

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({error: 'Ogiltiga bilddata.'});
    }
    const images = ['front', 'back', 'inner']
        .filter(side => Object.hasOwn(body, side))
        .map(side => [side, body[side]]);
    if (!images.length || images.some(([, image]) =>
        typeof image !== 'string' || image.length > MAX_TOTAL_LENGTH ||
        image.length % 4 !== 0 || !BASE64.test(image)
    )) {
        return res.status(400).json({error: 'Ogiltiga bilddata.'});
    }
    if (images.reduce((total, [, image]) => total + image.length, 0) > MAX_TOTAL_LENGTH) {
        return res.status(413).json({error: 'Bilderna är för stora.'});
    }

    try {
        const upstream = await fetch(API_URL, {
            method: 'POST',
            headers: {'Content-Type': 'application/json', 'X-Goog-Api-Key': key},
            body: JSON.stringify({requests: images.map(([, content]) => ({
                image: {content},
                features: [{type: 'TEXT_DETECTION'}]
            }))}),
            signal: AbortSignal.timeout(8000)
        });
        if (!upstream.ok) throw new Error('Vision request failed');
        const {responses} = await upstream.json();
        if (responses?.length !== images.length || responses.some(response => response.error)) {
            throw new Error('Vision response failed');
        }
        const text = {front: '', back: '', inner: ''};
        images.forEach(([side], index) => {
            text[side] = responses[index].fullTextAnnotation?.text || '';
        });
        return res.status(200).json(text);
    } catch {
        return res.status(502).json({error: 'Cloud Vision kunde inte läsa bilderna.'});
    }
};
