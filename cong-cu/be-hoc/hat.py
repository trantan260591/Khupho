#!/usr/bin/env python3
"""Hát các bài trong bai-hat.json bằng giọng Kokoro, phối thêm nhạc đệm tự tạo, và ghi thời điểm từng âm tiết để chữ sáng theo lời.

  python hat.py <thư mục mô hình> <thư mục mp3> [bài,bài...]

Kokoro là mô hình đọc, nhưng bên trong nó tách riêng độ dài từng âm và cao độ. Ở đây hai thứ đó được thay bằng nốt nhạc,
nên giọng hát đúng cao độ và đúng nhịp mà không phải bóp méo tiếng. Cần thêm: pip install onnx numpy onnxruntime soundfile, và ffmpeg.
Mỗi dòng trong bai-hat.json: chu (dấu - ngắt âm tiết), am (âm vị từng âm tiết), not (tên nốt[:số phách]), vi (nghĩa), hinh.
kieu: [có nhấn nhẹ âm tiết không nhấn, tốc độ đọc làm mẫu], chọn kiểu máy nghe rõ lời nhất;
doi: dịch giọng mấy nửa cung; hop: hợp âm, mỗi hợp âm dài "moi" phách; lay: số phách lấy đà trước ô nhịp đầu.
"""
import json, os, pathlib, re, subprocess, sys
import numpy as np
DAY = pathlib.Path(__file__).parent; SR = 24000; KH = 600   # một khung của mô hình dài 600 mẫu = 25 ms, cao độ có hai giá trị mỗi khung
NGUYEN = set('AIOWYaiuæɑɔəɛɜɪʊʌᵊᵻ')

