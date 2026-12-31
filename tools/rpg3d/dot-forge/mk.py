"""Agent Sprite Forge(eight_ways.py)에 넘길 검사와 도깨비의 밑틀. python mk.py 를 돌리면 hero.json, goblin.json 이 나온다"""
import json, math, numpy as np
K=1.12; CX,CY=34,30
def p(x,y,z): return [round(CX+x*K,1), round(CY-z*K,1), round(y*K,1)]
def r(*a): return [round(v*K,1) for v in a] if len(a)>1 else round(a[0]*K,1)
class B:
    def __init__(s): s.P=[]
    def rod(s,of,n,c,a,b,ra,rb=None,**k): s.P.append(dict(name=n,color=c,rod=[p(*a),p(*b)],radius=[r(ra),r(rb or ra)],of=of,**k))
    def ball(s,of,n,c,a,q,**k): s.P.append(dict(name=n,color=c,ball=p(*a),radius=[r(q[0]),r(q[2]),r(q[1])] if isinstance(q,tuple) else r(q),of=of,**k))
SK,NV,YL,PT,BT,WR,CP,HR,HN,ST,WD,FI='#d98a5a','#34438a','#e8a43a','#554c62','#7c4a38','#e6d8be','#332c44','#2f2840','#f4e6c4','#b4bad0','#6e4436','#5cc8ff'
def hero():
    b=B(); H=16.4
    for of,x in (('leg',3.3),):
        b.rod(of+' thigh','trousers',PT,(x,H,0),(x,H-6,0),3.6,4.2); b.rod(of+' shin','trousers',PT,(x,H-7,0),(x,H-9.6,0),4.1,3.3); b.rod(of+' shin','leg wraps',WR,(x,H-10.2,0),(x,H-11.6,0),2.6); b.rod(of+' foot','boots',BT,(x,4.4,-.4),(x,2.6,-.2),2.8); b.rod(of+' foot','boots',BT,(x,2.2,-.6),(x,2.0,3.6),2.6,2.3)
    b.ball('body','tunic',NV,(0,17,0),(6.2,3.6,3.8)); b.ball('body','tunic',NV,(0,23.5,0),(6.4,6.5,4.0)); b.rod('body','neck',SK,(0,29,0),(0,32,0),2.4)
    for y,n,c in ((18.8,'sash gold',YL),(20.6,'sash navy','#26306a'),(22.2,'sash gold',YL)): b.P.append(dict(name=n,color=c,ball=p(0,y,0),radius=[r(6.6),r(4.3),r(.95)],of='body'))
    b.rod('sash','sash gold',YL,(2.8,19,4.0),(3.4,10.4,4.8),1.5,1.9)
    b.rod('arm','bare arms',SK,(6.8,28.6,0),(7.8,23.4,0),2.7,2.3); b.ball('arm','blue flame marks',FI,(8.9,26,.8),(1.6,2.0,1.5),mark=True)
    b.rod('hand','arm wraps',WR,(7.9,22.4,0),(8.4,18.6,.3),2.3,2.2); b.ball('hand','fists',SK,(8.5,16.6,.4),2.6)
    b.P.append(dict(name='hood of the cape',color=CP,ball=p(0,29.4,-.5),radius=[r(7.4),r(5.0),r(2.5)],of='body')); b.ball('body','white brooch',HN,(0,28,4.4),1.5); 
    b.P.append(dict(name='torn cape',color=CP,prism=[[p(-6.4,0,0)[0],r(29.5)],[p(6.4,0,0)[0],r(29.5)],[p(8.6,0,0)[0],r(8.5)],[p(5.6,0,0)[0],r(10.8)],[p(3.4,0,0)[0],r(7.6)],[p(.4,0,0)[0],r(10.4)],[p(-2.6,0,0)[0],r(7.4)],[p(-5.4,0,0)[0],r(10.6)],[p(-8.6,0,0)[0],r(8.4)]],along='y',**{'from':round(CY+3.6*K,1),'to':round(CY+5.6*K,1)},of='cape'))
    b.ball('head','face',SK,(0,38.2,.6),(6.4,6.2,6.0)); b.rod('head','ears',SK,(5.8,37.8,0),(10,39.6,-.8),1.6,.8,mirror='x')
    for x,y,z,q in ((0,41.4,-2.4,7.0),(0,37.6,-4,6.4),(4.6,43,-1,4.0),(-4.6,43,-1,4.0),(6.6,41,-2,3.2),(-6.6,41,-2,3.2),(6.2,34.6,-3.6,2.9),(-6.2,34.6,-3.6,2.9),(3.4,45.4,2.4,2.5),(-3.4,45.4,2.4,2.5),(0,45.2,3.2,2.6),(0,46.4,-1.4,4)): b.ball('head','curly hair',HR,(x,y,z),q)
    b.rod('head','small ivory horns',HN,(3.7,46,3.6),(4.9,48.6,3.9),1.7,1.4,mirror='x'); b.rod('head','small ivory horns',HN,(4.9,48.6,3.9),(4.4,51.4,4.1),1.3,.7,mirror='x')
    for s in (1,-1): b.ball('head','eyes','#2a1526',(s*2.6,38.6,6.2),(1.0,1.3,1.6),mark=True)
    # 대검: 오른손, 앞과 아래로
    h=np.array([-8.6,16.4,.4]); d=np.array([-.16,-.36,.92]); d/=np.linalg.norm(d); u=np.array([-.05,.92,.36]); u/=np.linalg.norm(u); q=lambda t,v=0:tuple(h+d*t+u*v)
    b.rod('right sword','sword grip',WR,q(-4),q(4),1.2); b.rod('right sword','sword wood back',WD,q(4.5,1.2),q(26,1.0),1.7,1.5); b.rod('right sword','sword steel edge',ST,q(4.5,-1.5),q(27,-1.0),1.7,1.0); b.rod('right sword','sword rope','#cc9c58',q(6),q(7.4),2.9)
    for t in (12,16,20): b.rod('right sword','blue flame marks',FI,q(t,1.2),q(t+1.6,1.2),2.0,mark=True)
    J={'body':{'at':p(0,16.4,0)},'head':{'at':p(0,31.6,0)},'arm':{'at':p(6.8,28.6,0),'pair':True,'swings':20},'hand':{'at':p(7.9,22.6,0),'on':'arm','pair':True,'swings':8},'right sword':{'at':[round(v,1) for v in p(*h)],'on':'right hand'},'cape':{'at':p(0,29,-4),'hangs':12},'sash':{'at':p(2.8,19,4),'hangs':6},'leg':{'hip':p(3.3,H,0),'knee':p(3.3,H-7,0),'ankle':p(3.3,3.4,0),'pair':True}}
    def po(body,head,ra,rh,sw,la,lh,cape,feet,hip=0): return {'body':body,'head':head,'right arm':ra,'right hand':rh,'right sword':sw,'left arm':la,'left hand':lh,'cape':cape,'feet':{'left leg':feet[0],'right leg':feet[1]},'hip':hip}
    L=[[5,0,0],[-4,0,0]]; W=[[2,0,0],[-4,0,0]]
    cut=[po([-4,0,-16],[2,0,12],[-95,0,-8],[-40,0,0],[10,0,0],[-30,0,0],[-40,0,0],[6,0,0],W,0),po([-10,0,-20],[4,0,16],[-172,0,-6],[-34,0,0],[0,0,0],[-120,0,16],[-50,0,0],[2,0,0],W,1),po([10,0,4],[-4,0,0],[-120,0,6],[-6,0,0],[48,0,0],[-90,0,24],[-30,0,0],[30,0,0],L,-1),po([22,0,14],[-14,0,-8],[-62,0,10],[-4,0,0],[62,0,0],[-50,0,30],[-26,0,0],[38,0,0],L,-2),po([24,0,18],[-14,0,-10],[-44,0,12],[-6,0,0],[56,0,0],[-36,0,26],[-30,0,0],[24,0,0],L,-2),po([10,0,6],[-6,0,-4],[-30,0,4],[-24,0,0],[20,0,0],[-16,0,8],[-24,0,0],[12,0,0],W,-1)]
    return {'name':'hero','size':[68,72,62],'look':'a goblin swordsman of Korean folk tales: two small ivory horns, big black curly hair, pointed ears, amber eyes, sleeveless navy jacket with a pale crossed collar, wide sash striped gold and navy with a hanging end, torn black cape fastened with a white round brooch, glowing blue flame tattoo on both bare upper arms, white bandages on forearms and shins, wide dark grey trousers, sturdy brown boots, a broad great sword, one half dark wood bound with rope and small blue flames, the other half a chipped steel edge, in the right hand','joints':J,'parts':b.P,'mirror':True,'moves':{'stand':{},'walk':{'step':3,'beat':5,'lift':3},'cut':{'poses':cut,'ticks':[5,7,2,3,7,6],'loop':False,'events':{'3':'hit'}}}}
