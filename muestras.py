"""Fabrica los archivos de muestra. Ninguno es de nadie."""
import os, random, subprocess, docx, openpyxl, pptx
from PIL import Image, ImageDraw
from reportlab.pdfgen import canvas
os.makedirs('m', exist_ok=True)
i = Image.new('RGB', (1600, 1200), 'white'); g = ImageDraw.Draw(i)
for _ in range(200):
    x, y = random.randrange(1600), random.randrange(1200); g.rectangle([x, y, x + 150, y + 90], fill=tuple(random.randrange(256) for _ in range(3)))
i.save('m/foto.jpg', quality=90); i.save('m/foto.jfif', format='JPEG'); i.save('m/t.png'); i.save('m/t.webp'); i.save('m/t.avif')
e = Image.Exif(); e[0x010F] = 'Marca'; e[0x0110] = 'Modelo'; e[0x9003] = '2026:01:02 03:04:05'; q = e.get_ifd(0x8825); q[1] = 'N'; q[2] = (4.0, 48.0, 0.0); q[3] = 'W'; q[4] = (75.0, 41.0, 0.0); i.save('m/gps.jpg', exif=e)
open('m/v.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="100" height="100" fill="#0a7"/><circle cx="150" cy="50" r="40" fill="#e55"/></svg>')
subprocess.run('sips -s format heic m/foto.jpg --out m/foto.heic', shell=True)
for n, k in (('a', 3), ('b', 2)):
    c = canvas.Canvas(f'm/{n}.pdf'); c.setAuthor('Ana Pérez')
    for p in range(k): c.drawString(80, 700, f'Página {p + 1} de {n}'); c.showPage()
    c.save()
F = 'ffmpeg -v error -y -f lavfi -i sine=440:d=6 '
# o.ogg es como la nota de voz de WhatsApp; w.ogg, el Vorbis de Audacity.
for x in ('-c:a libopus -ac 1 -ar 48000 m/o.ogg', '-c:a aac m/a.m4a', '-c:a libopus m/a.opus', '-ac 2 -c:a vorbis -strict -2 m/v.ogg'): subprocess.run(F + x, shell=True)
subprocess.run('ffmpeg -v error -y -f lavfi -i testsrc=d=6:s=640x360 -f lavfi -i sine=330:d=6 -c:v libx264 -pix_fmt yuv420p -c:a aac m/v.mp4', shell=True)
subprocess.run('oggenc -Q -o m/w.ogg m/w.wav', shell=True) if not subprocess.run(F + 'm/w.wav', shell=True).returncode else None
d = docx.Document(); d.core_properties.author = 'Ana Pérez'; d.add_paragraph('Hola'); d.save('m/d.docx')
x = openpyxl.Workbook(); x.properties.creator = 'Ana Pérez'; x.active['A1'] = 1; x.save('m/d.xlsx')
p = pptx.Presentation(); p.core_properties.author = 'Ana Pérez'; p.slides.add_slide(p.slide_layouts[0]); p.save('m/d.pptx')
# hk9: una foto ancha, dos tarjetas inventadas sobre una mesa, un logo sin fondo y un PDF pesado
from PIL import ImageFont, ImageFilter
def F(t): return ImageFont.load_default(size=t)
def esc(w, h, s):
    a = Image.linear_gradient('L').resize((w, h)); b = Image.radial_gradient('L').resize((w, h)); im = Image.merge('RGB', (a, b, a.transpose(Image.ROTATE_180))); im = Image.blend(im, Image.effect_noise((w, h), 40).convert('RGB'), .12); d = ImageDraw.Draw(im); random.seed(s)
    for _ in range(9): x, y, q = random.randrange(w), random.randrange(h), h // 10; d.ellipse([x - q, y - q, x + q, y + q], fill=tuple(random.randrange(90, 256) for _ in range(3)))
    return im
an = esc(5200, 1300, 1); ImageDraw.Draw(an).text((1350, 150), 'FELIZ VERANO', font=F(190), fill='white'); an.save('m/ancha.jpg', quality=92)
ve = esc(3000, 4000, 2); ve.save('m/alta.jpg', quality=94)
for k in range(1, 5): esc(1600, 1200 if k % 2 else 2000, k).save(f'm/f{k}.jpg', quality=90)
z = Image.Exif(); z[0x112] = 6; esc(4000, 3000, 5).save('m/lado.jpg', quality=92, exif=z)
lo = Image.new('RGBA', (900, 400), (0, 0, 0, 0)); ImageDraw.Draw(lo).text((60, 90), 'LUNA', font=F(260), fill=(255, 255, 255, 255)); lo.save('m/logo.png')
for k, (t, col, ang) in enumerate((('EJEMPLO', (236, 228, 205), 7), ('ATRAS', (225, 232, 238), -12)), 1):
    c0 = Image.new('RGBA', (1370, 864), col + (255,)); d = ImageDraw.Draw(c0); d.rectangle([40, 40, 1330, 150], fill=(30, 60, 120)); d.text((70, 55), t, font=F(70), fill='white'); d.rectangle([80, 220, 420, 700], fill=(200, 190, 170))
    for j in range(5): d.text((480, 230 + j * 95), f'DATO INVENTADO {j + 1}', font=F(48), fill=(30, 30, 40))
    c0 = c0.rotate(ang, expand=True, resample=Image.BICUBIC); me = Image.new('RGB', (2400, 1800), (96, 70, 52)); me.paste(c0, ((2400 - c0.width) // 2, (1800 - c0.height) // 2), c0); me.save(f'm/tarjeta{k}.jpg', quality=92)
c = canvas.Canvas('m/pesado.pdf', pagesize=(612, 792))
for k in range(5): esc(2600, 1900, k).save(f'm/_t{k}.jpg', quality=95); c.drawString(60, 740, f'Pagina {k + 1}'); c.drawImage(f'm/_t{k}.jpg', 60, 300, 480, 350); c.showPage()
c.save()
print(sorted(os.listdir('m')))
