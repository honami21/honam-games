import sys
from PIL import Image
out, cols, *names = sys.argv[1:]; cols = int(cols); ims = [Image.open(n).convert('RGB') for n in names]; w = max(i.width for i in ims); h = max(i.height for i in ims)
s = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)))
for k, m in enumerate(ims): s.paste(m, (k % cols * w, k // cols * h))
s.save(out)
