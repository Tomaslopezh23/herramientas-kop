import os; os.makedirs('m',exist_ok=True)
import numpy as np,io,random,wave,subprocess,math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import segno
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab.graphics.barcode import code128
from pptx import Presentation
from pptx.util import Inches
R=np.random.default_rng(5); F=lambda s:ImageFont.load_default(size=s)
def escena(w,h,k=0):
    y,x=np.mgrid[0:h,0:w].astype('f4'); a=np.stack([120+90*np.sin(x/w*5+k),110+70*np.cos(y/h*4+k),150+80*np.sin((x+y)/(w+h)*7)],-1)+R.normal(0,7,(h,w,1)); im=Image.fromarray(np.clip(a,0,255).astype('u1')); d=ImageDraw.Draw(im)
    for i in range(6): r=h//9; cx=int(w*(i+.7)/6.4); cy=int(h*(.35+.3*((i+k)%2))); d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(240,200-20*i,60+30*i))
    return im
# firma: trazo azul en papel amarillento, con sombra fuerte de un lado, borde de mesa y ruido
def firma(sal,papel=(238,230,205),mesa=True,renglones=False):
    W,H=2400,1600; im=Image.new('RGB',(W,H),papel); d=ImageDraw.Draw(im)
    if renglones:
        for y in range(200,H,150): d.line([0,y,W,y],fill=(190,205,225),width=4)
    p=[(500+1300*t+120*math.sin(t*26),820+260*math.sin(t*17)*(1-t*.5)) for t in np.linspace(0,1,700)]; d.line(p,fill=(30,45,140),width=15,joint='curve'); d.line([(480,1150),(1900,1080)],fill=(30,45,140),width=11)
    im=im.filter(ImageFilter.GaussianBlur(1.6)); a=np.asarray(im).astype('f4'); y,x=np.mgrid[0:H,0:W]; s=1-.5*np.clip((x-900)/1500,0,1); a=a*s[...,None]+R.normal(0,5,(H,W,1)); im=Image.fromarray(np.clip(a,0,255).astype('u1'))
    if mesa: ImageDraw.Draw(im).polygon([(0,0),(230,0),(120,H),(0,H)],fill=(70,48,35))
    im.save(sal,quality=88)
firma('m/firma.jpg'); firma('m/firma-renglon.jpg',(250,250,250),False,True); Image.new('RGB',(1200,800),(240,238,230)).save('m/papel.jpg')
for i in range(1,4): escena(1600,2000 if i%2 else 1200,i).save(f'm/f{i}.jpg',quality=90)
escena(3000,2000,2).save('m/grande.jpg',quality=93)
# PDF de 12 paginas con fotos de peso distinto, un indice con enlaces internos y uno a internet
c=canvas.Canvas('m/pesado10.pdf',pagesize=(612,792))
for i in range(12):
    c.bookmarkPage(f'p{i}'); c.setFont('Helvetica',14); c.drawString(60,740,f'Pagina {i+1} texto que se copia')
    if i==0:
        for k in range(12): c.linkRect('',f'p{k}',(60,700-k*20,200,715-k*20)); 
        c.linkURL('https://koptiva.com',(300,700,400,715))
    s=600+250*(i%4); b=io.BytesIO(); escena(s*2,s*1,i).save(b,'JPEG',quality=92); b.seek(0); open('/tmp/q%d.jpg'%i,'wb').write(b.read()); c.drawImage('/tmp/q%d.jpg'%i,60,300,480,240); c.showPage()
