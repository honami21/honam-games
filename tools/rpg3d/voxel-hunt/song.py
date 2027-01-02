"""장마다 세 곡인 배경음악을 게임에 넣을 꼴로 만들기.

    python3 song.py <원본 폴더> [장]          (1장은 bgm-village.mp3 bgm-field.mp3 bgm-boss.mp3, 2장부터는 이름 끝에 숫자. 한 장에 25초)

마을 곡과 우두머리 곡은 소리를 건드리지 않고 꼬리표(만든이 이름 같은 것)만 떼어 낸다.
필드 곡은 이어지는 소리(bgm-field)와 북(bgm-field-drum)으로 갈라낸다. 둘을 같은 때에 틀면 원래 곡이 된다.
이어 붙이는 자리(lap)와 크기(gain)는 hunt/music.js 의 표에 있다. 곡을 바꾸면 그 표의 숫자도 다시 재야 한다."""
import os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import median_filter, percentile_filter, uniform_filter1d

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'rpg3d', 'voxel', 'hunt', 'music'))
BARE = '-map_metadata -1 -map_chapters -1 -fflags +bitexact -id3v2_version 0 -write_id3v1 0'.split()
N, H = 4096, 1024          # 창의 너비와 걸음
TAIL = {'': 177.5, '2': 173.3}          # 장마다: 필드 곡의 끝은 새로 시작하는 처음과 겹치므로 여기서부터 잦아든다


def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)


def split(x, sr):
    """때리는 소리는 시간으로 짧고 음높이로 넓다. 그래서 시간 쪽 가운뎃값(이어지는 몫)과 음높이 쪽 가운뎃값(때리는 몫)을 견준다"""
    w = np.hanning(N + 1)[:N].astype(np.float32)
    y = np.pad(x, ((N, N), (0, 0)))
    many = 1 + (len(y) - N) // H
    at = np.arange(N)[None] + H * np.arange(many)[:, None]
    F = [np.fft.rfft(y[at, c] * w, axis=1).astype(np.complex64) for c in (0, 1)]
    M = np.sqrt(abs(F[0]) ** 2 + abs(F[1]) ** 2).T          # 음높이 x 시간
    hop = H / sr
    odd = lambda s: int(round(s / hop)) | 1
    hold = median_filter(M, size=(1, odd(.72)), mode='nearest')
    hit = median_filter(M, size=(41, 1), mode='nearest')
    # 낮은 북은 울림이 길고 음높이가 좁다. 낮은 쪽은 1초 안의 가장 여린 몫만 이어지는 소리로 본다
    low = int(np.searchsorted(np.fft.rfftfreq(N, 1 / sr), 240))
    hold[:low] = percentile_filter(M[:low], 30, size=(1, odd(1.0)), mode='nearest')
    hit[:low] = np.maximum(M[:low] - hold[:low], 0)
    # 떨거나 미끄러지는 선율(해금, 대금)은 짧아도 음높이로 좁다. 둘레보다 뚜렷이 솟은 것은 이어지는 쪽으로
    k = np.clip((M / (median_filter(M, size=(25, 1), mode='nearest') + 1e-9) - 1.7) / 1.6, 0, 1)
    k = k * k * (3 - 2 * k)
    k[:low] = 0
    hold = np.maximum(hold, M * k)
    m = (hold ** 2 / (hold ** 2 + hit ** 2 + 1e-12)) ** .9 * np.where(M > hold * 1.25, np.minimum(1, hold * 1.25 / (M + 1e-9)) ** 1.2, 1)
    m = uniform_filter1d(uniform_filter1d(m, 3, axis=1), 3, axis=0)
    o, s = np.zeros_like(y), np.zeros(len(y), np.float32)
    t = [np.fft.irfft(f * m.T, axis=1).astype(np.float32) * w for f in F]
    for i in range(many):
        s[i * H:i * H + N] += w * w
        for c in (0, 1):
            o[i * H:i * H + N, c] += t[c][i]
    calm = (o / np.maximum(s, 1e-6)[:, None])[N:N + len(x)]
    return calm, x - calm


def main(src, era=''):
    os.makedirs(OUT, exist_ok=True)
    for n in ('bgm-village' + era, 'bgm-boss' + era):
        ffmpeg('-i', os.path.join(src, n + '.mp3'), '-map', '0:a', '-c', 'copy', *BARE, os.path.join(OUT, n + '.mp3'))
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, 'a.wav')
        ffmpeg('-i', os.path.join(src, f'bgm-field{era}.mp3'), '-map', '0:a', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', wav)
        sr, x = wavfile.read(wav)
        for part, n, rate in zip(split(x.astype(np.float32) / 32768, sr), (f'bgm-field{era}', f'bgm-field{era}-drum'), ('160k', '128k')):
            wavfile.write(wav, sr, (np.clip(part, -1, 1) * 32767).astype(np.int16))
            ffmpeg('-i', wav, '-af', f'afade=t=out:st={TAIL[era]}:d={len(x) / sr - TAIL[era]:.2f}', '-c:a', 'libmp3lame', '-b:a', rate, *BARE, os.path.join(OUT, n + '.mp3'))


if __name__ == '__main__':
    main(*sys.argv[1:])
