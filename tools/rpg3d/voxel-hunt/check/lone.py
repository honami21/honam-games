import re, glob, collections
D='/home/user/honam-games/rpg3d/voxel/hunt/'
src={f.split('/')[-1]:open(f,encoding='utf8').read() for f in sorted(glob.glob(D+'*.js'))}
strip=lambda s: re.sub(r'//[^\n]*|/\*.*?\*/','',s,flags=re.S)
code={k:strip(v) for k,v in src.items()}
al='\n'.join(code.values()); cnt=collections.Counter(re.findall(r'[A-Za-z_$][\w$]*',al))
for f,s in code.items():
    # 내보낸 것: 다른 파일에서 쓰는지
    names=set()
    for m in re.finditer(r'export (?:const|let|function|class|async function) ',s):
        rest=s[m.end():]; 
        if 'function' in m.group() or 'class' in m.group(): names.add(re.match(r'[\w$]+',rest).group()); continue
        depth=0; cur=''; 
        for ch in rest:
            if ch in '([{': depth+=1
            elif ch in ')]}': depth-=1
            if ch==';' and depth==0: break
            cur+=ch
        depth=0; part=''; parts=[]
        for ch in cur:
            if ch in '([{': depth+=1
            elif ch in ')]}': depth-=1
            if ch==',' and depth==0: parts.append(part); part=''
            else: part+=ch
        parts.append(part)
        for p in parts:
            q=re.match(r'\s*([\w$]+)\s*=',p)
            if q: names.add(q.group(1))
    lone=[n for n in names if cnt[n]==1]
    only=[n for n in names if cnt[n]>1 and not any(re.search(r'(?<![\w$])'+re.escape(n)+r'(?![\w$])',code[o]) for o in code if o!=f)]
    meth=[m for m in re.findall(r'^\s{2}(?:static |async |get |set )?([A-Za-z_]\w*)\([^)]*\) \{',s,flags=re.M) if cnt[m]==1 and m not in('constructor',)]
    obj=[m for m in re.findall(r'(?<![\w$.])([A-Za-z_]\w*)(?:: (?:\([^)]*\)|\w+) =>|\([^()]*\) \{)',s) if cnt[m]==1 and m not in ('if','for','while','switch','catch','function','constructor')]
    if lone or only or meth or obj: print(f,'| 아무도 안 씀:',' '.join(sorted(set(lone))),'| 제 파일에서만(export 불필요):',' '.join(sorted(only)),'| 안 부르는 메서드:',' '.join(sorted(set(meth+obj))))
