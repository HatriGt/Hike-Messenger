"""Cuts a sheet of finished stickers apart. usage: sheet.py sheet.png outdir names... (4 in a row, left to right)"""
import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
src,folder,names=sys.argv[1],sys.argv[2],sys.argv[3:]; os.makedirs(folder,exist_ok=True)
a=np.asarray(Image.open(src).convert('RGB')).astype(float); H,W,_=a.shape
# The sheet, the white edges and their faint shadows are all pale and grey. What can be reached from outside goes.
# A white shirt is a little warmer than the white edge around it.
warm=nd.gaussian_filter(a[...,0]-a[...,2],1.2)>4.5
pale=(a.min(2)>212)&(a.max(2)-a.min(2)<16)&~warm; lab,_=nd.label(pale); edge=set(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])-{0}; ink=~np.isin(lab,list(edge))
ink=nd.binary_fill_holes(nd.binary_opening(ink,iterations=1))
parts,n=nd.label(nd.binary_dilation(ink,iterations=2)); size=nd.sum(ink,parts,range(1,n+1)); mid=nd.center_of_mass(ink,parts,range(1,n+1))
# ROWS and COLS say where one sticker ends and the next begins, in pixels.
R=[int(x) for x in os.environ['ROWS'].split()]; C=[[int(x) for x in r.split()] for r in os.environ['COLS'].split('/')]
import bisect
cells={}
for i in range(n):
    if size[i]<40: continue
    y,x=mid[i]; r=bisect.bisect(R,y); c=bisect.bisect(C[r],x); cells.setdefault(r*4+c,[]).append(i+1)
for k,name in enumerate(names):
    m=np.isin(parts,cells[k])&ink; m2=nd.binary_dilation(m,iterations=2)
    al=nd.gaussian_filter(m2.astype(float),.6); q=Image.fromarray(np.dstack([a,al*255]).round().astype('uint8'),'RGBA'); box=Image.fromarray((m2*255).astype('uint8')).getbbox(); q=q.crop(box)
    s=max(q.size); o=Image.new('RGBA',(s,s),(255,255,255,0)); o.paste(q,((s-q.width)//2,(s-q.height)//2)); z=Image.new('RGBA',(980,980),(255,255,255,0)); z.paste(o.resize((900,900),Image.LANCZOS),(40,40)); z.save(f'{folder}/{name}.png'); print(name,box,len(cells[k]))
