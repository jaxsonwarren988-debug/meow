#!/usr/bin/env python3
"""Generate the bundled placeholder media for Omen (GalaxyOS).

The original project referenced ~600 image/audio/video files under public/
that were never committed, so every icon, wallpaper and game thumbnail 404'd.
This script procedurally generates tasteful gradient artwork for all of them
so the OS renders correctly out of the box. These are honest placeholders —
replace them with real artwork anytime; the paths are what the code expects.

Run:  python3 scripts/generate-assets.py
Requires: Pillow, and an ffmpeg binary (via imageio-ffmpeg) for audio/video.
"""

import hashlib
import json
import math
import os
import random
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")

try:
    from PIL import Image, ImageDraw, ImageFilter, features
except ImportError:
    sys.exit("Pillow is required: pip install pillow")

try:
    import imageio_ffmpeg

    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FFMPEG = None

HAS_AVIF = features.check("avif")


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(size, c1, c2, c3=None, diagonal=True):
    w, h = size
    img = Image.new("RGB", size)
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x / max(w - 1, 1) + y / max(h - 1, 1)) / 2 if diagonal else y / max(h - 1, 1)
            if c3 and t > 0.5:
                col = lerp(c2, c3, (t - 0.5) * 2)
            else:
                col = lerp(c1, c2, min(t * 2 if c3 else t, 1))
            px[x, y] = col
    return img


def add_glow(img, color, cx, cy, radius, alpha=90):
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=color + (alpha,))
    overlay = overlay.filter(ImageFilter.GaussianBlur(radius // 2))
    img.paste(Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB"), (0, 0))
    return img


def add_stars(img, count, seed, max_alpha=200):
    rng = random.Random(seed)
    w, h = img.size
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for _ in range(count):
        x, y = rng.randint(0, w - 1), rng.randint(0, h - 1)
        r = rng.choice([1, 1, 2, 2, 3])
        a = rng.randint(60, max_alpha)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, a))
    img.paste(Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB"), (0, 0))
    return img


def save(img, path, quality=82):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if path.endswith(".webp"):
        img.save(path, "WEBP", quality=quality, method=6)
    elif path.endswith(".avif"):
        img.save(path, "AVIF", quality=quality)
    else:
        img.save(path)
    return path


def hash_color(text):
    digest = hashlib.md5(text.encode()).digest()
    return tuple(digest[i] for i in (0, 4, 8)), tuple(digest[i] for i in (2, 6, 10))


# ---------------------------------------------------------------- icons
ICONS = {
    "earth": ("#1d4ed8", "#38bdf8"),
    "books": ("#6d28d9", "#c084fc"),
    "apps": ("#4338ca", "#818cf8"),
    "settings": ("#334155", "#94a3b8"),
    "link": ("#0f766e", "#2dd4bf"),
    "geforce": ("#3f6212", "#84cc16"),
    "pyrite": ("#9a3412", "#fb923c"),
    "ripple": ("#5b21b6", "#a78bfa"),
}


def draw_icon(name, c1, c2):
    size = 256
    img = gradient((size, size), hex_rgb(c1), hex_rgb(c2))
    d = ImageDraw.Draw(img, "RGBA")
    cx, cy = size // 2, size // 2
    white = (255, 255, 255, 235)
    if name == "earth":
        d.ellipse([cx - 70, cy - 70, cx + 70, cy + 70], outline=white, width=10)
        d.line([cx - 70, cy, cx + 70, cy], fill=white, width=8)
        d.ellipse([cx - 30, cy - 70, cx + 30, cy + 70], outline=white, width=8)
    elif name == "books":
        d.rectangle([cx - 60, cy - 70, cx - 8, cy + 70], outline=white, width=10)
        d.rectangle([cx + 8, cy - 70, cx + 60, cy + 70], outline=white, width=10)
        d.line([cx, cy - 70, cx, cy + 70], fill=white, width=8)
    elif name == "apps":
        for gx in (-52, 8):
            for gy in (-52, 8):
                d.rounded_rectangle([cx + gx, cy + gy, cx + gx + 44, cy + gy + 44], 10, outline=white, width=9)
    elif name == "settings":
        d.ellipse([cx - 28, cy - 28, cx + 28, cy + 28], outline=white, width=10)
        for angle in range(0, 360, 45):
            x1 = cx + int(48 * math.cos(math.radians(angle)))
            y1 = cy + int(48 * math.sin(math.radians(angle)))
            x2 = cx + int(78 * math.cos(math.radians(angle)))
            y2 = cy + int(78 * math.sin(math.radians(angle)))
            d.line([x1, y1, x2, y2], fill=white, width=12)
    elif name == "link":
        d.arc([cx - 70, cy - 40, cx + 10, cy + 40], 90, 270, fill=white, width=12)
        d.arc([cx - 10, cy - 40, cx + 70, cy + 40], 270, 90, fill=white, width=12)
        d.line([cx - 20, cy, cx + 20, cy], fill=white, width=12)
    elif name == "geforce":
        d.polygon([(cx, cy - 72), (cx + 62, cy + 48), (cx - 62, cy + 48)], outline=white, width=10)
        d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=white)
    elif name == "pyrite":
        d.rounded_rectangle([cx - 70, cy - 50, cx + 70, cy + 50], 12, outline=white, width=10)
        d.polygon([(cx - 18, cy - 28), (cx - 18, cy + 28), (cx + 30, cy)], fill=white)
    elif name == "ripple":
        for i, r in enumerate((28, 52, 76)):
            d.arc([cx - r, cy - r, cx + r, cy + r], 200, 340, fill=white, width=9)
        d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=white)
    return img


