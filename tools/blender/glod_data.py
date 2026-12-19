# Glödtopparnas monster (område 3 i js/data.js MONSTERS): färger och ansiktsdata.
# Läses både av ansikte_glod.py (vanlig Python + PIL) och monster_glod.py (Blender), så filen får inte importera något.
# hud = huvudfärgen (fjäll/sten/hud), har = mörka plåtar och kammar, har2 = ljus buk, glod = lavaglöd, ogon = iris, frans = ögonlinje.

GLOD = {
    'salamander': dict(
        art='salamander', hud='#7a3426', hud2='#4e1e1a', har='#2a1a1e', har2='#f2a25a', ogon='#ffd21a', frans='#1a0806', bryn='#2a1210',
        glod='#ff7a1a', glod2='#ffd04a', klo='#1e1214', ben='#f0e2c4', mun='#3a0a0c', tunga='#ff8a3a'),
    'golem': dict(
        art='golem', hud='#5c5660', hud2='#3c3640', har='#857a80', har2='#2a2530', ogon='#ffb020', frans='#120a08', bryn='#1a1418',
        glod='#ff6410', glod2='#ffc040', klo='#1a161c', ben='#8a7a6a', mun='#1a0604', tunga='#ff7a20'),
    'imp': dict(
        art='imp', hud='#c8402e', hud2='#82201c', har='#3a1418', har2='#f6a060', ogon='#ffe23a', frans='#1a0606', bryn='#4a0e10',
        glod='#ffa020', glod2='#fff07a', klo='#24141a', ben='#efe0c0', mun='#4a0a12', tunga='#ff6a7a', vinge='#7a1e22', horn='#f2e0c2', trim='#d8a040'),
    'wyvern': dict(
        art='wyvern', hud='#58404c', hud2='#34222e', har='#22161e', har2='#d8683a', ogon='#ffcc30', frans='#140808', bryn='#1c1014',
        glod='#ff7a20', glod2='#ffd860', klo='#1a1014', ben='#efe2c8', mun='#3a0a0c', tunga='#e8604a', vinge='#7a2420', horn='#e8dcc4',
        trim='#c8963a'),
}
