#!/usr/bin/env python3
"""Tách ảnh từ clip quay cơ sở (đi từ ngoài vào trong, lên lầu) để xem từng khung hình.

    python3 -I cong-cu/tach-anh-video.py <clip.mp4|.mov> <thư-mục-kết-quả> [số-giây-mỗi-ảnh=1.5]

Cần ffmpeg, ffprobe và Pillow.
- Mỗi khoảng N giây lấy 4 khung, giữ khung NÉT NHẤT (quay cầm tay hay bị nhòe khi bước đi).
- Kết quả: khung_0001_00m03s.jpg ... (cạnh dài 1280 px, đúng chiều quay dọc/ngang) và
  tong_01.jpg ... (6 khung một tờ, có ghi giây) để xem lướt cả clip trước, rồi mới mở từng khung cần soi.
- Không đụng tới clip gốc. Clip là dữ liệu của cơ sở: để trong thư mục nháp, không đưa vào kho mã.
"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageStat


def chay(*a):
    return subprocess.run(a, check=True, capture_output=True, text=True).stdout


def thoi_luong(clip):
    j = json.loads(chay('ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', clip))
    d = float(j.get('format', {}).get('duration') or 0)
    if not d:
        d = max(float(s.get('duration') or 0) for s in j.get('streams', []))
    return d


def do_net(im):
    g = im.convert('L').resize((320, max(1, im.height * 320 // im.width)))
    return ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0]


def nhan(im, chu):
    d = ImageDraw.Draw(im)
    w = 8 * len(chu) + 12
    d.rectangle([0, 0, w, 22], fill=(0, 0, 0))
    d.text((6, 5), chu, fill=(255, 255, 0))
    return im


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    clip, ra = sys.argv[1], sys.argv[2]
    buoc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.5
    os.makedirs(ra, exist_ok=True)
    tong = thoi_luong(clip)
    print(f'Clip dài {tong:.1f} giây, cứ {buoc} giây giữ 1 khung nét nhất.')
    with tempfile.TemporaryDirectory() as tam:
        # ffmpeg tự xoay theo chiều quay của điện thoại; 4 khung mỗi khoảng
        chay('ffmpeg', '-v', 'error', '-i', clip, '-vf', f"fps={4 / buoc},scale='if(gt(iw,ih),1280,-2)':'if(gt(iw,ih),-2,1280)'", '-q:v', '3',
             os.path.join(tam, 't_%05d.jpg'))
        tep = sorted(f for f in os.listdir(tam) if f.endswith('.jpg'))
        giu = []
        for i in range(0, len(tep), 4):
            nhom = tep[i:i + 4]
            tot = max(nhom, key=lambda f: do_net(Image.open(os.path.join(tam, f))))
            giay = (tep.index(tot) + 0.5) * buoc / 4
            ten = f'khung_{len(giu) + 1:04d}_{int(giay // 60):02d}m{int(giay % 60):02d}s.jpg'
            Image.open(os.path.join(tam, tot)).save(os.path.join(ra, ten), quality=88)
            giu.append((ten, giay))
    # tờ xem lướt: 6 khung một tờ
    for t in range(0, len(giu), 6):
        nhom = giu[t:t + 6]
        anh = [Image.open(os.path.join(ra, f)).convert('RGB') for f, _ in nhom]
        for a in anh:
            a.thumbnail((640, 640))
        w = max(a.width for a in anh)
        h = max(a.height for a in anh)
        to = Image.new('RGB', (3 * w + 20, 2 * h + 15), 'white')
        for k, (a, (f, giay)) in enumerate(zip(anh, nhom)):
            nhan(a, f'{f[6:10]}  {int(giay // 60):02d}:{giay % 60:04.1f}')
            to.paste(a, (5 + (k % 3) * (w + 5), 5 + (k // 3) * (h + 5)))
        to.save(os.path.join(ra, f'tong_{t // 6 + 1:02d}.jpg'), quality=85)
    print(f'Đã giữ {len(giu)} khung và {(len(giu) + 5) // 6} tờ xem lướt trong {ra}')


if __name__ == '__main__':
    main()