def gen_icons():
    for name, (c1, c2) in ICONS.items():
        img = draw_icon(name, c1, c2)
        save(img, os.path.join(PUBLIC, "assets/icons", f"{name}.png"))
    print(f"icons: {len(ICONS)}")


# ---------------------------------------------------------------- wallpapers
WALLPAPERS = {
    "sakura-observatory": ("#2b1055", "#7597de", "#e0b3e6"),
    "neon-rain": ("#0f0c29", "#302b63", "#9ca9ff"),
    "cloud-sanctuary": ("#134e5e", "#71b280", "#97e1d3"),
    "lofi-rooftop": ("#232526", "#414345", "#c6a8ff"),
    "alpine-mirror": ("#1c3f60", "#4a7fb5", "#9ec8e8"),
    "desert-dunes": ("#7c2d12", "#c2410c", "#e8b47a"),
    "aurora": ("#052e16", "#065f46", "#86efbd"),
    "ocean": ("#082f49", "#0369a1", "#8bdbef"),
    "midnight": ("#1e1b4b", "#4c1d95", "#b8a1fa"),
    "liquid-glass": ("#0c1a3a", "#1e40af", "#a5c8ff"),
}


def gen_wallpapers():
    for wid, (c1, c2, c3) in WALLPAPERS.items():
        base = gradient((1920, 1080), hex_rgb(c1), hex_rgb(c2), hex_rgb(c3))
        base = add_glow(base, hex_rgb(c3), 1450, 300, 320, alpha=70)
        base = add_glow(base, hex_rgb(c2), 420, 820, 380, alpha=60)
        base = add_stars(base, 140, wid)
        save(base, os.path.join(PUBLIC, "wallpapers", f"{wid}-4k.webp"), quality=80)
        save(base.resize((960, 540)), os.path.join(PUBLIC, "wallpapers", f"{wid}-preview.webp"))
        save(base.resize((480, 270)), os.path.join(PUBLIC, "wallpapers", f"{wid}-thumb.webp"))
        if HAS_AVIF:
            save(base, os.path.join(PUBLIC, "wallpapers/hdr", f"{wid}-4k-hdr.avif"), quality=75)
    print(f"wallpapers: {len(WALLPAPERS)} (avif={'yes' if HAS_AVIF else 'no'})")


# ---------------------------------------------------------------- backgrounds
BACKGROUNDS = [
    "0027", "acuraNsx", "calmSea", "cozyCottageNight", "dark-green-room",
    "dark-mountains", "default", "f1Blueprint", "londonNight", "pink-sunset",
    "powerlinesDusk", "rainPuddles", "snowyGothicCity", "towerSunset",
    "train", "winterFigure",
]


def gen_backgrounds():
    for name in BACKGROUNDS:
        c1, c2 = hash_color(name)
        img = gradient((1280, 720), c1, c2, diagonal=False)
        img = add_glow(img, c2, 900, 220, 260, alpha=55)
        img = add_stars(img, 60, name)
        save(img, os.path.join(PUBLIC, "backgrounds", f"{name}.webp"))
    print(f"backgrounds: {len(BACKGROUNDS)}")


# ---------------------------------------------------------------- store icons (/img)
STORE_ICONS = ["1", "3", "6", "8", "9", "10", "11", "12", "13", "15", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "28", "30"]


def gen_store_icons():
    for name in STORE_ICONS:
        c1, c2 = hash_color(f"store-{name}")
        img = gradient((256, 256), c1, c2)
        d = ImageDraw.Draw(img, "RGBA")
        d.ellipse([78, 78, 178, 178], outline=(255, 255, 255, 220), width=10)
        ext = "jpeg" if name == "13" else ("jpg" if name == "26" else "png")
        save(img, os.path.join(PUBLIC, "img", f"{name}.{ext}"))
    print(f"store icons: {len(STORE_ICONS)}")


