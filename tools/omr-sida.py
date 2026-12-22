# Tornsidan med före och efter: python tools/omr-sida.py   (bilderna ur tools/out/omritning)
import os, html
from PIL import Image
UT = 'D:/GamesProjects/kontrolltorn/app/rapporter/heroes-tycoon-omritning'; os.makedirs(UT + '/b', exist_ok=True); I = 'tools/out/omritning/'
HJ = dict(rowan='Rowan', mira='Mira', pell='Pell', kit='Kit', fenna='Fenna', bodo='Bodo', aurelia='Aurelia', brann='Brann')
MO = dict(glob='Daggklump', tornling='Törnling', wolf='Varg', boar='Vildsvin', mossglob='Mossklump', shroom='Svampis', treant='Trädvarelse', bat='Fladdermus', skeleton='Bengångare', wraith='Tomhetsande', warden='Kryptans väktare', imp='Glödimp', salamander='Salamander', golem='Basaltgolem', wyvern='Glöddraken', shade='Skymningsskugga', gloomglob='Dysterklump', gloomwolf='Dystertand', duskknight='Skymningsriddare', dusking='Skymningskungen')
D = [('titel', 'Titeln och borgen', 'Ny logotyp, skog och kullar runt borgen, gatsten, fanor på byggnaderna.', dict(titel='Titelskärmen', borg='Borgen', **{'borg-port': 'Porten', 'borg-skattkammaren': 'Skattkammaren', 'borg-smedjan': 'Smedjan', 'borg-kapellet': 'Kapellet', 'borg-gard': 'Övningsgården', 'borg-hjaltar': 'Hjältarna på gården'})),
 ('kartor', 'Kartorna', 'Ny mark, stigar, flod, lava och skyltar med siffror som sitter på sina platser.', {'karta-' + k: v for k, v in dict(ang='Gröndalsängarna', skog='Törnskogen', krypta='Den sjunkna kryptan', glod='Glödtopparna', skymning='Skymningstornet').items()}),
 ('strider', 'Striderna', 'Himmel med berg, gräs som växer ur marken, lövträd med riktiga blad och färgade konturer i stället för svarta.', {'strid-ang': 'Gröndalsängarna', 'strid-slag': 'Ett slag', 'strid-formagor': 'Förmågorna', 'strid-skog': 'Törnskogen', 'strid-krypta': 'Kryptan', 'strid-glod': 'Glödtopparna', 'strid-skymning': 'Skymningstornet', 'strid-skymning-boss': 'Sista bossen'}),
 ('hjaltar', 'Hjältarna', 'Större huvuden, nättare axelskydd, varmt ljus och målad skugga.', {'hjalte-' + k: v for k, v in HJ.items()}),
 ('monster', 'Monstren', 'Alla 20 i samma ljus och med samma linjer som hjältarna.', {'monster-' + k: v for k, v in MO.items()}),
 ('menyer', 'Menyerna', '48 egna ikoner i stället för telefonens emojis, nya paneler, knappar och porträtt.', {'ruta-treasury': 'Skattkammaren', 'ruta-forge': 'Smedjan', 'ruta-chapel': 'Kapellet', 'ruta-yard': 'Övningsgården', 'ruta-gava': 'Dagens gåva', 'ruta-uppgifter': 'Dagens uppgifter', 'ruta-jakter': 'Dagens jakter', 'ruta-installningar': 'Inställningar', 'sida-hjaltar': 'Hjältar', 'ruta-hjalte': 'En hjälte', 'ruta-utrustning': 'Utrustning', 'ruta-forbered': 'Inför striden', 'sida-butik': 'Butiken', 'sida-vanner': 'Vänner', 'seger': 'Seger'}),
 ('guide', 'Guiden', 'Samma steg som förut, i den nya stilen.', {'guide-borg': 'Borgen', 'guide-karta': 'Kartan', 'guide-forbered': 'Inför striden', 'guide-strid': 'Första slaget'})]
n = sum(len(d[3]) for d in D); STATUS = os.environ.get('STATUS', 'Ligger i TestFlight som 2.0 (7).'); ut = []
for id_, rub, txt, sc in D:
    ut.append(f'<section id="{id_}"><h2>{rub} <span>{len(sc)} vyer</span></h2><p class="t">{txt}</p><div class="rutnat">')
    for s, namn in sc.items():
        for k in ('fore', 'efter'):
            im = Image.open(f'{I}{s}-{k}.png').convert('RGB'); im.thumbnail((780, 1688)); im.save(f'{UT}/b/{s}-{k}.jpg', quality=84, optimize=True)
        ut.append(f'<div class="par"><h3>{html.escape(namn)}</h3><figure><img loading="lazy" src="b/{s}-fore.jpg" alt="{namn} före"><figcaption>Före</figcaption></figure><figure><img loading="lazy" src="b/{s}-efter.jpg" alt="{namn} efter"><figcaption class="e">Efter</figcaption></figure></div>')
    ut.append('</div></section>')
nav = ' '.join(f'<a href="#{d[0]}">{d[1]}</a>' for d in D)
open(UT + '/index.html', 'w', encoding='utf8').write(f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dawnkeep Heroes – omritningen, före och efter</title>
<style>body{{margin:0;background:#1a1236;color:#fff6e4;font:16px/1.5 system-ui,sans-serif}}header{{background:#2a1e56;padding:18px 20px;border-bottom:3px solid #ffd257}}h1{{margin:0 0 4px;font-size:22px}}header p{{margin:0;color:#d3c6ea}}
nav{{position:sticky;top:0;background:#1a1236ee;padding:10px 12px;overflow-x:auto;white-space:nowrap;z-index:2;border-bottom:1px solid #46367e}}nav a{{color:#ffd257;text-decoration:none;margin-right:14px;font-size:15px}}
main{{max-width:1500px;margin:0 auto;padding:12px}}section{{margin:0 0 30px;scroll-margin-top:50px}}h2{{font-size:20px;margin:0;border-bottom:2px solid #46367e;padding-bottom:4px}}h2 span{{font-size:13px;color:#b8a9d8;font-weight:normal}}.t{{color:#d3c6ea;margin:6px 0 10px}}
.rutnat{{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}}.par{{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#271c4e;padding:10px;border-radius:12px}}.par h3{{grid-column:1/-1;margin:0;font-size:15px}}figure{{margin:0}}img{{width:100%;height:auto;aspect-ratio:390/844;border-radius:8px;display:block}}figcaption{{font-size:13px;color:#b8a9d8}}figcaption.e{{color:#8fe07a;font-weight:600}}</style></head><body>
<header><h1>Dawnkeep Heroes – omritningen</h1><p>{n} vyer, före till vänster och efter till höger. Allt är omritat i spelets egen 3D-stil: världen, hjältarna, monstren, ikonerna och menyerna. {STATUS}</p></header><nav>{nav}</nav><main>{"".join(ut)}</main></body></html>'''); print(n, 'vyer')
