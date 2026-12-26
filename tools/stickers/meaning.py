"""Makes src/assets/meaning.bin: common English words and what they mean, as short rows of numbers.

usage: python meaning.py <folder with model.safetensors and tokenizer.json> <out file> [words] [numbers per word]
The model is minishlab/potion-base-8M (MIT) from Hugging Face. The list of common words comes from the wordfreq package.
File: uint32 length of the words, uint32 numbers per word, the words (sorted, one per line), then one row of int8 per word.
"""
import re, struct, sys
import numpy as np
from tokenizers import Tokenizer
from wordfreq import top_n_list

folder, out = sys.argv[1], sys.argv[2]
most = int(sys.argv[3]) if len(sys.argv) > 3 else 10000
size = int(sys.argv[4]) if len(sys.argv) > 4 else 48
with open(folder + '/model.safetensors', 'rb') as f:
    f.read(struct.unpack('<Q', f.read(8))[0])
    vectors = np.frombuffer(f.read(), '<f4').reshape(-1, 256)
tokenizer = Tokenizer.from_file(folder + '/tokenizer.json').compile()

# Written the way people chat, without the apostrophe. The more common word wins: "its" and "im" are "it's" and "i'm".
words = {}
for word in top_n_list('en', most * 2):
    if re.fullmatch(r"[a-z]+(['’][a-z]+)?", word) and word != "i'll":
        words.setdefault(re.sub("['’]", '', word), word)
words = dict(list(words.items())[:most])
names = sorted(words)
rows = np.stack([vectors[tokenizer.encode(words[w], add_special_tokens=False).ids].mean(0) for w in names])
# The numbers that say the most come first, so the rest can go.
_, _, axes = np.linalg.svd(rows, full_matrices=False)
rows = rows @ axes[:size].T
rows = np.clip(np.round(rows / np.percentile(np.abs(rows), 99.95) * 127), -127, 127).astype('i1')
text = '\n'.join(names).encode()
with open(out, 'wb') as f:
    f.write(struct.pack('<II', len(text), size) + text + rows.tobytes())
print(len(names), 'words', rows.shape, (8 + len(text) + rows.size) // 1024, 'KB')
