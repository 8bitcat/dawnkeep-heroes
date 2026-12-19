# Törnskogens monster (js/data.js MONSTERS, område 1): färger och ansikte. Läses av ansikte_skog.py (PIL) och monster_skog.py (Blender).
# Bygg: python tools/blender/ansikte_skog.py && blender -b --python tools/blender/monster_skog.py -- <id>
# Materialen har 3–5 toner: hud (bas), har (mörk), har2 (ljus), plus egna toner per monster.

SKOG = {
    # Mossklump: en daggklump som legat i skogen för länge — grön, mossig, med stenar, småväxter och en svamp på ryggen.
    'mossglob': dict(hud='#5f9c44', har='#335c28', har2='#a8d070', ogon='#e8a818', frans='#16240e', bryn='#2a4a1c', kind='#d8805a',
                     glod='#d8ff7a', sten='#8c877c', sten2='#5c5850', sten3='#b4ae9e', svamp='#c4423a', svamp2='#f2e6cc', blad='#4e8e36', extra=[]),
    # Sporhatt: svampvarelse med stor fläckig hatt, skivor under, glödande sporer.
    'shroom': dict(hud='#ecdcbc', hud2='#b89c78', har='#6a1c2a', har2='#f6ecd8', hatt='#a82e3c', hatt3='#d8505a', skivor='#d6b48c',
                   ogon='#a8e81c', frans='#241216', bryn='#5a2422', kind='#c86a8a', glod='#c8ff4a', mossa='#4a6e34', mossa2='#7a9a44',
                   lader='#4a3426', extra=[]),
    # Skymningsfladdermus: stor fladdermus med läderartade vingar, glödande ögon och huggtänder.
    'bat': dict(hud='#5c4c6c', har='#2c2236', har2='#b2a2c2', vinge='#6e2e44', vinge2='#341824', vinge3='#9a4a5e', orainne='#c46a80',
                ogon='#ff3020', frans='#120a14', bryn='#1e1426', glod='#ff4a2e', klo='#ece2d0', nos='#d0788a', extra=[]),
    # Äldste Törnrygg: uråldrigt trädväsen med barkrustning, törnrygg, grenhorn, glödande ögon och rotfötter.
    'treant': dict(hud='#5e4432', har='#3a2a1e', har2='#8e6e4e', bark3='#a88a66', mossa='#3e6a30', mossa2='#7aa84a', torn='#2c1e18',
                   torn2='#c8b48a', ogon='#c8ff3a', frans='#140c08', bryn='#2a1c12', glod='#a8ff40', blad='#5a8a34', bar='#b81e36',
                   svamp='#d8a040', extra=[]),
}
