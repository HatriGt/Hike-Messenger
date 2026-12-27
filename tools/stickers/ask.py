"""Asks ChatGPT for a sticker of one of our characters, and saves it in png/ for edge.py.
usage: ask.py look name "words" "what he is doing"   e.g. ask.py machan mccoffee "Coffee time!" "sipping coffee, eyes closed, steam rising"
Needs the ChatGPT-Web2API server running, and: pip install openai pillow. HIKE_IMAGES changes its address."""
import sys,os,io,json,base64
from pathlib import Path
from PIL import Image
from openai import OpenAI, APIError
here=Path(__file__).parent; art=here/'../../src/assets/stickers'
# Pictures that show ChatGPT the face and the lettering.
LOOKS={'machan':['mcseridaa','mcletsgo','mcstoppaa'],'dude':['dude-yourturn','dude-gotthis','dude-seriously']}
if len(sys.argv)!=5 or sys.argv[1] not in LOOKS: sys.exit(__doc__+'\nlooks: '+', '.join(LOOKS))
look,name,words,doing=sys.argv[1:]
key=json.loads((Path.home()/'.chatgpt-web2api/config.json').read_text())['api_keys'][0]
api=OpenAI(base_url=os.environ.get('HIKE_IMAGES','http://127.0.0.1:8080/v1'),api_key=key,timeout=330,max_retries=0)
prompt=f'''A new chat sticker in the same set as the attached ones: the same young man (same face, same curly brown hair, clean-shaven), the same line work, shading and colours, and the same kind of hand lettering.
He is {doing}.
The lettering says exactly "{words}", large and easy to read at a small size, close to him and not covering his face.
One man, one idea, head and upper body. Fill the picture. No white outline or border around the sticker, no shadow, no other text.'''
try: r=api.images.edit(model='gpt-image-1',image=[open(art/f'{n}.webp','rb') for n in LOOKS[look]],prompt=prompt,size='1024x1024',background='transparent').data[0]
except APIError as e: sys.exit(f'No sticker: {e}')
im=Image.open(io.BytesIO(base64.b64decode(r.b64_json))).convert('RGBA'); alpha=im.getchannel('A')
if alpha.getextrema()[0]>0: sys.exit(f'The background is not transparent, so edge.py cannot use it. The picture is at {r.path}')
im=im.crop(alpha.point(lambda v:255*(v>8)).getbbox()); f=900/max(im.size); im=im.resize((round(im.width*f),round(im.height*f)),Image.LANCZOS)
z=Image.new('RGBA',(980,980),(255,255,255,0)); z.paste(im,((980-im.width)//2,(980-im.height)//2))
(here/'png').mkdir(exist_ok=True); z.save(here/f'png/{name}.png'); print(here/f'png/{name}.png')