# ---------------------------------------------------------------- game thumbs
def gen_game_thumbs():
    with open(os.path.join(PUBLIC, "books/gmes.json")) as fh:
        games = json.load(fh)
    count = 0
    for game in games:
        thumb = game.get("thumb") or ""
        if not thumb.startswith("thumbs/"):
            continue
        c1, c2 = hash_color(game.get("title", "") + game.get("file_name", ""))
        img = gradient((320, 180), c1, c2)
        img = add_glow(img, c2, 240, 60, 90, alpha=60)
        d = ImageDraw.Draw(img, "RGBA")
        title = (game.get("title") or "?").strip()
        initial = title[0].upper() if title else "?"
        d.ellipse([110, 40, 210, 140], outline=(255, 255, 255, 200), width=6)
        d.text((160, 90), initial, fill=(255, 255, 255, 230), anchor="mm")
        save(img, os.path.join(PUBLIC, "books", thumb), quality=75)
        count += 1
    print(f"game thumbs: {count}")


# ---------------------------------------------------------------- audio + video
def run_ffmpeg(args):
    subprocess.run([FFMPEG, "-y", "-v", "error", *args], check=True)


def gen_audio():
    if not FFMPEG:
        print("audio: skipped (no ffmpeg)")
        return
    os.makedirs(os.path.join(PUBLIC, "audio"), exist_ok=True)
    tracks = {
        "drift": "sine=frequency=220:duration=30,volume=0.12",
        "rain-room": "sine=frequency=174:duration=30,volume=0.12",
        "orbit": "sine=frequency=146:duration=30,volume=0.12",
    }
    for name, filt in tracks.items():
        run_ffmpeg(["-f", "lavfi", "-i", filt, "-codec:a", "libmp3lame", "-b:a", "96k",
                    os.path.join(PUBLIC, "audio", f"{name}.mp3")])
    print("audio: 3 tracks")


def gen_videos():
    if not FFMPEG:
        print("video: skipped (no ffmpeg)")
        return
    specs = [
        ("aurora", "gradients=s=1920x1080:c0=0x052e16:c1=0x065f46:c2=0x86efbd:speed=0.01:duration=6"),
        ("ocean", "gradients=s=1920x1080:c0=0x082f49:c1=0x0369a1:c2=0x8bdbef:speed=0.01:duration=6"),
    ]
    for name, filt in specs:
        for suffix, w, h in [("1080", 1920, 1080), ("4k", 3840, 2160)]:
            src = filt.replace("1920x1080", f"{w}x{h}")
            run_ffmpeg(["-f", "lavfi", "-i", src, "-t", "6", "-r", "15",
                        "-pix_fmt", "yuv420p",
                        "-c:v", "libx264", "-crf", "34", "-preset", "ultrafast",
                        os.path.join(PUBLIC, "wallpapers", f"{name}-{suffix}.mp4")])
            run_ffmpeg(["-f", "lavfi", "-i", src, "-t", "6", "-r", "15",
                        "-pix_fmt", "yuv420p",
                        "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "40",
                        os.path.join(PUBLIC, "wallpapers", f"{name}-{suffix}.webm")])
    print("video: aurora + ocean (1080p + 4k, mp4 + webm)")


def gen_pack():
    pack_dir = os.path.join(PUBLIC, "downloads")
    os.makedirs(pack_dir, exist_ok=True)
    pack_path = os.path.join(pack_dir, "Galaxy-Wallpaper-Pack.zip")
    with zipfile.ZipFile(pack_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for wid in WALLPAPERS:
            zf.write(os.path.join(PUBLIC, "wallpapers", f"{wid}-4k.webp"), f"{wid}-4k.webp")
            zf.write(os.path.join(PUBLIC, "wallpapers", f"{wid}-thumb.webp"), f"{wid}-thumb.webp")
        zf.writestr("README.txt",
                    "Omen bundled wallpapers (procedural placeholders). Static images are 1080p; live gradient loops include 1080p and 4K versions.\n"
                    "This archive is small and is not a high-resolution photography pack. Replace these files with your own artwork.\n")
    size_mb = os.path.getsize(pack_path) / (1024 * 1024)
    print(f"pack: {size_mb:.1f} MB")
    return size_mb


if __name__ == "__main__":
    gen_icons()
    gen_wallpapers()
    gen_backgrounds()
    gen_store_icons()
    gen_game_thumbs()
    gen_audio()
    gen_videos()
    gen_pack()
    print("done")
