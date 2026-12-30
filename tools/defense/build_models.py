# -*- coding: utf-8 -*-
"""얼음기지 방어전: 게임에 나오는 모형 전부를 만드는 블렌더 스크립트.

  uv venv -p 3.13 <폴더> && uv pip install -p <폴더> bpy==5.3.1
  <폴더>/bin/python tools/defense/build_models.py                  모두 (약 40초)
  <폴더>/bin/python tools/defense/build_models.py -- --only units  묶음 하나만 (units ice grass river desert space)

  towers.py  포탑 7종 + ships.py  비행선 14종  → defense/models/blend/units.json
  maps.py    맵 5곳(땅, 길, 장식, 입구, 기지)  → defense/models/blend/<맵>.json
고친 뒤에는 defense/blend.js 의 V(파일 뒤에 붙는 숫자)를 올려야 새 모형이 받아진다.
"""
import os, sys, time
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import parts
only = set((parts.arg('--only') or '').split(',')) - {''}; t = time.time()
if not only or 'units' in only:
    import towers, ships
    towers.build(); ships.build()
if not only or only - {'units'}:
    import maps
    maps.build([m for m in ('ice', 'grass', 'river', 'desert', 'space') if not only or m in only])
out = parts.export_sets(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'defense', 'models', 'blend'))
print('@@', round(time.time() - t, 1), '초', out)
if parts.arg('--list'): print({k: v for k, v in parts.res['tris'].items()})
