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
print(sorted(os.listdir('m')))
