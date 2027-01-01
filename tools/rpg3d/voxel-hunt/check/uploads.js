// 그림자를 안 그리는 장에서도 망토가 제자리에 그려지는지: 주인공을 옮기며 짝수, 홀수 장을 찍어 망토의 자리를 잰다
module.exports=async T=>{const {p,log,ev}=T;await T.go('village','&go&mute&hour=12');
 const r=await ev(()=>{run(1);const up=[],gl=D.R.getContext(),old=gl.bufferSubData.bind(gl);let n=0;gl.bufferSubData=(...a)=>{n++;return old(...a)};const out=[];for(let i=0;i<8;i++){D.me.x+=.05;D.step(1/60);n=0;D.mute=false;D.draw(1/60);D.mute=true;out.push(n)}return out});log('장마다 보낸 묶음',r)};
