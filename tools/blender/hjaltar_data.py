# De åtta animehjältarna: färger, ansikte och form. Läses både av ansikte.py (vanlig Python + PIL) och hjalte.py (Blender).
# Rustningarna har tung, gotisk kraftrustning som förebild (stora axelskydd, tjock bröstplåt, sigill, ryggaggregat),
# men alla märken och former är våra egna: Dawnkeeps sol, stjärna, låga, blad och blixt.

HJALTAR = {
    'rowan': dict(
        klass='Riddare', hud='#f6caa8', har='#d23a1c', har2='#ff7a3a', ogon='#3a8ae8', frans='#2a1410',
        ogonform='skarp', bryn='arg', mun='flin', extra=['arr'],
        rustning='#dfe6f0', rustning2='#8a96aa', trim='#e8b440', tyg='#c4302c', tyg2='#7a1c1e', under='#262a38', glod='#5ac8ff',
        hojd=1.0, bredd=1.0, kvinna=False),
    'mira': dict(
        klass='Präst', hud='#fbe0cc', har='#eeeaf6', har2='#ffffff', ogon='#f0a428', frans='#3a2a3a',
        ogonform='mjuk', bryn='hog', mun='smil', extra=['rodnad'],
        rustning='#f4ecdc', rustning2='#b8a888', trim='#e8b440', tyg='#fbf8f0', tyg2='#a8243a', under='#2a2228', glod='#ffd870',
        hojd=0.96, bredd=0.9, kvinna=True),
    'pell': dict(
        klass='Magiker', hud='#f2c8a8', har='#2c58b0', har2='#5a9aff', ogon='#a464ff', frans='#1a1428',
        ogonform='smal', bryn='lugn', mun='lugn', extra=[],
        rustning='#6a7488', rustning2='#3c4458', trim='#c89a48', tyg='#24305a', tyg2='#161c38', under='#1c1e2c', glod='#9a8aff',
        hojd=0.98, bredd=0.92, kvinna=False),
    'kit': dict(
        klass='Tjuv', hud='#eac0a0', har='#1e1c26', har2='#f0f0f8', ogon='#ff3a3a', frans='#120c10',
        ogonform='smal', bryn='arg', mun='dold', extra=['streck'],
        rustning='#464a5c', rustning2='#24242e', trim='#c8ccd8', tyg='#b02438', tyg2='#3a1018', under='#141418', glod='#ff3a4a',
        hojd=0.95, bredd=0.88, kvinna=False),
    'fenna': dict(
        klass='Jägare', hud='#f4c8a4', har='#4ac89a', har2='#a8ffd8', ogon='#f0a030', frans='#1a2a20',
        ogonform='mjuk', bryn='arg', mun='flin', extra=['rodnad'],
        rustning='#4a7a44', rustning2='#2a4a2a', trim='#c08440', tyg='#2e4a2a', tyg2='#1c2e1a', under='#1e2420', glod='#7aff9a',  glodstyrka=3,
        hojd=0.96, bredd=0.9, kvinna=True),
    'bodo': dict(
        klass='Munk', hud='#b47c56', har='#1e1a1a', har2='#4a4040', ogon='#e0a030', frans='#1a0e08',
        ogonform='skarp', bryn='arg', mun='bestamd', extra=['punkt'],
        rustning='#e07020', rustning2='#2a2420', trim='#e8c060', tyg='#f09030', tyg2='#3a2418', under='#2a2420', glod='#ffa040',
        hojd=1.02, bredd=1.08, kvinna=False),
    'aurelia': dict(
        klass='Sollansiär', hud='#fadcc4', har='#f8c84a', har2='#fff0a0', ogon='#48a8f0', frans='#3a2410',
        ogonform='mjuk', bryn='lugn', mun='flin', extra=['solmarke'],
        rustning='#f0c860', rustning2='#a87828', trim='#fff4d8', tyg='#4a8ad8', tyg2='#1e4a8a', under='#2a2a3a', glod='#fff0b0',
        hojd=0.97, bredd=0.92, kvinna=True),
    'brann': dict(
        klass='Bastion (ny)', hud='#dca07c', har='#e4e4ee', har2='#ffffff', ogon='#40d8ff', frans='#1a1418',
        ogonform='smal', bryn='arg', mun='bestamd', extra=['arr_nasa'],
        rustning='#4c5466', rustning2='#2c3240', trim='#c07a3a', tyg='#6a1c1e', tyg2='#3a0e10', under='#1c1e26', glod='#60e0ff', glodstyrka=2.2,
        hojd=1.07, bredd=1.2, kvinna=False),
}
# Monster i samma stil (byggs av hjalte.py men ingår inte i hjältarnas ark)
HJALTAR['tornling'] = dict(
    klass='Monster', hud='#3f8a4e', har='#6a2a52', har2='#e85a9a', ogon='#ffd020', frans='#140a0c',
    ogonform='monster', bryn='arg', mun='monster', extra=['monsterstreck'],
    rustning='#5a3a26', rustning2='#3a2414', trim='#2a1a10', tyg='#7a3a2a', tyg2='#3a2414', under='#3f8a4e', glod='#c8ff50',
    hojd=0.82, bredd=1.05, kvinna=False, monster=True, armlangd=1.35, bar_kropp=True)
# Gröndalsängarnas monster (js/data.js MONSTERS): byggs av monster.py, ansiktena av ansikte_djur.py.
# art = kroppsbyggnad, mun = munnens ritsätt. Uttrycken är monstrens: neutral, blunk, skrik, ont, dod.
HJALTAR['glob'] = dict(
    klass='Monster', art='glob', hud='#86dce6', har='#3aa6bc', har2='#e2fcff', ogon='#2a78d8', frans='#123248', bryn='#2a7a90',
    glod='#c8f8ff', kind='#ff9ab0', hojd=0.95, kvinna=False, monster=True, extra=[])
HJALTAR['wolf'] = dict(
    klass='Monster', art='wolf', hud='#8c93a2', har='#4c5262', har2='#dfe3ea', ogon='#ffc21a', frans='#14121a', bryn='#2e3240',
    glod='#ffd34a', arr='#d98c8c', nos='#1a1620', hojd=1.5, kvinna=False, monster=True, extra=['arr'])
HJALTAR['boar'] = dict(
    klass='Boss', art='boar', hud='#7a5440', har='#3a2620', har2='#b8aca0', ogon='#ff4a1a', frans='#1a0e0a', bryn='#2a1a14',
    glod='#ff7a30', arr='#d0907c', farg='#d8382a', farg2='#f2ead8', tryne='#c89080',
    rustning='#6a6e78', rustning2='#3e424c', trim='#a87a3a', tyg='#8a2a22', tyg2='#4a1a14', lader='#5a3420',
    hojd=3.0, kvinna=False, monster=True, extra=['arr', 'krigsmalning'])
ORDNING =['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann']
