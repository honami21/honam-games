"""비교 그림 두 장: voxel-vs-picture.jpg(그림 위, 복셀 아래), voxel-vs-dot.jpg(도트판 위, 복셀판 아래)"""
from PIL import Image, ImageDraw, ImageFont
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',n); D='/mnt/project-files/rpg-3d/voxel/'; BG=(24,20,29); INK=(244,234,214); R='/mnt/project-files/rpg-3d/dot/reference/'
def sheet(rows,cols,size,out,heads=None):
    w,h=size; g=12; L=56; top=54 if heads else g; W=g+len(cols)*(w+g); H=top+len(rows)*(L+h+g)+0; o=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(o)
    if heads:
        for i,t in enumerate(heads): f=F(26); b=d.textbbox((0,0),t,font=f); d.text((g+i*(w+g)+(w-b[2]+b[0])/2-b[0],(top-(b[3]-b[1]))/2-b[1]+4),t,font=f,fill=INK)
    for j,(name,files) in enumerate(rows):
        y=top+j*(L+h+g); f=F(32); b=d.textbbox((0,0),name,font=f); d.text((g+4,y+(L-(b[3]-b[1]))/2-b[1]),name,font=f,fill=(255,200,96))
        for i,p in enumerate(files): o.paste(Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS),(g+i*(w+g),y+L))
    o.save(D+out,quality=90,subsampling=0); print(out,o.size)
sheet([('레퍼런스 그림',[R+'village-day.png',R+'village-night.png']),('복셀 시험판 첫 화면',['/tmp/w/big_d.png','/tmp/w/big_n.png'])],[0,1],(1281,648),'voxel-vs-picture.jpg')
sheet([('도트판',[f'/tmp/w/{n}.png' for n in ('dw_a','dw_0','dr_0')]),('복셀판',[f'/tmp/w/cx{i}.png' for i in range(3)])],[0,1,2],(960,486),'voxel-vs-dot.jpg',['100마리에게 에워싸였을 때','돌려 베기','용기 폭발'])
