import gzip,json,sys,struct,re
def load(p):
    b=gzip.decompress(open(p,'rb').read()); n=struct.unpack('<I',b[:4])[0]
    try: h=json.loads(b[4:4+n])
    except Exception: i=b.index(b'{'); h=json.JSONDecoder().raw_decode(b[i:i+4000000].decode('latin1'))[0]
    return h
A,B=[load(p) for p in sys.argv[1:3]]; pat=re.compile(sys.argv[3])
def cnt(v): return v.get('n') or v.get('rects') or (v['r'][1] if 'r' in v else v) if isinstance(v,dict) else v
k0=next(k for k in B if pat.search(k)); print(k0,B[k0])
for k in sorted(set(A)|set(B)):
    if pat.search(k): print(k, cnt(A.get(k,'-')), cnt(B.get(k,'-')))
