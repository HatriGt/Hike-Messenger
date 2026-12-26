import numpy as np
from PIL import Image
from scipy import ndimage as nd
im=Image.open('src/dude.png').convert('RGB');a=np.asarray(im).astype(float);H,W,_=a.shape;print(W,H,a[5,5],a[-5,-5])
# outside = nearly white and reachable from the border
near=a.min(2)>243; lab,_=nd.label(near); edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); out=np.isin(lab,[e for e in edge if e])
ink=nd.binary_opening(~out,iterations=1)
# parts belong to the cell their middle is in
blobs,n=nd.label(nd.binary_dilation(ink,iterations=1)); size=nd.sum(ink,blobs,range(1,n+1)); mid=nd.center_of_mass(ink,blobs,range(1,n+1))
names=['yes','laugh','whatever','haww','loser','strong','crap','code','trek']
print('parts',n,[int(s) for s in sorted(size)[::-1][:12]])
rows=[0,372,744,H]; cols=[0,480,940,W]
import bisect
cell={k:[] for k in range(9)}
for i in range(n):
    if size[i]<25: continue
    y,x=mid[i]; cell[(bisect.bisect(rows,y)-1)*3+bisect.bisect(cols,x)-1].append(i+1)
def save(ids,name,folder):
    m=np.isin(blobs,ids)&~out; al=nd.gaussian_filter(nd.binary_dilation(m,iterations=2).astype(float),.6); c=a
    q=Image.fromarray(np.dstack([c,al*255]).round().astype('uint8'),'RGBA'); q=q.crop(q.getchannel('A').point(lambda v:255*(v>8)).getbbox())
    s=max(q.size); o=Image.new('RGBA',(s,s),(255,255,255,0)); o.paste(q,((s-q.width)//2,s-q.height if folder=='base' else (s-q.height)//2)); 
    p=o.resize((900,900),Image.LANCZOS) if folder!='base' else o
    if folder!='base':
        z=Image.new('RGBA',(980,980),(255,255,255,0)); z.paste(p,(40,40)); p=z
    p.save(f'{folder}/{"" if folder=="base" else ""}{"dude"+name}.png')
for k,name in enumerate(names):
    ids=cell[k]; big=max(ids,key=lambda i:size[i-1]); print(name,len(ids)); save(ids,name,'png4'); save([big],name,'base')
