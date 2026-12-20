#!/usr/bin/env python3
"""Wordless comedy: a proud guard dog boosts a raccoon snack thief.

Drawn entirely with PIL shapes at 2x and downscaled for smooth edges.
No text anywhere in the picture.
"""
import math
import os

from PIL import Image, ImageDraw

S = 2  # supersample factor
W = 1024

INK = (74, 44, 32)
WALL = (255, 232, 196)
WALL2 = (255, 219, 168)
FLOOR = (201, 123, 74)
FLOOR2 = (182, 104, 60)
TEAL = (38, 140, 132)
TEAL_D = (27, 105, 100)
COUNTER = (255, 243, 222)
DOG = (242, 176, 78)
DOG_D = (217, 143, 54)
CREAM = (255, 240, 214)
BROWN = (146, 90, 48)
PINK = (244, 130, 140)
NAVY = (38, 70, 83)
GOLD = (255, 201, 60)
GRAY = (141, 153, 174)
GRAY_D = (94, 106, 128)
GRAY_L = (205, 213, 226)
MASK = (52, 58, 74)
COOKIE = (222, 168, 96)
COOKIE_D = (190, 132, 66)
CHOC = (96, 58, 36)
SACK = (176, 137, 104)
SACK_D = (143, 107, 78)
GLASS = (186, 228, 238)
RED = (231, 93, 84)
WHITE = (255, 255, 255)


def sc(v):
    return v * S


def box(x0, y0, x1, y1):
    return [sc(x0), sc(y0), sc(x1), sc(y1)]


def pts(seq):
    return [(sc(x), sc(y)) for x, y in seq]


class Canvas:
    def __init__(self):
        self.img = Image.new("RGB", (W * S, W * S), WALL)
        self.d = ImageDraw.Draw(self.img, "RGBA")

    def ell(self, x0, y0, x1, y1, fill, outline=INK, width=6):
        self.d.ellipse(box(x0, y0, x1, y1), fill=fill,
                       outline=outline, width=sc(width) if outline else 1)

    def rrect(self, x0, y0, x1, y1, r, fill, outline=INK, width=6):
        self.d.rounded_rectangle(box(x0, y0, x1, y1), radius=sc(r), fill=fill,
                                 outline=outline, width=sc(width) if outline else 1)

    def rect(self, x0, y0, x1, y1, fill, outline=None, width=6):
        self.d.rectangle(box(x0, y0, x1, y1), fill=fill,
                         outline=outline, width=sc(width) if outline else 1)

    def poly(self, seq, fill, outline=INK, width=6):
        self.d.polygon(pts(seq), fill=fill)
        if outline:
            self.d.line(pts(seq + [seq[0]]), fill=outline,
                        width=sc(width), joint="curve")

    def line(self, seq, fill=INK, width=8):
        self.d.line(pts(seq), fill=fill, width=sc(width), joint="curve")
        for x, y in (seq[0], seq[-1]):
            r = width / 2
            self.d.ellipse(box(x - r, y - r, x + r, y + r), fill=fill)

    def arc(self, x0, y0, x1, y1, a0, a1, fill=INK, width=8):
        self.d.arc(box(x0, y0, x1, y1), a0, a1, fill=fill, width=sc(width))

    def pieslice(self, x0, y0, x1, y1, a0, a1, fill, outline=INK, width=6):
        self.d.pieslice(box(x0, y0, x1, y1), a0, a1, fill=fill,
                        outline=outline, width=sc(width) if outline else 1)

    def cookie(self, cx, cy, r, rot=0):
        self.ell(cx - r, cy - r, cx + r, cy + r, COOKIE, width=5)
        chips = [(-0.45, -0.3), (0.25, -0.5), (0.5, 0.25),
                 (-0.2, 0.45), (0.05, 0.05), (-0.55, 0.2)]
        for dx, dy in chips:
            a = math.radians(rot)
            x = cx + (dx * math.cos(a) - dy * math.sin(a)) * r
            y = cy + (dx * math.sin(a) + dy * math.cos(a)) * r
            cr = max(3, r * 0.16)
            self.ell(x - cr, y - cr, x + cr, y + cr, CHOC, outline=None)

    def heart(self, cx, cy, r, fill=RED):
        self.ell(cx - r, cy - r * 0.75, cx, cy + r * 0.25, fill, outline=None)
        self.ell(cx, cy - r * 0.75, cx + r, cy + r * 0.25, fill, outline=None)
        self.poly([(cx - r * 0.92, cy - r * 0.05), (cx + r * 0.92, cy - r * 0.05),
                   (cx, cy + r * 1.15)], fill, outline=None)

    def star(self, cx, cy, r, fill=GOLD):
        seq = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5
            rr = r if i % 2 == 0 else r * 0.45
            seq.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        self.poly(seq, fill, width=4)


