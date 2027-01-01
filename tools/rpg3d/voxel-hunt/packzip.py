"""사용자 컴퓨터의 "복셀판" 폴더에 보낼 코드 묶음(모형 .bin 은 뺀다): python3 packzip.py <나올 zip> <묶은 game.js>"""
import glob, os, subprocess, sys, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
KEEP = ['tools/rpg3d/voxel-hunt', *(f'rpg3d/voxel/{p}.html' for p in ('village', 'field', 'paddy', 'hunt')), 'rpg3d/voxel/hunt', 'rpg3d/voxel/font']


def main(out, game):
    out, game = os.path.abspath(out), os.path.abspath(game)
    os.chdir(ROOT)
    f = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files', *KEEP], capture_output=True, text=True, check=True).stdout.split('\n')
    f = [p for p in f if p and not p.endswith('.bin')]
    f += ['closet/three.module.min.js', 'icons/icon-192.png', 'rpg/data.js', 'audio/bgm.js'] + [f'rpg/audio/{m}.mp3' for m in ('bgm-town', 'bgm-field', 'bgm-boss')] + sorted(glob.glob('rpg/img/m-*-0.png'))
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for p in f:
            z.write(p, p)
        z.write(game, 'game.js')
    print(len(f) + 1, round(os.path.getsize(out) / 1e6, 2), 'MB')


if __name__ == '__main__':
    main(*sys.argv[1:])
