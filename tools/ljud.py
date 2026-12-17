# Bygger spelets ljud ur ljudbiblioteket (D:\GamesProjects\ljudbibliotek, bara CC0 1.0).
# Musiken kopieras orörd (slingorna har en edit list som gör skarven sömlös). Effekterna klipps, tonhöjdsändras och
# ljudnivån jämnas till ungefär samma medelnivå (−19 dB, toppen högst −1 dBFS), mono AAC 96 kbit/s.
#   python tools/ljud.py            # bygger allt som saknas
#   python tools/ljud.py --om       # bygger om allt
import json, os, re, shutil, subprocess, sys

BIB = 'D:/GamesProjects/ljudbibliotek'
UT = os.path.join(os.path.dirname(__file__), '..', 'audio')
OM = '--om' in sys.argv

MUSIK = {
    'keep': 'oga_medieval_the_old_tower_inn_loop_the_old_tower_inn',
    'battle': 'oga_fast_fight_battle_music_looped_fight_looped',
    'boss': 'oga_boss_battle_2_symphonic_metal_boss_battle_2_metal_loop',
    'meadow': 'oga_jrpg_pack_1_exploration_exploration1_grasslands',
    'forest': 'oga_medieval_the_bards_tale_loop_the_bards_tale',
    'crypt': 'oga_creepy_creep',
    'ember': 'oga_jrpg_pack_1_exploration_exploration3_tha_el_mines',
    'dusk': 'oga_jrpg_pack_1_exploration_exploration4_prairie_nights',
}
# namn: (id, tonhöjd, max längd s, extra dB)
SFX = {
    'tap': ('kenney_ui_audio_click3', 1, 0.2, -4),
    'oppna': ('kenney_interface_sounds_open_002', 1, 0.5, -3),
    'stang': ('kenney_interface_sounds_close_002', 1, 0.5, -3),
    'coins': ('kenney_rpg_audio_handlecoins2', 1, 0.6, 0),
    'equip': ('kenney_rpg_audio_clothbelt', 1, 0.7, 0),
    'levelup': ('kenney_music_jingles_jingles_pizzi03_pizzicato_jingles', 1, 1.5, 0),
    'victory': ('oga_cozy_puzzle_jingle_result_cozy_puzzle_clear_jingle', 1, 6, -2),
    'defeat': ('oga_cozy_puzzle_jingle_result_cozy_puzzle_failure_jingle', 1, 6, -2),
    'heal': ('magi_glitter', 1, 0.9, 0),
    'revive': ('oga_magic_spell_sfx_magical_3', 1, 1.6, 0),
    'buff': ('oga_magic_spell_sfx_magical_5', 1.1, 1.2, -1),
    'debuff': ('oga_magic_spell_sfx_magical_2', 0.75, 1.2, -1),
    'your_turn': ('oga_interface_sounds_confirmation_001', 1, 0.4, -3),
    'wave': ('oga_80_cc0_rpg_sfx_creature_roar_01', 1, 0.8, -1),
    'potion': ('oga_202_more_sound_effects_drink_01', 1, 0.6, 0),
    'poison': ('oga_80_cc0_rpg_sfx_creature_slime_01', 1, 0.6, 0),
    'guard': ('kenney_impact_sounds_impactplate_medium_000', 1, 0.5, -1),
    'charge': ('oga_dark_ambiences_ambience_2', 1, 1.6, 0),
    'burst': ('oga_magic_spell_sfx_magical_4', 1, 1.9, 1),
    'battle_start': ('kenney_rpg_audio_drawknife1', 1, 0.8, 0),
    'hit_weak': ('kenney_impact_sounds_impactpunch_heavy_000', 1, 0.5, 1),
    'hit_crit': ('kenney_impact_sounds_impactmetal_heavy_000', 1, 0.6, 1),
    'slash': ('oga_80_cc0_rpg_sfx_blade_01', 1, 0.4, 0),
    'claw': ('kenney_rpg_audio_knifeslice', 1.15, 0.45, 0),
    'punch': ('kenney_impact_sounds_impactpunch_medium_000', 1, 0.4, 0),
    'arrow': ('kenney_rpg_audio_knifeslice2', 1.45, 0.4, -1),
    'fire': ('oga_magic_spell_sfx_magical_1_0', 0.9, 1.2, 0),
    'frost': ('kenney_impact_sounds_impactglass_medium_000', 1.1, 0.6, -1),
    'spark': ('kenney_digital_audio_zap1', 1, 0.7, -3),
    'holy': ('oga_100_cc0_sfx_bell_02', 1, 0.8, -1),
    'dark': ('oga_magic_spell_sfx_magical_7_0', 0.7, 1.4, 0),
    'ko': ('oga_80_cc0_rpg_sfx_creature_die_01', 1, 0.8, -1),
    'ko_hero': ('kenney_impact_sounds_impactsoft_heavy_000', 0.9, 0.6, 0),
}

kat = {x['id']: x for x in json.load(open(f'{BIB}/katalog.json', encoding='utf-8'))['ljud']}


def kalla(i):
    x = kat.get(i)
    if not x:
        raise SystemExit(f'saknas i katalogen: {i}')
    if not x['licens'].startswith('CC0'):
        raise SystemExit(f'inte CC0: {i} ({x["licens"]})')
    return x, f'{BIB}/{x["fil"]}'


def medel(fil):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', fil, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'mean_volume: (-?[\d.]+) dB', r.stderr); p = re.search(r'max_volume: (-?[\d.]+) dB', r.stderr)
    return float(m.group(1)), float(p.group(1))


def main():
    os.makedirs(f'{UT}/music', exist_ok=True); os.makedirs(f'{UT}/sfx', exist_ok=True)
    tack = []
    for n, i in MUSIK.items():
        x, src = kalla(i); dst = f'{UT}/music/{n}.m4a'
        if OM or not os.path.exists(dst):
            shutil.copyfile(src, dst); print('musik', n, '<-', i)
        tack.append((f'music/{n}', x))
    tmp = f'{UT}/sfx/_tmp.wav'
    for n, (i, pitch, maxs, extra) in SFX.items():
        x, src = kalla(i); dst = f'{UT}/sfx/{n}.m4a'
        tack.append((f'sfx/{n}', x))
        if not OM and os.path.exists(dst):
            continue
        af = []
        if pitch != 1:
            af.append(f'asetrate=44100*{pitch},aresample=44100')
        af.append(f'atrim=0:{maxs},afade=t=out:st={max(0, maxs - 0.06):.3f}:d=0.06')
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', '44100', '-af', ','.join(af), tmp], check=True)
        mv, pk = medel(tmp)
        gain = min(-19 - mv + extra, -1 - pk)
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', tmp, '-af', f'volume={gain:.2f}dB', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', dst], check=True)
        print(f'sfx {n:12} <- {i}  ({mv:.1f} dB, topp {pk:.1f}, +{gain:.1f})')
    if os.path.exists(tmp):
        os.remove(tmp)
    with open(f'{UT}/CREDITS.md', 'w', encoding='utf-8') as f:
        f.write('# Ljud i Dawnkeep Heroes\n\nAllt är CC0 1.0 (public domain) ur 8bitcats ljudbibliotek. Erkännande krävs inte, men tack ändå:\n\n')
        for fil, x in tack:
            f.write(f'- `{fil}.m4a`: {x["titel_i_kallan"] or x["namn"]}, {x["upphovsperson"]} ({x["kalla"]}) {x["url"]}\n')


main()
