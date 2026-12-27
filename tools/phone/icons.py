"""Draws the app icons and splash screens from public/HikeLogo512x512.png. Needs Pillow. Run it from the project folder."""
from pathlib import Path
from PIL import Image

BLUE = (0, 172, 255, 255)
RES = Path('android/app/src/main/res')
IOS = Path('ios/App/App/Assets.xcassets')
SCALES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}

logo = Image.open('public/HikeLogo512x512.png').convert('RGBA')
# The letters are white on blue, so the red channel says how much of a letter each point is.
letters = Image.new('RGBA', logo.size, (255, 255, 255, 0))
inside = Image.composite(logo.getchannel('R'), Image.new('L', logo.size, 0), logo.getchannel('A').point(lambda a: 255 if a > 250 else 0))
letters.putalpha(inside)
letters = letters.crop(inside.point(lambda v: 255 if v > 40 else 0).getbbox())


def draw(size, height, background=None):
    """The letters in the middle of a square, `height` being their share of it."""
    size = round(size)
    canvas = Image.new('RGBA', (size, size), background or (255, 255, 255, 0))
    tall = max(1, round(size * height))
    wide = max(1, round(tall * letters.width / letters.height))
    art = letters.resize((wide, tall), Image.LANCZOS)
    canvas.alpha_composite(art, ((size - wide) // 2, (size - tall) // 2))
    return canvas


def save(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)


for name, scale in SCALES.items():
    folder = RES / f'mipmap-{name}'
    # Android cuts its own shape out of the middle two thirds.
    save(draw(108 * scale, 0.36), folder / 'ic_launcher_foreground.png')
    save(draw(48 * scale, 0.56, BLUE), folder / 'ic_launcher.png')
    save(logo.resize((round(48 * scale),) * 2, Image.LANCZOS), folder / 'ic_launcher_round.png')
    save(draw(24 * scale, 0.84), RES / f'drawable-{name}' / 'ic_note.png')
    # Android 12 shows the middle two thirds of this on the splash screen.
    save(draw(288 * scale, 0.28), RES / f'drawable-{name}' / 'splash_letters.png')

save(draw(1024, 0.56, BLUE).convert('RGB'), IOS / 'AppIcon.appiconset/AppIcon-512@2x.png')
for end in ('', '-1', '-2'):
    save(draw(2732, 0.1, BLUE).convert('RGB'), IOS / f'Splash.imageset/splash-2732x2732{end}.png')
