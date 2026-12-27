"""Asks ChatGPT for a whole sheet of stickers of one of our characters in one go, and cuts it apart into png/ for edge.py.
usage: ask-sheet.py look list.txt columns   each line of the list: name|words|what he is doing   e.g. 16 lines and 4 columns
       With "people" as the look, the lines at the top that start with # describe the people, and each other line says who it is.
       With "stars" as the look it is the same, but the # lines name real film actors, drawn as cartoons.
       With like:id,id,id as the look the sheet follows those stickers of ours, for packs without people.
       ask-sheet.py --cut sheet.png list.txt columns   only cuts a sheet that is already there
Needs the ChatGPT-Web2API server running, like ask.py."""
import sys,os,io,re,json,base64,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
from openai import OpenAI, APIError
here=Path(__file__).parent; art=here/'../../src/assets/stickers'
if len(sys.argv)<4: sys.exit(__doc__)
cut=sys.argv[1]=='--cut'; look,sheet=(None,sys.argv[2]) if cut else (sys.argv[1],None)
lines=[l.strip() for l in open(sys.argv[3 if cut else 2],encoding='utf8') if l.strip()]; people=[l[1:].strip() for l in lines if l[0]=='#']; rows=[l.split('|') for l in lines if l[0]!='#']; C=int(sys.argv[-1]); R=-(-len(rows)//C)
if not cut:
    looks=eval(re.search(r'^LOOKS=(.*)$',(here/'ask.py').read_text(encoding='utf8'),re.M)[1])
    key=json.loads((Path.home()/'.chatgpt-web2api/config.json').read_text())['api_keys'][0]
    api=OpenAI(base_url=os.environ.get('HIKE_IMAGES','http://127.0.0.1:8080/v1'),api_key=key,timeout=330,max_retries=0)
    each='\n'.join(f'{i+1}. (row {i//C+1}, column {i%C+1}) The lettering says exactly "{w}". {d if people or like else 'He is '+d}.' for i,(_,w,d) in enumerate(rows))
    who='Every sticker shows the same young man (same face, same curly brown hair, clean-shaven), with' if not people else '''Use the attached pictures only for the way they are drawn. Do not draw the man in them. These are different, made-up people who do not look like any real person or actor:
'''+'\n'.join(people)+'''
Each of them has their own clearly different face shape, eyes, nose, hair and skin tone, and looks the same every time they appear. All are attractive modern young adults. Every sticker has'''
    if look=='stars': who='''Use the attached pictures only for the way they are drawn. Do not draw the man in them. These are friendly cartoon caricatures of well-known film actors, as in fan-made sticker packs, warm and good-humoured:
'''+'\n'.join(people)+'''
Each is easy to recognise by face, hair and typical look, and looks the same every time they appear. Every sticker has'''
    like=look[5:].split(',') if look.startswith('like:') else None
    if like: who='They belong to the same set as the attached ones and are drawn in exactly the same way. '+' '.join(people)+' Every sticker has'
    prompt=f'''A sheet of {len(rows)} separate chat stickers in a grid of {C} columns and {R} rows, in the same style as the attached ones. {who} the same line work, shading and colours, and the same kind of hand lettering.
{each}
In every sticker the lettering is large and easy to read at a small size, close to the drawing and not covering any face. {'One idea in each' if like else 'One person and one idea in each, head and upper body'}, filling its own cell. Leave a clear empty gap between the stickers: nothing touches or crosses into the next cell. No grid lines, no numbers, no white outline or border, no shadow, no other text.'''
    try: r=api.images.edit(model='gpt-image-1',image=[open(art/f'{n}.webp','rb') for n in like or looks['machan' if people else look]],prompt=prompt,size='1024x1024' if C==R else '1536x1024',background='transparent').data[0]
    except APIError as e: sys.exit(f'No sheet: {e}')
    sheet=r.path; print(sheet)
im=Image.open(sheet).convert('RGBA'); a=np.asarray(im); H,W=a.shape[:2]
if a[...,3].min()>0: sys.exit('The background is not transparent')
# Every piece of ink belongs to the cell its middle is in. The small lines around him come along that way.
ink=a[...,3]>40; parts,n=nd.label(nd.binary_dilation(ink,iterations=2)); size=nd.sum(ink,parts,range(1,n+1)); mid=nd.center_of_mass(ink,parts,range(1,n+1)); boxes=nd.find_objects(parts); cell={}
for i in range(n):
    if size[i]<20: continue
    h,w=(s.stop-s.start for s in boxes[i])
    if w>1.3*W/C or h>1.3*H/R: print('TOUCHING: a piece is wider than one cell, at',boxes[i])
    y,x=mid[i]; cell.setdefault(int(y*R//H)*C+int(x*C//W),[]).append(i+1)
(here/'png').mkdir(exist_ok=True)
for k,(name,*_) in enumerate(rows):
    if k not in cell: print('MISSING',name); continue
    b=a.copy(); b[...,3]=np.where(np.isin(parts,cell[k]),b[...,3],0); q=Image.fromarray(b); q=q.crop(q.getchannel('A').point(lambda v:255*(v>8)).getbbox()); was=q.size
    f=900/max(q.size); q=q.resize((round(q.width*f),round(q.height*f)),Image.LANCZOS); z=Image.new('RGBA',(980,980),(255,255,255,0)); z.paste(q,((980-q.width)//2,(980-q.height)//2)); z.save(here/f'png/{name}.png'); print(name,was)
