#!/opt/homebrew/bin/python3
"""Podgląd shaderów „KF · Tkanina” i „KF · Natrysk” poza Figmą (numpy, ten sam algorytm co WGSL).

Wzory: plansze Z42 (fałdy tkaniny, Figma 54:1117) i Z46 (natrysk, 54:1116).

  python3 tkanina_natrysk.py tkanina --preset 1 --klatki 0,3,6,9
  python3 tkanina_natrysk.py natrysk --preset 3 --wyjscie natrysk-3.mp4
"""
import argparse
import math
import subprocess
import sys

import numpy as np

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from renderuj import fbm, fbm2, hash21, smoothstep  # noqa: E402


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


TKANINA = {
    1: dict(nazwa="Pomarańcz", kolor="#FC4C02", kolor2="#191918", przejscie=0, przejscieKat=200, przejsciePoz=(30, 80),
            kat=28, gestosc=1.0, glebia=60, cien=70, polysk=35, swiatloKat=-120, splot=25, ziarno=12),
    2: dict(nazwa="Grafit", kolor="#3A3A38", kolor2="#191918", przejscie=0, przejscieKat=0, przejsciePoz=(50, 50),
            kat=-35, gestosc=1.1, glebia=70, cien=75, polysk=30, swiatloKat=-60, splot=40, ziarno=12),
    3: dict(nazwa="Beton", kolor="#EEECE7", kolor2="#191918", przejscie=0, przejscieKat=0, przejsciePoz=(50, 50),
            kat=35, gestosc=0.9, glebia=55, cien=30, polysk=25, swiatloKat=-120, splot=15, ziarno=10),
    4: dict(nazwa="Pomarańcz w grafit", kolor="#FC4C02", kolor2="#141413", przejscie=100, przejscieKat=200, przejsciePoz=(35, 60),
            kat=20, gestosc=1.2, glebia=60, cien=70, polysk=35, swiatloKat=-120, splot=35, ziarno=12),
}

NATRYSK = {
    1: dict(nazwa="Pomarańcz na betonie", tlo="#EEECE7", farba="#FC4C02", kierunek=40, srodek=(55, 50), zasieg=55,
            kropka=1.5, mgla=35, krawedz=False, faktura=30, ziarno=10),
    2: dict(nazwa="Beton na grafice", tlo="#191918", farba="#E9E6E0", kierunek=-150, srodek=(65, 40), zasieg=60,
            kropka=1.5, mgla=30, krawedz=False, faktura=25, ziarno=10),
    3: dict(nazwa="Krawędź", tlo="#191918", farba="#FC4C02", kierunek=75, srodek=(50, 60), zasieg=45,
            kropka=1.5, mgla=25, krawedz=True, faktura=25, ziarno=10),
    4: dict(nazwa="Mgła", tlo="#EEECE7", farba="#FC4C02", kierunek=150, srodek=(35, 65), zasieg=80,
            kropka=1.0, mgla=55, krawedz=False, faktura=20, ziarno=12),
}

RUCH = dict(ruch=True, ruchCykl=12, ruchSila=50)


def liquid(px, py, th, amp, L=0.7, R1=0.6, R2=0.4, K=0.55):
    """Ten sam przepływ co w Rozmytej smudze (Spokojna ciecz): przesunięcie (dx, dy)."""
    a1 = fbm2(px * L + 3.1 + R1 * math.cos(th), py * L + 7.4 + R1 * math.sin(th))
    a2 = fbm2(px * L + 6.7 + R1 * math.cos(th + 2.0), py * L + 0.9 + R1 * math.sin(th + 2.0))
    b1 = fbm2(px * L + 2.2 * a1 + 1.3 + R2 * math.cos(1.0 - th), py * L + 2.2 * a2 + 4.6 + R2 * math.sin(1.0 - th))
    b2 = fbm2(px * L + 2.2 * a1 + 8.1 + R2 * math.cos(3.4 - th), py * L + 2.2 * a2 + 2.7 + R2 * math.sin(3.4 - th))
    return (b1 - 0.5) * K * amp, (b2 - 0.5) * K * amp


def grain(fragx, fragy, ilosc):
    g = hash21(np.floor(fragx / 1.5), np.floor(fragy / 1.5)) + hash21(np.floor(fragx / 1.5) * 1.37 + 41, np.floor(fragy / 1.5) * 1.37 + 7) - 1
    return g[..., None] * ilosc / 400