c.save()
# libro escaneado: portada sencilla y 4 dobles, uno girado; lomo corrido y sombreado
def doble(n,off):
    im=Image.new('RGB',(2200,1500),(246,243,235)); d=ImageDraw.Draw(im); m=1100+off
    for lado,(x0,x1) in enumerate(((120,m-110),(m+110,2080))):
        for y in range(180,1300,48): d.line([x0,y,x1-((y*37)%180),y],fill=(50,50,50),width=13)
        d.text(((x0+x1)//2,1380),str(n*2+lado),font=F(60),fill=(20,20,20))
    a=np.asarray(im).astype('f4'); x=np.arange(2200); a*= (1-.35*np.exp(-((x-m)/45.)**2))[None,:,None]; return Image.fromarray(a.astype('u1'))
c=canvas.Canvas('m/libro.pdf'); c.setPageSize((420,600)); c.setFont('Helvetica',30); c.drawString(100,300,'PORTADA'); c.showPage()
for n,o in ((1,0),(2,60),(3,-90),(4,20)):
    im=doble(n,o); im.save(f'/tmp/d{n}.jpg',quality=88)
    if n==4: c.setPageSize((880,600)); c.setPageRotation(90); c.saveState(); c.translate(600,0); c.rotate(90); c.drawImage(f'/tmp/d{n}.jpg',0,0,880,600); c.restoreState(); c.showPage(); c.setPageRotation(0)
    else: c.setPageSize((880,600)); c.drawImage(f'/tmp/d{n}.jpg',0,0,880,600); c.showPage()
c.save(); doble(7,40).save('m/doble.jpg',quality=88)
# etiquetas: una arriba de una carta, dos en una hoja, una girada
def etq(c,x,y,w,h,t):
    c.rect(x,y,w,h); c.setFont('Helvetica-Bold',16); c.drawString(x+12,y+h-26,t); c.setFont('Helvetica',10); [c.drawString(x+12,y+h-46-14*i,s) for i,s in enumerate(('PARA: Persona Inventada','Calle 1 # 2-3','Pereira, Risaralda'))]; code128.Code128('KOP1234567890',barHeight=60,barWidth=1.25).drawOn(c,x+4,y+30)
c=canvas.Canvas('m/guia.pdf',pagesize=(612,792)); etq(c,36,400,260,360,'GUIA UNA'); c.showPage(); etq(c,30,420,250,340,'GUIA DOS'); etq(c,330,420,250,340,'GUIA TRES'); c.showPage(); c.setPageSize((792,612)); c.setPageRotation(90); etq(c,60,60,420,280,'GUIA CUATRO'); c.showPage(); c.save()
# PowerPoint: foto repetida en dos diapositivas, un PNG
p=Presentation(); 
for i,(a) in enumerate((['m/f1.jpg'],['m/f2.jpg','m/f1.jpg'],[])):
    s=p.slides.add_slide(p.slide_layouts[6]); [s.shapes.add_picture(q,Inches(1+4*k),Inches(1),height=Inches(3)) for k,q in enumerate(a)]
logo=Image.new('RGBA',(300,200),(0,0,0,0)); ImageDraw.Draw(logo).ellipse([20,20,280,180],fill=(200,30,60,255)); logo.save('/tmp/l.png'); p.slides[2].shapes.add_picture('/tmp/l.png',Inches(1),Inches(1)); p.save('m/charla.pptx')
open('m/vieja.ppt','wb').write(b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1'+b'\0'*600)
# GIF: con transparencia, reemplazo y tiempos; otro entrelazado de un cuadro
fr=[]
for i in range(14): im=Image.new('RGB',(320,240),(20,90,160)); ImageDraw.Draw(im).ellipse([i*18,80,i*18+70,150],fill=(250,200,40)); ImageDraw.Draw(im).text((10,10),str(i+1),font=F(40),fill='white'); fr.append(im)
fr[0].save('m/anima.gif',save_all=True,append_images=fr[1:],duration=[80+10*i for i in range(14)],loop=0,optimize=True)
tr=[]
for i in range(5): im=Image.new('RGBA',(120,120),(0,0,0,0)); ImageDraw.Draw(im).rectangle([i*20,40,i*20+30,80],fill=(220,30,30,255)); tr.append(im)
tr[0].save('m/transp.gif',save_all=True,append_images=tr[1:],duration=100,disposal=2,loop=0); escena(300,200).convert('P').save('m/entre.gif',interlace=1)
open('m/cortado.gif','wb').write(open('m/anima.gif','rb').read()[:9000])
# QR: pequeno en una captura larga, dos juntos, invertido, wifi, pago
def qr(t,esc,**k): b=io.BytesIO(); segno.make(t,error='m').save(b,kind='png',scale=esc,border=3,**k); b.seek(0); return Image.open(b).convert('RGB')
cap=Image.new('RGB',(1170,5200),'white'); d=ImageDraw.Draw(cap)
for y in range(60,5100,70): d.line([60,y,900-(y*13)%400,y],fill=(120,120,120),width=22)
q=qr('https://koptiva.com/quitar-ia?de=qr',5); d.rectangle([700,3900,1000,4200],fill='white'); cap.paste(q,(720,3920)); cap.save('m/captura.png')
two=Image.new('RGB',(1200,700),(235,235,235)); two.paste(qr('WIFI:T:WPA;S:Cafe\\;Luna;P:clave-inventada;;',9),(60,120)); two.paste(qr('00020101021126200015CO.COM.INVENTADO5204581253031705405250005802CO5911TIENDA LUNA6007PEREIRA6304ABCD',8),(640,120)); two.save('m/dosqr.png')
qr('hola en negativo',10,dark='#ffffff',light='#101010').save('m/negativo.png'); a=np.asarray(qr('https://koptiva.com',10).resize((900,900)).rotate(17,expand=True,fillcolor='white').filter(ImageFilter.GaussianBlur(2))).astype('f4')*.7+R.normal(0,14,(1,1,1)); Image.fromarray(np.clip(a,0,255).astype('u1')).save('m/fotoqr.jpg',quality=60)
# CSV
open('m/punto.csv','wb').write('codigo;nombre;valor;fecha\r\n007;Muñoz, Ana;1.234,50;03/04/2026\r\n012;"Dice ""hola"";fin";2,5;2026-01-02\r\n'.encode('cp1252'))
open('m/coma.csv','wb').write('﻿id,texto,total\n1,"dos\nlineas",10.5\n2,b,3\n3,c\n'.encode())
open('m/anidado.csv','wb').write('"id,nombre,total"\n"1,Ana,20"\n"2,Luis,30"\n'.encode()); open('m/u16.csv','wb').write('id\tn\n1\tñ\n'.encode('utf-16'))
# PDF de fondo negro
c=canvas.Canvas('m/oscuro.pdf',pagesize=(720,405))
for i in range(3):
    if i!=1: c.setFillColorRGB(.05,.05,.08); c.rect(0,0,720,405,fill=1,stroke=0); c.setFillColorRGB(1,1,1)
    else: c.setFillColorRGB(0,0,0)
    c.setFont('Helvetica',28); c.drawString(50,330,f'Diapositiva {i+1} texto'); c.setFillColorRGB(.95,.8,.2); c.drawString(50,280,'Resaltado amarillo'); c.drawImage('m/f2.jpg',430,60,240,180); c.showPage()
c.save()
subprocess.run('ffmpeg -y -loglevel error -f lavfi -i "sine=f=440:d=12" -af "volume=\'if(between(t,3,8),1,0)\':eval=frame" -c:a libopus -b:a 32k m/nota.ogg && ffmpeg -y -loglevel error -i m/nota.ogg -c:a aac m/nota.m4a',shell=True)
open('m/vacio','wb').close(); open('m/basura','wb').write(b'nada de nada '*30)
# winmail.dat fabricado: un mensaje con dos adjuntos
import struct
def at(n,i,d): return struct.pack('<BII',n,i,len(d))+d+struct.pack('<H',sum(d)&0xffff)
b=struct.pack('<IH',0x223e9f78,1)+at(1,0x00069007,struct.pack('<II',1252,0))+at(1,0x00018004,b'Papeles de prueba\0')+at(1,0x0002800c,b'Van los dos archivos.\0')
for n,f in (('contrato.pdf','m/guia.pdf'),('foto.jpg','m/fotoqr.jpg')): b+=at(2,0x00069002,b'\0'*14)+at(2,0x00018010,n.encode()+b'\0')+at(2,0x0006800f,open(f,'rb').read())
open('m/winmail.dat','wb').write(b)
subprocess.run('ffmpeg -y -loglevel error -i m/nota.ogg m/nota.mp3 && ffmpeg -y -loglevel error -i m/nota.ogg m/nota.wav',shell=True)
subprocess.run('ffmpeg -y -loglevel error -f lavfi -i "sine=f=300:d=600" -c:a libopus -ac 1 -ar 48000 -b:a 24k m/larga.opus',shell=True)
