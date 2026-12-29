#!/usr/bin/env python3
"""Thu giọng đọc cho ứng dụng Bé tập nói tiếng Anh từ loi-doc.json, rồi gắn vào trang.

  python tao-giong.py lay ../../be-hoc/index.html <thư mục mp3>      lấy các đoạn đang có trong trang ra tệp mp3
  python tao-giong.py thu <thư mục mô hình> <thư mục mp3> [phần] [tổng phần] [khóa,khóa...]
  python tao-giong.py gan <thư mục mp3> ../../be-hoc/index.html
Bài hát (khóa b:) do hat.py tạo, lệnh gan gắn cả tiếng hát lẫn lời và giờ của từng chữ.

Luôn chạy lay trước, vì lệnh thu bỏ qua đoạn đã có tệp mp3 (nhiều đoạn đã được chọn từ vài lần thu). Cần: pip install numpy onnxruntime sherpa-onnx soundfile, và ffmpeg.
Thư mục mô hình có: model.onnx, af_heart.bin, config.json (Kokoro-82M), us_gold.json, us_silver.json (misaki),
và các tệp của Supertonic 3 trong st/. Xem GHI-CHU.md để biết lấy ở đâu.
"""
import json, re, subprocess, os, sys, base64, pathlib
DAY = pathlib.Path(__file__).parent
LOI = json.load(open(DAY / 'loi-doc.json', encoding='utf-8'))
MEO = 1.32   # giọng mèo (khóa c:) cao hơn giọng thường bấy nhiêu lần, tốc độ gần như giữ nguyên
VIET = dict(giong=3, tocdo=.92, buoc=12)   # giọng nữ; tăng buoc hoặc đổi tocdo khi một đoạn nghe chưa rõ
ten = lambda k: re.sub('[^a-z0-9-]', '_', k.lower())

def lay(trang, mp3):
    os.makedirs(mp3, exist_ok=True); h = open(trang, encoding='utf-8').read(); a = h.index('const TIENG = {\n') + 16
    t = json.loads('{' + h[a:h.index('\n};', a)] + '}')
    for k, v in t.items(): open(f'{mp3}/{ten(k)}.mp3', 'wb').write(base64.b64decode(v))
    print('đã lấy', len(t), 'đoạn')

def gan(mp3, trang):
    h = open(trang, encoding='utf-8').read(); a = h.index('const TIENG = {\n') + len('const TIENG = {\n'); b = h.index('\n};', a)
    bai = json.load(open(DAY / 'bai-hat.json', encoding='utf-8')); gio = json.load(open(DAY / 'gio-hat.json', encoding='utf-8'))   # bài hát do hat.py tạo
    khoa = [*LOI['en'], *LOI['vi'], *('b:' + b['id'] for b in bai)]; thieu = [k for k in khoa if not os.path.exists(f'{mp3}/{ten(k)}.mp3')]
    assert not thieu, ('thiếu tiếng', thieu)
    dong = ',\n'.join(f'{json.dumps(k, ensure_ascii=False)}: "{base64.b64encode(open(f"{mp3}/{ten(k)}.mp3", "rb").read()).decode()}"' for k in khoa)
    h = h[:a] + dong + h[b:]; a = h.index('const BAI_HAT = ['); b = h.index('];', a) + 2
    hat = [dict(id=x['id'], ten=x['ten'], vi=x['vi'], hinh=x['hinh'], **{k: gio[x['id']][k] for k in ('nhip', 'da')}, dong=[dict(t, vi=d['vi'], v=d['v'], h=d['hinh']) for d, t in zip(x['dong'], gio[x['id']]['dong'])]) for x in bai]
    h = h[:a] + 'const BAI_HAT = [\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') for x in hat) + '\n];' + h[b:]
    open(trang, 'w', encoding='utf-8').write(h); print('đã gắn', len(khoa), 'đoạn')

