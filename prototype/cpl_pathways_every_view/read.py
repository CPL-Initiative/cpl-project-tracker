import json
from PIL import Image
L=lambda c:sum(k*((v/255/12.92) if v/255<=.03928 else ((v/255+.055)/1.055)**2.4) for k,v in zip((.2126,.7152,.0722),c))
import re; worst=[]
for s in json.load(open("read.json")):
    im=Image.open(s["f"]).convert("RGB")
    for i in s["items"]:
        c=L([int(float(x)) for x in re.findall(r"[0-9.]+",i["c"])[:3]]); box=(max(0,int(i["x"])),max(0,int(i["y"])),min(im.width,int(i["x"]+i["w"])),min(im.height,int(i["y"]+i["h"])))
        if box[2]<=box[0] or box[3]<=box[1]: continue
        r=min((max(c,L(p))+.05)/(min(c,L(p))+.05) for _,p in im.crop(box).getcolors(1<<24)); worst.append((round(r,2),3 if i["big"] else 4.5,s["w"],s["v"],i["t"]))
worst.sort(); print("read",len(worst),"under the line",[x for x in worst if x[0]<x[1]][:8],"lowest",worst[:4])