"""
Genera tutte le icone di Sipp.

Uso:  python3 scripts/make-icons.py

- Se esiste assets/logo.png (il logo originale, sfondo chiaro o trasparente) viene usato quello.
- Altrimenti il marchio "Sipp." viene ricostruito con il font Outfit ExtraBold.
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', *p)
INK = (11, 18, 22, 255)
DOT = (10, 149, 255, 255)
PAPER = (255, 255, 255, 255)
FONT = os.path.join(ROOT, 'node_modules/@expo-google-fonts/outfit/800ExtraBold/Outfit_800ExtraBold.ttf')


def wordmark_from_font(height=600) -> Image.Image:
    """'Sipp' in Outfit ExtraBold + punto azzurro, su trasparente."""
    font = ImageFont.truetype(FONT, height)
    tmp = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    l, t, r, b = tmp.textbbox((0, 0), 'Sipp', font=font)
    _, _, _, base = tmp.textbbox((0, 0), 'Si', font=font)  # linea di base (senza discendenti)
    stem = height * 0.15
    gap = height * 0.05
    w = r - l + gap + stem * 1.25 + 20
    img = Image.new('RGBA', (int(w), int(b - t + 20)), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.text((10 - l, 10 - t), 'Sipp', font=font, fill=INK)
    cx = 10 + (r - l) + gap + stem * 0.62
    by = 10 + base - t
    rad = stem * 0.62
    d.ellipse([cx - rad, by - 2 * rad, cx + rad, by], fill=DOT)
    return img.crop(img.getbbox())


def wordmark_from_logo(path: str) -> Image.Image:
    """Ritaglia il logo originale togliendo il bianco attorno e rendendo lo sfondo trasparente."""
    im = Image.open(path).convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            light = min(r, g, b)
            if light > 235:  # sfondo bianco -> trasparente (bordi morbidi)
                px[x, y] = (r, g, b, int(a * max(0, 255 - light) / 20))
    return im.crop(im.getbbox())


def fit(mark: Image.Image, size: int, width_ratio: float, bg=None, y_shift=0.0) -> Image.Image:
    canvas = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0))
    w = int(size * width_ratio)
    h = int(mark.height * w / mark.width)
    m = mark.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(m, ((size - w) // 2, int((size - h) / 2 + size * y_shift)))
    return canvas


def monochrome(img: Image.Image) -> Image.Image:
    alpha = img.getchannel('A')
    white = Image.new('RGBA', img.size, (255, 255, 255, 0))
    white.putalpha(alpha)
    return white


def main():
    logo = A('logo.png')
    mark = wordmark_from_logo(logo) if os.path.exists(logo) else wordmark_from_font()
    print('Marchio da', 'assets/logo.png' if os.path.exists(logo) else 'font Outfit (provvisorio)')

    # iOS / generale: marchio su bianco
    fit(mark, 1024, 0.70, PAPER).convert('RGB').save(A('icon.png'))
    # Android adattiva: il contenuto deve stare nel 66% centrale
    fg = fit(mark, 1024, 0.56)
    fg.save(A('android-icon-foreground.png'))
    Image.new('RGBA', (1024, 1024), PAPER).save(A('android-icon-background.png'))
    monochrome(fg).save(A('android-icon-monochrome.png'))
    # Avvio
    fit(mark, 1024, 0.62).save(A('splash-icon.png'))
    # Favicon: a 48 px la parola intera non si legge, si usa solo la "S" + punto
    s_mark = mark.crop((0, 0, int(mark.width * 0.30), mark.height)) if os.path.exists(logo) else None
    if s_mark is None:
        font = ImageFont.truetype(FONT, 600)
        img = Image.new('RGBA', (700, 700), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.text((40, -60), 'S', font=font, fill=INK)
        d.ellipse([470, 470, 600, 600], fill=DOT)
        s_mark = img.crop(img.getbbox())
    fit(s_mark, 256, 0.62, PAPER).resize((48, 48), Image.LANCZOS).save(A('favicon.png'))
    print('Icone aggiornate in assets/')


if __name__ == '__main__':
    main()