# ---------------------------------------------------------------- Tkanina

def wysokosc(px, py, P, th, amp):
    k = P["gestosc"] * 2 * math.pi
    a = math.radians(P["kat"])
    dx, dy = math.cos(a), math.sin(a)
    # spokojne, statyczne zawinięcie fałd plus płynący przepływ
    wx = (fbm2(px * 0.7 + 4.2, py * 0.7 + 1.7) - 0.5) * 0.35
    wy = (fbm2(px * 0.7 + 9.1, py * 0.7 + 5.3) - 0.5) * 0.35
    lx, ly = liquid(px, py, th, amp, L=0.6, K=0.7)
    qx, qy = px + wx + lx, py + wy + ly
    u = qx * dx + qy * dy
    v = -qx * dy + qy * dx
    f = amp * 1.6
    h = 0.65 * np.sin(k * u + 0.6 * np.sin(0.35 * k * v + 1.3) + f * math.sin(th))
    h += 0.25 * np.sin(1.7 * k * u + 0.25 * k * v + 2.1 + f * math.sin(th + 2.1))
    return h, v


def tkanina(P, w, h, sec, siatka):
    s = min(w, h)
    uvx, uvy, fragx, fragy = siatka
    px, py = uvx * w / s, uvy * h / s
    amp = RUCH["ruchSila"] / 100 if RUCH["ruch"] else 0
    th = sec / RUCH["ruchCykl"] * 2 * math.pi if RUCH["ruch"] else 0

    e = 1.5 / s
    h0, v = wysokosc(px, py, P, th, amp)
    hx, _ = wysokosc(px + e, py, P, th, amp)
    hy, _ = wysokosc(px, py + e, P, th, amp)
    D = P["glebia"] / 100 * 0.3
    gx, gy = (hx - h0) / e * D, (hy - h0) / e * D
    nz = 1 / np.sqrt(gx * gx + gy * gy + 1)
    nx, ny = -gx * nz, -gy * nz
    la = math.radians(P["swiatloKat"])
    Lx, Ly, Lz = math.cos(la) * 0.75, math.sin(la) * 0.75, 0.66
    diff = np.clip(nx * Lx + ny * Ly + nz * Lz, 0, 1)
    Hx, Hy, Hz = Lx, Ly, Lz + 1
    hn = math.sqrt(Hx * Hx + Hy * Hy + Hz * Hz)
    spec = np.clip((nx * Hx + ny * Hy + nz * Hz) / hn, 0, 1) ** 14

    a = math.radians(P["przejscieKat"])
    tx = (uvx - P["przejsciePoz"][0] / 100) * w / s * math.cos(a) + (uvy - P["przejsciePoz"][1] / 100) * h / s * math.sin(a)
    t = smoothstep(-0.55, 0.55, tx) * P["przejscie"] / 100
    k1, k2 = np.array(hexc(P["kolor"])), np.array(hexc(P["kolor2"]))
    base = k1 + (k2 - k1) * t[..., None]
    shadow = base * (1 - P["cien"] / 100 * 0.8)
    light = base + (1 - base) * 0.06
    # miękkie studyjne światło: rozlany spadek jasności w poprzek kadru
    sx = (uvx - 0.5) * math.cos(la) + (uvy - 0.5) * math.sin(la)
    studio = 1 - smoothstep(-0.6, 0.7, sx) * 0.35
    m = np.clip(diff * studio, 0, 1)[..., None]
    col = shadow + (light - shadow) * m
    col = col + spec[..., None] * (P["polysk"] / 100 * 0.35) * (light * 0.5 + 0.5)

    rib = np.sin(v * s / 3.2 * 2 * math.pi)
    col = col * (1 + rib[..., None] * P["splot"] / 100 * 0.06 * (0.4 + m))
    col = np.clip(col + grain(fragx, fragy, P["ziarno"]), 0, 1)
    return col


# ---------------------------------------------------------------- Natrysk

