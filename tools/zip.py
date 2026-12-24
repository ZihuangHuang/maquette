"""zip.py APPDIR OUT.zip: the whole app as one zip, without git's own files and the tests"""
import os,sys,zipfile
src,out=sys.argv[1:3]; n=0
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for d,ds,fs in os.walk(src):
        ds[:]=[q for q in ds if q not in('.git','tests')]
        for f in sorted(fs):
            if f in('.gitignore','.nojekyll','.DS_Store'): continue
            p=os.path.join(d,f); z.write(p,os.path.relpath(p,src)); n+=1
print(n,'files',os.path.getsize(out))