def thu(mh, ra, phan=0, tong=1, chi=None):
    import numpy as np, onnxruntime as ort, sherpa_onnx as so, soundfile as sf
    os.makedirs(ra, exist_ok=True)
    viec = [(n, k, t) for n in ('en', 'vi') for k, t in LOI[n].items() if (not chi or k in chi) and not os.path.exists(f'{ra}/{ten(k)}.mp3')][phan::tong]
    def cat_lang(a, sr):
        n = sr // 100; e = np.sqrt(np.convolve(a ** 2, np.ones(n) / n, 'same')); i = np.where(e > max(e.max() * .012, 1e-4))[0]
        a = a[max(0, i[0] - int(.05 * sr)):min(len(a), i[-1] + int(.12 * sr))].copy()
        f = int(.012 * sr); a[:f] *= np.linspace(0, 1, f); f = int(.06 * sr); a[-f:] *= np.linspace(1, 0, f)
        r = np.sqrt(np.mean(a ** 2)); return a * min(.11 / r, .92 / np.abs(a).max())
    def ghi(k, a, sr, kbps):
        w = f'{ra}/{ten(k)}.wav'; sf.write(w, cat_lang(a, sr), sr)
        loc = ['-af', f'asetrate={int(sr * MEO)},atempo={1.04 / MEO:.4f},aresample=24000'] if k.startswith('c:') else []
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, *loc, '-ac', '1', '-ar', '24000', '-b:a', kbps, '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', w[:-3] + 'mp3'], check=True); os.remove(w)

    if any(n == 'en' for n, _, _ in viec):   # tiếng Anh: Kokoro, giọng af_heart
        vang, bac = (json.load(open(f'{mh}/{f}.json')) for f in ('us_gold', 'us_silver')); V = json.load(open(f'{mh}/config.json'))['vocab']
        SUA = {'a': 'ɐ', 'an': 'ɐn', 'the': 'ðə', 'i': 'ˌI', 'my': 'mI', 'where': 'wˌɛɹ', 'me': 'mˌi', 'go': 'ɡˈO', 'have': 'hæv', 'chicks': 'ʧˈɪks', 'chick': 'ʧˈɪk', 'animals': 'ˈænəmᵊlz', 'these': 'ðˌiz', 'this': 'ðˌɪs', 'see': 'sˈi', 'you': 'ju', 'yay': 'jˈA', 'hooray': 'həɹˈA', "let's": 'lˌɛts', 'yummy': 'jˈʌmi', 'outside': 'ˌWtsˈId', 'found': 'fˈWnd', 'count': 'kˈWnt', 'mouth': 'mˈWθ', 'bye-bye': 'bˌI bˈI', "it's": 'ɪts', 'is': 'ɪz', 'are': 'ɑɹ', 'your': 'jʊɹ', 'show': 'ʃˈO', 'am': 'ˈæm', 'here': 'hˈɪɹ', "i'm": 'ˌIm', 'meow': 'miˈW', 'ha': 'hˈɑ', 'whee': 'wˈi'}
        def am_vi(t):
            o = ''
            for x in re.findall(r"[A-Za-z'-]+|[.,!?]|\s+", t):
                p = x.strip() and x
                if re.match('[A-Za-z]', x): p = SUA.get(x.lower()) or vang.get(x.lower()) or bac.get(x.lower()); p = p['DEFAULT'] if isinstance(p, dict) else p; assert p, x
                o += p or ' '
            return re.sub(r'ðə (?=[ˈˌ]?[æɛɪɑʌɔɜəuiAIOWY])', 'ði ', o)
        opt = ort.SessionOptions(); opt.intra_op_num_threads = 1
        S = ort.InferenceSession(f'{mh}/model.onnx', opt, providers=['CPUExecutionProvider']); nv = [i.name for i in S.get_inputs()]
        giong = np.fromfile(f'{mh}/af_heart.bin', dtype=np.float32).reshape(-1, 1, 256)
        # Mô hình hay chèn một âm thừa ở đầu lượt đọc, nên đọc kèm câu mồi "Look at this." rồi cắt bỏ
        def noi_en(t, tocdo):
            ids = [V[c] for c in 'lˈʊk æt ðˌɪs. ' + am_vi(t)]
            a = S.run(None, {nv[0]: np.array([[0, *ids, 0]], dtype=np.int64), nv[1]: giong[len(ids)], nv[2]: np.array([tocdo], dtype=np.float32)})[0].reshape(-1)
            n = 240; e = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a) - n, n)])
            for ng, dai in ((.03, 11), (.05, 9), (.08, 7)):
                q = e < e.max() * ng; cuoi = len(q) - int(np.argmax(~q[::-1])); lien = 0
                for j in range(int(np.argmax(~q)), cuoi):
                    lien = lien + 1 if q[j] else 0
                    if lien >= dai and j * n / 24000 >= .35 + .62 * .8 / tocdo:
                        while q[j]: j += 1
                        return a[max(0, (j - 6) * n):]
            raise SystemExit('không tìm thấy chỗ cắt câu mồi: ' + t)
        for n, k, t in viec:
            if n == 'en': ghi(k, noi_en(t, .58 if k[0] == 's' else .8 if k[0] in 'wp' else .85), 24000, '48k')

    if any(n == 'vi' for n, _, _ in viec):   # tiếng Việt: Supertonic 3, giọng nữ số 3
        m = so.OfflineTtsSupertonicModelConfig(*(f'{mh}/st/{f}' for f in ('duration_predictor.onnx', 'text_encoder.onnx', 'vector_estimator.onnx', 'vocoder.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin')))
        T = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=m, num_threads=1, provider='cpu')))
        for n, k, t in viec:
            if n == 'vi':
                g = so.GenerationConfig(); g.sid = VIET['giong']; g.speed = VIET['tocdo']; g.num_steps = VIET['buoc']; g.extra = {'lang': 'vi'}
                a = T.generate(t, g); ghi(k, np.array(a.samples, dtype=np.float32), a.sample_rate, '32k')
    print('xong', len(viec), 'đoạn')

if __name__ == '__main__':
    x = sys.argv[2:]
    if sys.argv[1:2] == ['thu']: thu(x[0], x[1], *(int(i) for i in x[2:4]), chi=x[4].split(',') if len(x) > 4 else None)
    elif sys.argv[1:2] == ['lay']: lay(*x)
    elif sys.argv[1:2] == ['gan']: gan(*x)
    else: print(__doc__)
