# Gives each drawing its white cut-out edge. usage: edge.py outdir sheet.png cols names...
import sys,os,glob,numpy as np
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
out,sheet,C=sys.argv[1],sys.argv[2],int(sys.argv[3]); names=sys.argv[4:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.environ.get('PNG','png')+'/*.png'))
os.makedirs(out,exist_ok=True)
P=120
def far(m,r): return nd.distance_transform_edt(~m)<=r
def one(n):
    im=Image.open(os.environ.get('PNG','png')+f'/{n}.png').convert('RGBA'); a=np.asarray(im)[...,3]
    ink=np.pad(a>90,P); g=far(ink,17+85); g=nd.distance_transform_edt(g)>85; g=nd.binary_fill_holes(g)
    g=(nd.gaussian_filter(g.astype(float),9)>.5)|far(ink,12)
    al=nd.gaussian_filter((nd.gaussian_filter(g.astype(float),3)>.5).astype(float),1.4)
    bg=Image.fromarray(np.dstack([np.full(al.shape+(3,),255,'uint8'),(al*255).round().astype('uint8')]),'RGBA')
    bg.alpha_composite(im,(P,P)); x0,y0,x1,y1=bg.getchannel('A').point(lambda v:255*(v>8)).getbbox()
    c=bg.crop((x0,y0,x1,y1)); w,h=c.size; s=max(w,h); q=Image.new('RGBA',(s,s),(255,255,255,0)); q.paste(c,((s-w)//2,(s-h)//2))
    q=q.resize((448,448),Image.LANCZOS); q.save(f'{out}/{n}.webp',quality=82,alpha_quality=90,method=5); return q
with ThreadPoolExecutor(3) as p: R=list(p.map(one,names))
q=1600//C; o=Image.new('RGB',(C*q,(len(names)+C-1)//C*q),(196,226,246))
for i,m in enumerate(R): m=m.resize((q-12,q-12),Image.LANCZOS); o.paste(m,(i%C*q+6,i//C*q+6),m)
o.save(sheet); print(len(names),sum(os.path.getsize(f'{out}/{n}.webp') for n in names)//1024,'KB')
