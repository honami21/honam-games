#!/bin/bash
# trk.sh 가지 초 체력곱 씨앗 '더할것(track 포함)'
timeout 100 node builds.js "$1" "$2" "$3" 8 "$4" "$5" | grep '^{' | python3 -c "
import sys,json
for l in sys.stdin:
    i=l.rfind('}'); d=json.loads(l[:i+1]); t=d.pop('track'); print(d)
    print('\n'.join(t))"
