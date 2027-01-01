# 다섯 신의 몫: 같은 가지(회오리)로 불만 바꿔 가며 90초씩
i=0; for f in fire wood earth metal water; do for s in 7 21; do timeout 110 node builds.js whirl:0 75 1 8 $s "{\"flame\":\"$f\",\"page\":\"paddy\"}" 2>&1 | grep who | sed "s/^/$f /" > /tmp/w/gb_${f}_$s.txt & i=$((i+1)); [ $((i%4)) = 0 ] && wait; done; done; wait; cat /tmp/w/gb_*.txt | sed 's/"cast.*"lost"/ "lost"/'