def cung(n):
    m = re.match(r'([A-G])(b|#)?(\d)', n); return 12 * (int(m[3]) + 1) + dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[m[1]] + {'b': -1, '#': 1, None: 0}[m[2]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def mo_mo_hinh(mh):
    import onnx, onnxruntime as ort
    from onnx import helper as h, TensorProto as T
    D, F, N = '/encoder/Clip_output_0', '/encoder/F0_proj/Conv_output_0', '/encoder/N_proj/Conv_output_0'
    def tao(ten, vao, ra):
        if not os.path.exists(f'{mh}/{ten}'):
            m = onnx.load(f'{mh}/model.onnx')
            for cu, moi in vao:
                for n in m.graph.node:
                    for i, x in enumerate(n.input):
                        if x == cu: n.input[i] = moi
                m.graph.input.append(h.make_tensor_value_info(moi, T.FLOAT, None))
            for o in ra: m.graph.output.append(h.make_tensor_value_info(o, T.FLOAT, None))
            onnx.save(m, f'{mh}/{ten}')
        o = ort.SessionOptions(); o.intra_op_num_threads = 2; return ort.InferenceSession(f'{mh}/{ten}', o, providers=['CPUExecutionProvider'])
    A = tao('hat-doc.onnx', [], [D, F, N]); B = tao('hat-hat.onnx', [(D, 'dur'), (F, 'f0'), (N, 'manh')], [])
    V = json.load(open(f'{mh}/config.json'))['vocab']; G = np.fromfile(f'{mh}/af_heart.bin', np.float32).reshape(-1, 1, 256)
    def chay(tok, tocdo=.8, dur=None, f0=None, manh=None):
        ids = [V[c] for c in tok]; x = {'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': G[max(len(ids), 40)], 'speed': np.full(1, tocdo, np.float32)}
        if dur is None: _, d, f, n = A.run(None, x); return d.reshape(-1).astype(int), f.reshape(-1), n.reshape(-1)
        x.pop('speed'); g = lambda v: v.reshape(1, 1, -1).astype(np.float32); ten = [i.name for i in B.get_inputs()]
        if 'speed' in ten: x['speed'] = np.ones(1, np.float32)
        n = [i for i in B.get_inputs() if i.name == 'manh'][0]
        return B.run(None, {**x, 'dur': np.array([dur], np.float32), 'f0': g(f0), 'manh': g(manh)})[0].reshape(-1)
    return chay

def tach(d):
    """Trả về danh sách âm tiết: (chữ, âm vị, cung, số phách)."""
    chu = [(x, j == len(w.split('-')) - 1) for w in d['chu'].split() for j, x in enumerate(w.split('-'))]; ra = []; i = 0
    am, no = d['am'].split(), d['not'].split()
    for x, het in chu:
        dau = '' if not any(c.isalpha() for c in x) else None
        if dau == '':   # dấu gạch đứng riêng, như E - I - E
            ra[-1][0] += x + ' '; continue
        # một chữ cái nhiều âm tiết (W): âm và nốt ngăn bằng |
        for q, (a, n) in enumerate(zip(am[i].split('|'), no[i].split('|'))):
            n = n.split(':'); ra.append([(x + (' ' if het else '')) if q == 0 else '', a, cung(n[0]), float(n[1]) if len(n) > 1 else 1.])
        i += 1
    return ra

def chia(n, con):
    """Chia số khung cho dấu nhấn và nguyên âm của một nốt; nốt dài thì ngân ở đầu nguyên âm, vì ngân ở cuối dễ nghe thành lặp âm."""
    n = n.astype(int)
    if con > n.sum(): return n + np.r_[con - n.sum(), np.zeros(len(n) - 1, int)]
    g = np.maximum(1, np.floor(n / n.sum() * con)).astype(int); g[-1] = max(1, g[-1] + con - g.sum()); return g

def hat_dong(chay, at, phach, doi, them=0, tocdo=.8):
    """Hát một dòng. Trả về tiếng và vị trí (giây) của phách đầu trong tiếng đó."""
    tok, dau, nhan, sau = [], [], [], []   # vị trí của phụ âm đầu, phần ngân (dấu nhấn và nguyên âm), phụ âm cuối trong mỗi âm tiết
    for k, (_, am, _, _) in enumerate(at):
        if them and not set(am) & set('ˈˌ') and 'ᵊ' not in am:   # nhấn nhẹ cả âm tiết không nhấn
            q = next(q for q, c in enumerate(am) if c in NGUYEN); am = am[:q] + 'ˌ' + am[q:]
        i = next(q for q, c in enumerate(am) if c in 'ˈˌ' or c in NGUYEN); j = max(q for q, c in enumerate(am) if c in NGUYEN) + 1
        if k and at[k - 1][0].endswith(' '): tok.append(' '); khe = 1
        else: khe = 0
        n = len(tok); tok += am; dau.append(range(n - khe, n + i)); nhan.append(range(n + i, n + j)); sau.append(range(n + j, n + len(am)))
    tok.append('.')
    # Đọc câu ở nhịp thường để biết độ dài, độ mạnh và chỗ rung dây thanh của từng âm. Khi hát: phụ âm giữ gần như cũ, nguyên âm ngân cho đủ nốt
    dn, fn, mn = chay(tok, tocdo); dai = lambda r: [int(dn[1 + x]) for x in r]; dur = np.zeros(len(tok) + 2, int); dur[0] = dn[0]; dur[-2:] = dn[-2:]
    dur[0] = 8; truoc = 8 + sum(dai(dau[0])); dur[[1 + x for x in dau[0]]] = dai(dau[0]); t = 0.; moc = []
    for a in at: moc.append(round(truoc + t * phach * 40)); t += a[3]
    het = round(truoc + t * phach * 40)
    for k, a in enumerate(at):
        cuoi = k == len(at) - 1; tiep = het - max(3, round(.14 * a[3] * phach * 40)) if cuoi else moc[k + 1]
        cd = [1 + x for x in [*sau[k], *([] if cuoi else dau[k + 1])]]; v = [1 + x for x in nhan[k]]; trong = tiep - moc[k]; c = dn[cd].astype(int).copy()
        while len(c) and c.sum() > trong * .6 and c.max() > 1: c[c.argmax()] -= 1
        dur[cd] = c; con = max(len(v), trong - c.sum()); dur[v] = chia(dn[v], con)
    a0, b0 = 2 * np.r_[0, np.cumsum(dn)], 2 * np.r_[0, np.cumsum(dur)]; N = b0[-1]; manh = np.empty(N); rung = np.empty(N, bool)
    ngan = {1 + x for r in nhan for x in r}; muc = np.median([mn[a0[i]:a0[i + 1]].max() for i in ngan])
    for i in range(len(dur)):
        o, k, L = a0[i], a0[i + 1] - a0[i], b0[i + 1] - b0[i]; h = k // 2
        u = np.r_[np.arange(h), np.full(L - k, (k - 1) / 2), np.arange(h, k)] if L > k else np.linspace(0, k - 1, L)
        manh[b0[i]:b0[i + 1]] = np.interp(u, np.arange(k), mn[o:o + k]); rung[b0[i]:b0[i + 1]] = np.interp(u, np.arange(k), fn[o:o + k] > 90) > .5
        if i in ngan and L > 8: q = manh[b0[i] + 2:b0[i + 1] - 3]; np.maximum(q, muc - .4, out=q)
    manh = np.convolve(np.pad(manh, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
    # cao độ: các nốt nối nhau mượt trong khoảng 60 ms, nốt dài có ngân rung nhẹ
    c = np.zeros(N); bien = [0] + [b0[1 + (dau[k][0] if len(dau[k]) else nhan[k][0])] for k in range(1, len(at))] + [N]
    for k, a in enumerate(at): c[bien[k]:bien[k + 1]] = a[2] + doi
    w = np.hanning(9); w /= w.sum(); c = np.convolve(np.pad(c, 4, 'edge'), w, 'valid')
    for k, a in enumerate(at):
        L = int(a[3] * phach * 80); u = np.arange(L) / 80
        if L / 80 > .5: q = c[2 * moc[k]:2 * moc[k] + L]; q += (np.clip((u - .3) / .3, 0, 1) * .2 * np.sin(2 * np.pi * 5.4 * u))[:len(q)]
    return chay(tok, 1, dur, np.where(rung, hz(c), 6), manh), truoc / 40

NANG = 3      # hát thấp hơn bấy nhiêu nửa cung rồi nâng cả giọng lên: nốt cao bớt rè, giọng trong như trẻ em
SOM = .065    # tiếng mô hình phát ra sớm hơn vị trí âm vị chừng này giây
def hat_cau(chay, at, phach, doi, kieu=()):
    k = 2 ** (NANG / 12); x, le = hat_dong(chay, at, phach * k, doi - NANG, *kieu); n = len(x); m = round(n / k)
    return np.fft.irfft(np.fft.rfft(x)[:m // 2 + 1], m) * m / n, (le - SOM) / k

# ---------- Nhạc đệm: hộp nhạc chơi giai điệu nhỏ, đàn gảy hợp âm, bass, tiếng gõ nhẹ ----------
def dat(ra, x, t, to):
    i = int(t * SR); n = min(len(x), len(ra) - i)
    if n > 0: ra[i:i + n] += x[:n] * to
def hop_nhac(m, dai=1.4):
    t = np.arange(int(dai * SR)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 4) + .35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9) + .12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 18)) * np.minimum(1, t * 400)
def day_gay(m, dai=1.1, rng=np.random.default_rng(5)):
    n = int(round(SR / hz(m))); b = rng.uniform(-1, 1, n); b = np.convolve(np.r_[b, b], np.ones(3) / 3, 'same')[:n]; o = np.empty(int(dai * SR)); 
    for i in range(0, len(o), n):
        k = min(n, len(o) - i); o[i:i + k] = b[:k]; b = .497 * (b + np.roll(b, 1))
    return o * np.minimum(1, np.arange(len(o))[::-1] / 2400)
def tram(m, dai=.7):
    t = np.arange(int(dai * SR)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 3.5) * np.minimum(1, t * 120)
def go(rng=np.random.default_rng(3)):
    n = int(.05 * SR); x = np.diff(rng.normal(size=n + 1)); return x * np.exp(-np.arange(n) / SR * 90) * .4
HOP = {'C': (48, [0, 4, 7]), 'F': (53, [0, 4, 7]), 'G': (43, [0, 4, 7]), 'Am': (45, [0, 3, 7]), 'Bb': (46, [0, 4, 7])}

def lam(chay, b):
    ph = 60 / b['bpm']; D = [tach(d) for d in b['dong']]; tong = sum(a[3] for d in D for a in d); doi = b['doi']; nh = b['nhip']; hop = b['hop'].split()
    # dạo đầu: hai ô nhịp cuối của giai điệu bằng hộp nhạc, trừ phần lấy đà
    phang = [(a[2], a[3]) for d in D for a in d]; dao = 2 * nh if nh != 6 else 12; dao_ph = dao - b['lay'] if b['lay'] else dao
    T0 = .15 + dao_ph * ph; dai = T0 + tong * ph + 1.6; giong = np.zeros(int(dai * SR)); nhac = np.zeros(int(dai * SR)); gio = []; p = 0.
    for d, at in zip(b['dong'], D):
        x, le = hat_cau(chay, at, ph, doi, d.get('kieu', ())); x = x / np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) * .16; t0 = T0 + p * ph; dat(giong, x, t0 - le, 1); q = p; am = []
        for a in at:
            if a[0]: am.append([a[0], round(T0 + q * ph, 2)])
            q += a[3]
        gio.append(dict(a=round(t0, 2), z=round(T0 + q * ph, 2), am=am)); p = q
    t = p = 0.
    for m, n in phang: dat(nhac, hop_nhac(m + doi + 12), T0 + p * ph, .055); p += n
    # dạo đầu lấy từ cuối bài
    c = tong; duoi = []
    for m, n in reversed(phang):
        if tong - c >= dao_ph: break
        c -= n; duoi.append((m, c))
    for m, c in duoi:
        s = .15 + (c - (tong - dao_ph)) * ph
        if s >= .1: dat(nhac, hop_nhac(m + doi + 12), s, .16)
    moi = b['moi']; bat = T0 + b['lay'] * ph; dau = -round(dao / moi)
    for i in range(dau, len(hop)):
        ten = hop[i] if i >= 0 else hop[i + len(hop)]; g, q = HOP[ten]; g += doi; s = bat + i * moi * ph
        if s < .1: continue
        dat(nhac, tram(g if g > 40 else g + 12), s, .13)
        if i == len(hop) - 1:
            for k, z in enumerate(q): dat(nhac, day_gay(g + 12 + z, 1.6), s + k * .04, .16)
            continue
        for u in ([1] if moi == 2 else [1, 2]):   # đàn gảy vào phách nhẹ
            for k, z in enumerate(q): dat(nhac, day_gay(g + 12 + z), s + u * ph + k * .012, .10)
        for u in np.arange(0, moi, .5 if ph > .45 else 1): dat(nhac, go(), s + u * ph, .05 if u % 1 else .08)
    x = giong + nhac; f = int(.5 * SR); x[-f:] *= np.linspace(1, 0, f); x = np.tanh(x * 1.5) / 1.5; x *= .9 / np.abs(x).max()
    return x, giong, nhac, dict(nhip=round(ph * (3 if nh == 6 else 1), 4), da=round(bat, 3), dong=gio)

if __name__ == '__main__':
    import soundfile as sf
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    import fcntl
    mh, ra = sys.argv[1:3]; chi = sys.argv[3].split(',') if len(sys.argv) > 3 else None; chay = mo_mo_hinh(mh); os.makedirs(ra, exist_ok=True)
    for b in json.load(open(DAY / 'bai-hat.json', encoding='utf-8')):
        if chi and b['id'] not in chi: continue
        x, g, n, d = lam(chay, b); w = f"{ra}/b_{b['id']}"
        if os.environ.get('RIENG'): sf.write(w + '-giong.wav', g, SR); sf.write(w + '-nhac.wav', n, SR)   # để nghe riêng giọng, riêng nhạc
        sf.write(w + '.wav', x, SR)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w + '.wav', '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', w + '.mp3'], check=True); os.remove(w + '.wav')
        with open(DAY / 'gio-hat.json', 'a+', encoding='utf-8') as t:   # giờ của từng chữ, để tao-giong.py gắn vào trang; khóa tệp vì có thể chạy nhiều bài cùng lúc
            fcntl.flock(t, fcntl.LOCK_EX); t.seek(0); gio = json.loads(t.read() or '{}'); gio[b['id']] = d; t.seek(0); t.truncate(); json.dump(gio, t, ensure_ascii=False, separators=(',', ':'))
        print(b['id'], round(len(x) / SR, 1), 'giây', os.path.getsize(w + '.mp3') // 1024, 'KB')
