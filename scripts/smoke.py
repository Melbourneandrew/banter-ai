import urllib.request as u,urllib.error as e,sys,json,re,time
base=sys.argv[1].rstrip('/')
def req(path,status=200,payload=None,origin=None):
  headers={'User-Agent':'Banter-deployment-check/1'}
  if payload is not None: headers.update({'Content-Type':'application/json','Origin':origin or base})
  try: r=u.urlopen(u.Request(base+path,data=None if payload is None else json.dumps(payload).encode(),headers=headers),timeout=60); s=r.status; b=r.read()
  except e.HTTPError as er:s=er.code;b=er.read()
  assert s==status,(path,s,b[:250]);return b
root=req('/').decode();assert '<title>Banter AI</title>' in root
for path in re.findall(r'(?:src|href)="(/assets/[^"]+)"',root)+['/assets/wallepfp.jpeg','/assets/evepfp.png']: assert len(req(path))>100
req('/api/turn',405);req('/api/turn',400,{});req('/api/turn',403,{},origin='https://wrong.example')
data={'topic':'How can robots grow a garden?','history':[],'turns':2}
for i in range(2):
  text=json.loads(req('/api/turn',payload=data))['text'];assert 0<len(text)<=750;data['history'].append(text);print('Verified turn',i+1,'length',len(text))
print('PASS',base,'TLS, assets, method, validation, origin and both AI turns')
