import json,os
B=os.path.dirname(os.path.abspath(__file__))
common=open(B+'/src/common.css').read()
def page(n): return open(B+'/src/'+n).read().replace('/*COMMON*/',common)
w=open(B+'/src/worker.js').read()
w=w.replace('__JURY_HTML__',json.dumps(page('jury.html'))).replace('__ADMIN_HTML__',json.dumps(page('admin.html'))).replace('__APPLY_HTML__',json.dumps(page('apply.html'))).replace('__ENTRY_HTML__',json.dumps(page('entry.html')))
os.makedirs(B+'/dist',exist_ok=True)
open(B+'/dist/worker.js','w').write(w)
print('dist/worker.js',len(w))