def natrysk(P, w, h, sec, siatka):
    s = min(w, h)
    uvx, uvy, fragx, fragy = siatka
    px, py = uvx * w / s, uvy * h / s
    amp = RUCH["ruchSila"] / 100 if RUCH["ruch"] else 0
    th = sec / RUCH["ruchCykl"] * 2 * math.pi if RUCH["ruch"] else 0

    lx, ly = liquid(px, py, th, amp, L=0.8, K=0.5)
    a = math.radians(P["kierunek"])
    dx, dy = math.cos(a), math.sin(a)
    cx, cy = P["srodek"][0] / 100 * w / s, P["srodek"][1] / 100 * h / s
    breath = math.sin(th) * 0.04 * amp
    zs = P["zasieg"] / 100
    sd = ((px + lx - cx) * dx + (py + ly - cy) * dy + breath) / zs
    # chmurki natrysku
    sd = sd + (fbm(px * 2.2 + 3.3, py * 2.2 + 8.1) - 0.5) * 0.8
    if P["krawedz"]:
        sk = (px - cx) * dx + (py - cy) * dy + breath  # krawędź bez przepływu: taśma jest prosta
        solid = smoothstep(-0.6 / s, 0.6 / s, sk)
        dens = np.maximum(solid, np.clip(0.5 + sd * 0.9, 0, 1) ** 1.6 * (sk < 0))
    else:
        dens = np.clip(0.5 + sd * 0.5, 0, 1)
        dens = smoothstep(0, 1, dens)

    tlo, farba = np.array(hexc(P["tlo"])), np.array(hexc(P["farba"]))
    # faktura podłoża
    fak = (fbm(fragx / s * 24, fragy / s * 24) - 0.5) * P["faktura"] / 100 * 0.12
    base = np.clip(tlo + fak[..., None], 0, 1)

    # kropki: dwie skale komórek, środek i próg losowe, promień rośnie z gęstością (bez migotania)
    cov = np.zeros_like(dens)
    for skala, waga, sd_ in ((1.0, 1.0, 0.0), (2.4, 0.85, 17.0)):
        g = max(1.0, P["kropka"] * skala)
        cxl, cyl = np.floor(fragx / g), np.floor(fragy / g)
        ox = hash21(cxl + sd_, cyl + 3.7)
        oy = hash21(cxl + 11.3, cyl + sd_ + 5.1)
        r = hash21(cxl * 1.7 + sd_, cyl * 1.3 + 2.9)
        ddx = fragx - (cxl + 0.15 + 0.7 * ox) * g
        ddy = fragy - (cyl + 0.15 + 0.7 * oy) * g
        dist = np.sqrt(ddx * ddx + ddy * ddy)
        rad = g * 0.75 * np.sqrt(smoothstep(r * 0.9, r * 0.9 + 0.35, dens))
        c = 1 - smoothstep(rad - 0.6, rad + 0.6, dist)
        cov = np.maximum(cov, c * waga)
    haze = (dens ** 2.5) * P["mgla"] / 100
    solid = smoothstep(0.8, 1.0, dens)
    amt = np.clip(np.maximum(np.maximum(cov, haze), solid), 0, 1)[..., None]
    col = base + (farba - base) * amt
    col = np.clip(col + grain(fragx, fragy, P["ziarno"]), 0, 1)
    return col


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("shader", choices=["tkanina", "natrysk"])
    ap.add_argument("--preset", type=int, default=1)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--szer", type=int, default=1200)
    ap.add_argument("--wys", type=int, default=700)
    ap.add_argument("--wyjscie", default="")
    ap.add_argument("--klatki", default="")
    a = ap.parse_args()
    P = (TKANINA if a.shader == "tkanina" else NATRYSK)[a.preset]
    fn = tkanina if a.shader == "tkanina" else natrysk
    w, h = a.szer, a.wys
    xs = np.arange(w) + 0.5
    ys = np.arange(h) + 0.5
    fx, fy = np.meshgrid(xs, ys)
    siatka = (fx / w, fy / h, fx, fy)

    if a.klatki:
        frames = []
        for sec in (float(x) for x in a.klatki.split(",")):
            frames.append((fn(P, w, h, sec, siatka) * 255 + 0.5).astype(np.uint8))
        img = np.concatenate(frames, axis=1)
        out = a.wyjscie or f"{a.shader}-{a.preset}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{img.shape[1]}x{img.shape[0]}",
                        "-i", "-", out], input=img.tobytes(), check=True)
        return
    n = int(RUCH["ruchCykl"] * a.fps)
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}",
                           "-r", str(a.fps), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
                           "-movflags", "+faststart", a.wyjscie or f"{a.shader}-{a.preset}.mp4"], stdin=subprocess.PIPE)
    for i in range(n):
        ff.stdin.write((fn(P, w, h, i / a.fps, siatka) * 255 + 0.5).astype(np.uint8).tobytes())
    ff.stdin.close()
    ff.wait()


if __name__ == "__main__":
    main()
