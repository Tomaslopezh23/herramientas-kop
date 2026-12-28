"""Abre las herramientas de koptiva.com en Safari de verdad (Mac o iPhone simulado), les mete un archivo y comprueba lo que sale."""
import base64, io, json, os, sys, time, traceback
from selenium import webdriver
cual = sys.argv[1]; P = json.load(open('pedido.json')); BASE = 'https://koptiva.com'
os.makedirs(f'resultados/{cual}', exist_ok=True)
def abrir():
    o = webdriver.SafariOptions()
    if cual == 'iphone':
        o.set_capability('platformName', 'iOS'); o.set_capability('safari:useSimulator', True); o.set_capability('safari:deviceType', 'iPhone')
    n = webdriver.Safari(options=o); n.set_script_timeout(170); n.set_page_load_timeout(120); return n
ESPIA = """window.__b=[];window.__s=[];const c=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{const u=c(b);window.__b.push([u,b]);return u};
window.__err=[];addEventListener('error',e=>__err.push(String(e.message)));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
try{Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{window.__s.push(...(d.files||[]))}})}catch(e){}
window.__c=[];try{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__c.push(t)},write:async()=>{window.__c.push('algo')},readText:async()=>''}})}catch(e){}
const k=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download||this.href.startsWith('blob:')){const x=window.__b.find(y=>y[0]===this.href);if(x){window.__s.push(new File([x[1]],this.download||'x',{type:x[1].type}));return}}return k.call(this)};"""
METER = """const [fs,grandes,fin]=arguments;(async()=>{const F=[];
for(const [n,b,t] of fs){const r=Uint8Array.from(atob(b),c=>c.charCodeAt(0));F.push(new File([r],n,{type:t}))}
for(let i=0;i<grandes;i++){const c=document.createElement('canvas');c.width=4032;c.height=3024;const g=c.getContext('2d');for(let j=0;j<900;j++){g.fillStyle=`hsl(${Math.random()*360},70%,50%)`;g.fillRect(Math.random()*4032,Math.random()*3024,300,220)}
F.push(new File([await new Promise(r=>c.toBlob(r,'image/jpeg',.92))],`IMG_${1000+i}.jpg`,{type:'image/jpeg'}));c.width=c.height=0}
const i=document.querySelector('.qia .etapa input[type=file]:not([capture])');if(!i)return fin('no hay dónde poner el archivo');
const d=new DataTransfer();F.forEach(f=>d.items.add(f));i.files=d.files;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));fin('ok '+F.length)})().catch(e=>fin(String(e)))"""
LLENAR = """const p=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;[...document.querySelectorAll('.fase.preparar .campo')].slice(0,2).forEach((c,i)=>{p.call(c,['Camisa azul','$45.000'][i]);c.dispatchEvent(new Event('input',{bubbles:true}))})"""
PEGAR = """const d=new DataTransfer();d.setData('text/plain',arguments[0]);const e=new ClipboardEvent('paste',{bubbles:true,cancelable:true});Object.defineProperty(e,'clipboardData',{value:d});document.dispatchEvent(e)"""
SACAR = """const fin=arguments[0];(async()=>{const o=[];for(const f of window.__s){const h=f.size>9e6?f.slice(0,64):f;const u=await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result.split(',')[1]);x.readAsDataURL(h)});o.push([f.name,f.size,u])}fin(o)})().catch(e=>fin(String(e)))"""
TIPO = {'jpg': 'image/jpeg', 'jfif': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp', 'avif': 'image/avif', 'heic': 'image/heic', 'svg': 'image/svg+xml', 'pdf': 'application/pdf', 'mp4': 'video/mp4', 'm4a': 'audio/x-m4a', 'ogg': 'audio/ogg', 'opus': 'audio/ogg', 'mp3': 'audio/mpeg', 'wav': 'audio/wav', 'gif': 'image/gif', 'csv': 'text/csv', 'dat': 'application/ms-tnef'}
def comprobar(n, tam, b):
    d = base64.b64decode(b); e = n.rsplit('.', 1)[-1].lower()
    if tam > len(d): return f'{e} {tam // 1000} KB, empieza {d[:5]!r}'
    try:
        if e in ('jpg', 'png', 'jfif', 'webp'):
            from PIL import Image; i = Image.open(io.BytesIO(d)); i.load(); return f'{i.format} {i.size[0]}x{i.size[1]}, {tam // 1000} KB, exif {len(i.getexif())}'
        if e == 'pdf': from pypdf import PdfReader; r = PdfReader(io.BytesIO(d)); return f'PDF {len(r.pages)} paginas, {tam // 1000} KB, autor {r.metadata and r.metadata.author}'
        if e == 'mp3': from mutagen.mp3 import MP3; return f'MP3 {MP3(io.BytesIO(d)).info.length:.1f} s'
        if e == 'zip': import zipfile; return f'zip con {len(zipfile.ZipFile(io.BytesIO(d)).namelist())}'
        if e == 'docx': import docx; x = docx.Document(io.BytesIO(d)); return f'Word {len(x.paragraphs)} parrafos {len(x.tables)} tablas, autor {x.core_properties.author}'
        if e == 'xlsx': import openpyxl; x = openpyxl.load_workbook(io.BytesIO(d)); return f'Excel {x.active.dimensions}, autor {x.properties.creator}'
        if e == 'pptx': import pptx; x = pptx.Presentation(io.BytesIO(d)); return f'PowerPoint {len(x.slides)}, autor {x.core_properties.author}'
    except Exception as f: return f'NO ABRE: {f}'
    return f'{e} {tam}'
def una(nav, x):
    J = nav.execute_script; r = {'ruta': x['ruta'] + x.get('n', '')}; t0 = time.time(); e = ''
    nav.get(BASE + x['ruta'] + '?kop=prueba')
    for _ in range(60):
        if J("return !!document.querySelector('.qia .etapa')"): break
        time.sleep(.5)
    time.sleep(3)
    if x.get('foto'):
        nav.save_screenshot(f"resultados/{cual}/foto-{x['ruta'].strip('/').replace('/', '-')}.png"); s = J('return document.documentElement.scrollWidth-innerWidth')
        return {**r, 'ok': s <= 1, 'sobra': s}
    J(ESPIA)
    if x.get('pegar'): J(PEGAR, x['pegar'])
    elif x.get('boton'): J("document.querySelector('.qia .etapa .btn').click()")
    else:
        fs = [[f, base64.b64encode(open('m/' + f, 'rb').read()).decode(), TIPO.get(f.rsplit('.', 1)[-1], 'application/octet-stream')] for f in x.get('f', [])]
        r['mete'] = nav.execute_async_script(METER, fs, x.get('grandes', 0))
    if x['ruta'] == '/girar-pdf': time.sleep(6); J("document.querySelector('.paginas button.hoja-pdf').click()"); time.sleep(1)
    if x.get('texto'):
        for _ in range(30):
            if J("return !!document.querySelector('.fase.con-texto')"): break
            time.sleep(.5)
        time.sleep(1); J("const b=document.querySelector('.etapa .letras button, .etapa .grupos button, .etapa .con-texto .btn');b&&b.click()"); time.sleep(1)
        c = J('return window.__c'); r.update(copia=c, errores=J('return window.__err'), sobra=J('return document.documentElement.scrollWidth-innerWidth'), texto=' '.join(J("return document.querySelector('.qia .etapa').innerText").split())[:260])
        nav.save_screenshot(f"resultados/{cual}/{x['ruta'].strip('/').replace('/', '-')}.png"); r['ok'] = bool(c and c[0].strip() and r['sobra'] <= 1); return r
    fin = time.time() + x.get('espera', 60); prep = False
    while time.time() < fin:
        e = J("const q=s=>document.querySelector(s);const h=q('.fase.preparar label.hoja-pdf input, .fase.preparar button.hoja-pdf');if(q('.fase.preparar .btn:disabled')&&!q('.fase.preparar .btn:not(:disabled)')&&h&&!window.__m){window.__m=1;h.click()}return q('.fase.listo')?'listo':q('.qia .etapa .aviso.error, .qia .etapa .error')?'error':q('.fase.preparar .btn:not(:disabled)')?'preparar':''")
        if e in ('listo', 'error'): break
        if e == 'preparar' and not prep:
            time.sleep(2)
            if x.get('llenar'): J(LLENAR); time.sleep(1.5)
            r['sobra_antes'] = J('return document.documentElement.scrollWidth-innerWidth'); J("document.querySelector('.qia .etapa').scrollIntoView()"); time.sleep(.4)
            nav.save_screenshot(f"resultados/{cual}/{x['ruta'].strip('/').replace('/', '-')}{x.get('n', '')}-antes.png")
            J("document.querySelector('.fase.preparar .btn:not(:disabled)').click()"); prep = True
        time.sleep(.5)
    r['fin'] = e or 'se quedó esperando'; r['s'] = round(time.time() - t0, 1)
    r['texto'] = ' '.join(J("return (document.querySelector('.qia .etapa')||document.body).innerText").split())[:260]
    if x.get('duelo'):
        for _ in range(60):
            if not J("const b=document.querySelector('.duelo button');b&&b.click();return !!b"): break
            time.sleep(.4)
        time.sleep(1); r['texto'] = ' '.join(J("return document.querySelector('.qia .etapa').innerText").split())[:260]
    if e == 'listo' and x.get('copiar'):
        J("(document.querySelector('.qia .etapa .btn')||{click(){}}).click()"); time.sleep(1); r['copia'] = J('return window.__c')
    if e == 'listo' and not x.get('sin_archivo') and not x.get('copiar'):
        J("(document.querySelector('.fase.listo .btn')||{click(){}}).click()")
        for _ in range(20):
            if J('return window.__s.length'): break
            time.sleep(.5)
        time.sleep(1.5); o = nav.execute_async_script(SACAR)
        r['sale'] = [[n, comprobar(n, t, b)] for n, t, b in o] if isinstance(o, list) else o
    r['errores'] = J('return window.__err'); r['sobra'] = J('return document.documentElement.scrollWidth-innerWidth')
    nav.save_screenshot(f"resultados/{cual}/{x['ruta'].strip('/').replace('/', '-')}{x.get('n', '')}.png")
    r['ok'] = bool(e == 'listo' and (x.get('sin_archivo') or r.get('sale') or r.get('copia')) and r['sobra'] <= 1 and r.get('sobra_antes', 0) <= 1 and 'NO ABRE' not in str(r.get('sale')))
    return r
def insistir():
    for i in range(4):
        try: return abrir()
        except Exception as e: print('no abrió, otra vez:', str(e)[:120]); time.sleep(20)
    raise SystemExit('el navegador no abrió')
R = []; nav = insistir()
# ¿El navegador de esta máquina sabe dibujar? Si no, lo que falle con imágenes no es culpa de la herramienta.
LIENZO = '''const fin=arguments[0];(async()=>{const o={};for(const [n,w,h,op] of [['chico',50,50,{}],['grande',1600,1200,{}],['cpu',1600,1200,{willReadFrequently:true}]]){try{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',op);g.fillStyle='#f00';g.fillRect(0,0,w,h);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));o[n]=(b?b.size:null)+' '+c.toDataURL('image/png').length+' '+[...g.getImageData(1,1,1,1).data]}catch(e){o[n]=String(e)}}
try{const c=new OffscreenCanvas(1600,1200);c.getContext('2d').fillRect(0,0,9,9);o.fuera=(await c.convertToBlob({type:'image/jpeg'})).size}catch(e){o.fuera=String(e)}fin(o)})()'''
nav.get('https://example.com'); L = nav.execute_async_script(LIENZO); print('lienzo', L); json.dump(L, open(f'resultados/{cual}-lienzo.json', 'w'), indent=1); SIN_LIENZO = 'Error' in str(L.get('chico'))
for x in P:
    for intento in (1, 2):
        try:
            nav = nav or insistir(); r = una(nav, x); break
        except Exception as e:
            r = {'ruta': x['ruta'] + x.get('n', ''), 'ok': False, 'falla': (str(e) or traceback.format_exc())[:300]}
            try: nav.quit()
            except Exception: pass
            nav = None; time.sleep(5)
    if SIN_LIENZO and not r['ok']: r['ojo'] = 'esta máquina no sabe dibujar imágenes: míralo en el iPhone'
    print('OK' if r['ok'] else 'MAL', json.dumps(r, ensure_ascii=False), flush=True); R.append(r)
    json.dump(R, open(f'resultados/{cual}.json', 'w'), ensure_ascii=False, indent=1)
if nav: print(nav.capabilities.get('browserVersion'), nav.capabilities.get('safari:deviceName')); nav.quit()