def goblin():
    b=B(); R='#d2463c'; x=4.0; H=9.4
    b.rod('leg thigh','red skin',R,(x,H,0),(x,5,0),3.6,3.1); b.rod('leg foot','red skin',R,(x,3,-.4),(x,2.6,3),2.8,2.7)
    b.ball('body','red skin',R,(0,17,.4),(8.2,8.0,6.6)); b.ball('body','tiger skin loincloth','#e09a3a',(0,10.6,.2),(7.8,3.8,6.4))
    for a in range(0,360,60): b.ball('body','tiger stripes','#4a2c2a',(7.4*math.cos(math.radians(a+20)),10.6,6*math.sin(math.radians(a+20))),(1.0,2.6,1.4),mark=True)
    b.rod('arm','red skin',R,(8.4,21,0),(10.4,16.4,0),3.2,2.9); b.rod('hand','red skin',R,(10.6,15.6,0),(10.8,12.2,.4),2.9,3.1); b.ball('hand','fists',R,(10.8,11,.6),3.5)
    b.ball('head','face',R,(0,30,.8),(9.4,7.6,7.4)); b.rod('head','ears',R,(8.6,30,0),(12.4,32,-.6),2.1,1.1,mirror='x'); b.ball('head','nose','#b8382f',(0,29,8),2.0)
    for X,y,z,q in ((0,33.6,-2.8,8.0),(0,29.4,-4.6,7.2),(5.6,35,-1,4.8),(-5.6,35,-1,4.8),(8.2,31.6,-3,3.4),(-8.2,31.6,-3,3.4),(4.4,38,1.6,3),(-4.4,38,1.6,3),(0,38.4,0,4)): b.ball('head','shaggy hair','#3a2a30',(X,y,z),q)
    b.rod('head','ivory horn',HN,(0,37.6,3.8),(.4,42,4.4),2.8,2.0); b.rod('head','ivory horn',HN,(.4,42,4.4),(1,45.4,4.4),1.8,.8)
    for s in (1,-1): b.ball('head','eyes','#fff0d0',(s*3.4,31.4,7.6),(1.8,1.5,2),mark=True)
    b.rod('head','mouth with two tusks','#4a1220',(-3.2,25.8,7.2),(3.2,25.8,7.2),1.0,mark=True)
    h=np.array([-10.8,11,.6]); d=np.array([-.34,.86,.38]); d/=np.linalg.norm(d); q=lambda t:tuple(h+d*t)
    b.rod('right club','wooden club',WD,q(-3.5),q(6),1.4,1.7); b.rod('right club','wooden club',WD,q(6),q(16),2.5,3.9)
    e=np.cross(d,[0,0,1.]); e/=np.linalg.norm(e); f=np.cross(d,e)
    for t in (9,12.5,15.5):
        for a in range(0,360,90): c=h+d*t+(e*math.cos(math.radians(a+t*9))+f*math.sin(math.radians(a+t*9)))*(3.0+(t-9)*.12); b.ball('right club','iron studs',ST,tuple(c),1.15)
    J={'body':{'at':p(0,10,0)},'head':{'at':p(0,24,0)},'arm':{'at':p(8.4,21,0),'pair':True,'swings':22},'hand':{'at':p(10.5,16,0),'on':'arm','pair':True,'swings':8},'right club':{'at':p(*h),'on':'right hand'},'leg':{'hip':p(x,H,0),'ankle':p(x,3.2,0),'pair':True}}
    F={'left leg':[0,0,0],'right leg':[0,0,0]}; G={'left leg':[3,0,0],'right leg':[-2,0,0]}
    po=lambda bo,he,ra,rh,cl,la,ft,hi=0:{'body':bo,'head':he,'right arm':ra,'right hand':rh,'right club':cl,'left arm':la,'feet':ft,'hip':hi}
    sw=[po([-6,0,-10],[4,0,6],[-70,0,0],[-40,0,0],[0,0,0],[-20,0,0],F),po([-14,0,-14],[8,0,10],[-160,0,0],[-30,0,0],[0,0,0],[-50,0,0],F,1),po([14,0,6],[-6,0,-4],[-100,0,8],[-6,0,0],[60,0,0],[10,0,0],G,-1),po([26,0,12],[-14,0,-6],[-48,0,10],[-4,0,0],[88,0,0],[30,0,0],G,-1),po([10,0,4],[-6,0,-2],[-24,0,4],[-10,0,0],[34,0,0],[10,0,0],F)]
    return {'name':'goblin','size':[68,64,56],'look':'a small stout red goblin of Korean folk tales: one ivory horn, shaggy dark hair, big round head, round white eyes with small pupils under angry brows, two small tusks, bare red skin, a loincloth of yellow tiger skin with dark stripes, a wooden club with iron studs in the right hand','joints':J,'parts':b.P,'mirror':True,'moves':{'stand':{},'swing':{'poses':sw,'ticks':[6,9,2,7,7],'loop':False,'events':{'3':'hit'}}}}
for n,f in (('hero',hero),('goblin',goblin)): json.dump(f(),open(n+'.json','w'),indent=1)
