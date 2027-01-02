# 네 직업이 대나무 장군을 잡는 시간: bash bb5.sh "씨앗 …" 나오는 파일
cd /tmp/w; out=${2:-bb5.txt}; rm -f $out
{ for s in $1; do for l in whirl quake gust dash gore; do echo "sword $l $s sword2"; done; for l in rain pierce fan trap hawk; do echo "bow $l $s bow2"; done; for l in bolt ice fire star soul; do echo "mage $l $s staff2"; done; for l in thorn disc ram stomp flag; do echo "tank $l $s blade2"; done; done; } | xargs -P 3 -L 1 bash -c 'CLS=$0 timeout 170 node lordb.js deep $1 $2 17 "{\"real\":10,\"turned\":0,\"en\":5,\"nogods\":1,\"wpn\":\"$3\",\"sec\":170}" 2>&1 | grep -E "win|Error" | tail -1 | grep -o "\"who.*hurt\":[0-9]*\|\"by.*" | tr "\n" " " | cut -c1-420 | sed "s/^/$0 /" >> /tmp/w/'$out'; echo >> /tmp/w/'$out
echo done >> $out