def background(c):
    # wall with soft tile band
    c.rect(0, 0, 1024, 1024, WALL)
    for x in range(0, 1024, 128):
        for y in (40, 168, 296):
            if (x // 128 + y // 128) % 2 == 0:
                c.rect(x, y, x + 128, y + 128, WALL2)
    c.line([(0, 424), (1024, 424)], fill=(232, 196, 150), width=4)
    # plain wall: the raccoon's striped tail owns the top-left corner
    # floor
    c.rect(0, 856, 1024, 1024, FLOOR)
    c.line([(0, 856), (1024, 856)], width=7)
    for x in range(-200, 1200, 190):
        c.line([(x, 1024), (x + 90, 856)], fill=FLOOR2, width=5)
    c.line([(0, 940), (1024, 940)], fill=FLOOR2, width=4)
    # rug under the dog
    c.ell(70, 892, 720, 1006, (238, 108, 96), width=6)
    c.ell(120, 912, 670, 990, (248, 150, 120), outline=None)


def counter(c):
    # cabinets on the right
    c.rrect(612, 470, 1024, 880, 10, TEAL, width=7)
    for x0 in (640, 800):
        c.rrect(x0, 540, x0 + 140, 830, 14, TEAL_D, width=5)
        c.ell(x0 + 58, 560, x0 + 82, 584, GOLD, width=4)
    # countertop slab jutting left
    c.rrect(566, 428, 1030, 492, 18, COUNTER, width=7)
    c.line([(580, 478), (1016, 478)], fill=(232, 205, 168), width=5)
    # counter stays clear except the jar: one gag, no clutter


def cookie_jar(c):
    """Tipped jar on the counter, mouth pointing down-left, lid flying off."""
    layer = Image.new("RGBA", (420 * S, 420 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # jar body (upright in layer, rotated when pasted)
    d.rounded_rectangle(box(90, 110, 330, 400), radius=sc(46),
                        fill=GLASS + (235,), outline=INK, width=sc(7))
    # cookies visible inside
    tmp = Canvas.__new__(Canvas)
    tmp.img, tmp.d = layer, d
    for cx, cy, r, rot in [(160, 330, 52, 20), (255, 345, 56, 70),
                           (205, 262, 54, 130), (150, 195, 46, 45),
                           (262, 205, 48, 95)]:
        tmp.cookie(cx, cy, r, rot)
    # rim
    d.rounded_rectangle(box(82, 78, 338, 132), radius=sc(22),
                        fill=(120, 190, 205), outline=INK, width=sc(7))
    # glass shine
    d.line(pts([(128, 160), (118, 330)]), fill=(255, 255, 255, 190), width=sc(16))
    # mouth (top of the upright jar) ends up low-left, pouring toward the sack
    jar = layer.rotate(128, resample=Image.BICUBIC, expand=False)
    c.img.paste(jar, (sc(548), sc(96)), jar)
    c.d = ImageDraw.Draw(c.img, "RGBA")
    # lid spinning away above the counter
    c.ell(918, 196, 1010, 252, RED, width=6)
    c.ell(948, 206, 982, 232, (255, 150, 140), outline=None)
    c.arc(896, 176, 1032, 272, 200, 300, fill=INK, width=5)
    c.arc(884, 160, 1044, 288, 205, 285, fill=INK, width=5)


def dog_tail(c):
    # wagging tail low behind the body, motion arcs at the tip
    tail = [(214, 806), (118, 812), (64, 736)]
    c.line(tail, fill=INK, width=62)
    c.line(tail, fill=DOG, width=48)
    c.ell(34, 692, 98, 772, CREAM, width=6)
    for r in (52, 84, 116):
        c.arc(66 - r, 732 - r, 66 + r, 732 + r, 140, 225, width=7)


def dog(c):
    # hind legs + big feet
    c.ell(196, 770, 330, 946, DOG, width=7)
    c.ell(404, 770, 538, 946, DOG, width=7)
    c.ell(150, 902, 356, 972, CREAM, width=7)
    c.ell(392, 902, 598, 972, CREAM, width=7)
    for x in (222, 272, 464, 514):
        c.line([(x, 922), (x, 950)], width=5)
    # body
    c.ell(182, 560, 560, 934, DOG, width=8)
    c.ell(258, 648, 492, 916, CREAM, outline=None)
    # collar + guard badge (star, no letters)
    c.arc(238, 540, 514, 700, 18, 162, fill=RED, width=30)
    # badge pinned on the chest where the sack cannot hide it
    c.ell(252, 690, 340, 778, GOLD, width=6)
    c.star(296, 734, 31)
    # ears (floppy, behind head)
    c.ell(128, 402, 258, 660, BROWN, width=7)
    c.ell(492, 402, 622, 660, BROWN, width=7)
    c.ell(162, 452, 228, 606, (176, 116, 64), outline=None)
    c.ell(522, 452, 588, 606, (176, 116, 64), outline=None)
    # head
    c.ell(176, 356, 576, 696, DOG, width=8)
    # muzzle
    c.ell(252, 516, 500, 686, CREAM, width=6)
    # huge dopey grin, open mouth with tongue lolling out
    c.pieslice(286, 548, 466, 700, 8, 172, (120, 52, 48), width=6)
    c.rrect(312, 560, 440, 600, 12, WHITE, width=4)      # top teeth
    c.line([(376, 564), (376, 598)], width=4)
    c.ell(356, 618, 452, 726, PINK, width=6)             # tongue
    c.line([(404, 640), (404, 700)], fill=(214, 96, 110), width=5)
    # nose
    c.ell(322, 500, 430, 570, (62, 42, 38), width=6)
    c.ell(344, 512, 384, 534, (150, 120, 112), outline=None)
    # eyes looking UP at the raccoon, blissful (below the raccoon's feet)
    for cx in (282, 470):
        c.ell(cx - 44, 442, cx + 44, 534, WHITE, width=6)
        c.ell(cx - 20, 446, cx + 22, 490, (52, 38, 32), outline=None)
        c.ell(cx - 8, 452, cx + 10, 470, WHITE, outline=None)
    # short raised brows, high and cheerful
    c.arc(240, 404, 326, 452, 200, 340, width=9)
    c.arc(428, 404, 514, 452, 200, 340, width=9)
    # blush
    c.ell(206, 528, 272, 566, (248, 168, 130), outline=None)
    c.ell(482, 528, 548, 566, (248, 168, 130), outline=None)
    # guard cap, knocked askew by raccoon feet
    cap = Image.new("RGBA", (340 * S, 200 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(cap)
    d.pieslice(box(40, 10, 300, 190), 180, 360, fill=NAVY, outline=INK, width=sc(7))
    d.rounded_rectangle(box(30, 92, 310, 128), radius=sc(16),
                        fill=(24, 48, 58), outline=INK, width=sc(6))
    tmp = Canvas.__new__(Canvas)
    tmp.img, tmp.d = cap, d
    tmp.star(170, 62, 26)
    cap = cap.rotate(24, resample=Image.BICUBIC, expand=False)
    c.img.paste(cap, (sc(84), sc(300)), cap)
    c.d = ImageDraw.Draw(c.img, "RGBA")


def sack_and_arms(c):
    # arms reaching from the body to the sack rim (drawn under the sack)
    for arm in ([(472, 756), (540, 736)], [(528, 700), (640, 712), (706, 728)]):
        c.line(arm, fill=INK, width=62)
        c.line(arm, fill=DOG, width=48)
    # burlap sack held open in front, catching the falling cookies
    c.poly([(496, 724), (726, 724), (770, 930), (700, 972), (520, 972),
            (452, 930)], SACK, width=7)
    c.ell(478, 688, 744, 762, SACK_D, width=7)          # rolled rim
    c.ell(510, 700, 712, 748, (96, 70, 48), outline=None)  # dark opening
    c.cookie(566, 722, 34, 30)
    c.cookie(648, 718, 36, 80)
    c.line([(520, 820), (706, 820)], fill=SACK_D, width=6)
    c.line([(512, 884), (716, 884)], fill=SACK_D, width=6)
    # front paws gripping the rim
    c.ell(500, 700, 584, 772, CREAM, width=6)
    c.ell(668, 696, 752, 768, CREAM, width=6)
    for x in (530, 556, 698, 724):
        c.line([(x, 724), (x, 752)], width=5)


def raccoon(c):
    # striped tail curling out to the left of the dog's head
    tail = [(300, 330), (196, 318), (128, 248), (140, 168)]
    c.line(tail, fill=INK, width=76)
    c.line(tail, fill=GRAY, width=62)
    for x, y, w in [(232, 326, 30), (162, 282, 30), (132, 214, 30)]:
        c.line([(x - w, y + 18), (x + w, y - 18)], fill=MASK, width=26)
    c.ell(108, 128, 180, 200, GRAY_L, width=6)
    # body perched on the dog's head, leaning toward the jar
    c.ell(296, 238, 520, 446, GRAY, width=7)
    c.ell(348, 320, 478, 440, GRAY_L, outline=None)
    # little feet planted on top of the dog's head, clear of its eyes
    c.ell(288, 384, 380, 430, GRAY_D, width=6)
    c.ell(442, 390, 534, 436, GRAY_D, width=6)
    # reaching arm into the jar mouth
    c.line([(486, 316), (612, 330), (690, 356)], fill=INK, width=52)
    c.line([(486, 316), (612, 330), (690, 356)], fill=GRAY, width=40)
    c.ell(656, 322, 724, 390, GRAY_D, width=6)
    # other paw clutching a cookie to its belly
    c.line([(366, 362), (398, 416)], fill=INK, width=48)
    c.line([(366, 362), (398, 416)], fill=GRAY, width=36)
    c.cookie(408, 436, 40, 55)
    c.ell(380, 406, 436, 452, GRAY_D, width=5)
    # ears
    c.poly([(330, 196), (316, 112), (392, 150)], GRAY, width=6)
    c.poly([(470, 150), (538, 104), (540, 196)], GRAY, width=6)
    c.poly([(340, 176), (336, 134), (374, 156)], PINK, outline=None)
    c.poly([(488, 152), (524, 128), (522, 176)], PINK, outline=None)
    # head with stuffed cheeks
    c.ell(306, 128, 556, 368, GRAY, width=7)
    c.ell(300, 246, 408, 352, GRAY_L, width=5)   # cheek pouch L
    c.ell(456, 246, 564, 352, GRAY_L, width=5)   # cheek pouch R
    c.ell(376, 252, 488, 356, GRAY_L, outline=None)
    # bandit mask
    c.rrect(322, 196, 540, 272, 36, MASK, outline=None)
    c.poly([(322, 234), (282, 216), (330, 262)], MASK, outline=None)
    c.poly([(540, 234), (580, 216), (532, 262)], MASK, outline=None)
    # sly half-lidded eyes glancing at the jar
    for cx in (388, 476):
        c.ell(cx - 30, 206, cx + 30, 258, WHITE, width=5)
        c.ell(cx + 2, 218, cx + 30, 248, (40, 36, 34), outline=None)
        c.ell(cx + 12, 222, cx + 24, 234, WHITE, outline=None)
        c.arc(cx - 34, 192, cx + 34, 240, 190, 350, fill=GRAY, width=16)
    # nose + smug grin with a cookie crumb
    c.ell(412, 272, 452, 304, (52, 42, 42), width=4)
    c.arc(384, 282, 486, 356, 15, 150, width=8)
    c.cookie(492, 330, 20, 10)


def falling_cookies(c):
    # arc of cookies tumbling from jar mouth into the sack
    for cx, cy, r, rot in [(700, 448, 40, 15), (742, 540, 44, 60),
                           (716, 636, 42, 110), (646, 600, 36, 40),
                           (640, 500, 34, 90)]:
        c.cookie(cx, cy, r, rot)
    for x, y in [(664, 452), (770, 470), (676, 560), (760, 660), (600, 648)]:
        c.ell(x - 7, y - 7, x + 7, y + 7, COOKIE_D, outline=None)
    # motion swooshes
    c.arc(620, 420, 800, 600, 300, 40, width=6)
    c.arc(580, 470, 790, 680, 320, 30, width=6)


def extras(c):
    # hearts of pure dopey pride around the dog
    c.heart(120, 470, 30)
    c.heart(84, 560, 22, fill=(248, 150, 150))
    c.heart(636, 150, 24)
    # sparkle near badge
    c.star(358, 692, 18, fill=(255, 230, 140))
    c.star(236, 664, 13, fill=(255, 230, 140))


def main():
    c = Canvas()
    background(c)
    counter(c)
    cookie_jar(c)
    dog_tail(c)
    dog(c)
    sack_and_arms(c)
    raccoon(c)
    falling_cookies(c)
    extras(c)
    img = c.img.resize((W, W), Image.LANCZOS)
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR") or "/output"
    os.makedirs(out_dir, exist_ok=True)
    img.save(os.path.join(out_dir, "entry.png"), optimize=True)


if __name__ == "__main__":
    main()
