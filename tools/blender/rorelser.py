# Rörelser för striden: åtta per hjälte utöver vilan.
#   slag1, slag2  vanliga slag (kombo)
#   ladda         laddar superslaget (bild 0–10 in, 10–30 loopas medan knappen hålls)
#   super         superslaget (börjar i laddposen)
#   trollA, trollB två trollformler/förmågor
#   hit           träff
#   seger         segerpose
# Bilder i 30 fps. Effekterna läggs i arenan (tools/stilprov/arena/drag.js) på samma bildnummer.
# Ben: X framåt/uppåt för armar och lår, negativ X böjer knät, positiv X böjer armbågen.
# Armar ut åt sidan: höger -Z, vänster +Z. hips.loc: y upp, z bakåt (negativ = framåt).


def gor(ready):
    def k(*ds, **over):
        d = dict(ready)
        for x in ds:
            d.update({kk.replace('__', '.'): v for kk, v in x.items()})
        d.update({kk.replace('__', '.'): v for kk, v in over.items()})
        return d

    def dk(**delta):
        d = dict(ready)
        for kk, v in delta.items():
            b = kk.replace('__', '.')
            o = d.get(b, (0, 0, 0))
            d[b] = tuple(a + c for a, c in zip(o, v))
        return d
    return k, dk


def traff(ready):
    k, dk = gor(ready)
    return {0: ready, 4: dk(spine=(-14, 0, 0), chest=(-18, 0, 0), head=(-20, 0, 0), upperarm_r=(-15, 0, -20), upperarm_l=(-15, 0, 20), hips__loc=(0, -0.05, 0.1)),
            9: dk(spine=(-8, 0, 0), chest=(-10, 0, 0), head=(-10, 0, 0), hips__loc=(0, -0.03, 0.06)), 18: ready}


STA = dict(thigh_l=(6, 0, 6), shin_l=(-8, 0, 0), foot_l=(2, 0, 0), thigh_r=(-4, 0, -6), shin_r=(-6, 0, 0), foot_r=(2, 0, 0), hips__loc=(0, 0, 0), hips=(0, 0, 0))

# Svingar (granskning 18 dec): uppladdning → träff mitt i slaget → uppföljning förbi målet → kort hållning → vila.
# Vridning: spine/chest/hips Y negativ = höger axel bakåt (uppladdning för högerhand), positiv = höger axel fram.
BAK = dict(hips__loc=(0, -0.02, 0.05), thigh_l=(20, 0, 8), shin_l=(-22, 0, 0), thigh_r=(-2, 0, -6), shin_r=(-18, 0, 0))      # vikten bak
STEG = dict(hips__loc=(0, -0.05, -0.10), thigh_l=(38, 0, 10), shin_l=(-42, 0, 0), thigh_r=(-14, 0, -6), shin_r=(-16, 0, 0))  # främre foten kliver fram
STEG2 = dict(hips__loc=(0, -0.07, -0.14), thigh_l=(44, 0, 10), shin_l=(-50, 0, 0), thigh_r=(-20, 0, -6), shin_r=(-18, 0, 0))  # vikten helt fram
UTFALL = dict(hips__loc=(0, -0.08, -0.20), thigh_l=(52, 0, 10), shin_l=(-56, 0, 0), thigh_r=(-24, 0, -6), shin_r=(-14, 0, 0))  # djupt utfall (stöt)


def sving(k, ladd, traff, folj, f=(7, 12, 16, 20, 31), hall=None):
    """0 vila, f0 uppladdning, f1 träff, f2 uppföljning, f3 hållning slut, f4 vila."""
    return {0: k(), f[0]: k(**ladd), f[1]: k(**traff), f[2]: k(**folj), f[3]: k(**(hall or folj)), f[4]: k()}


def skoldslag(k, f=(7, 12, 15, 19, 33)):
    """Sköldslag med vänster arm: vrid bort, stöt genom målet med höften, följ igenom."""
    return sving(k, dict(BAK, upperarm_l=(20, 0, 10), forearm_l=(105, 0, 0), spine=(2, 24, 0), chest=(0, 28, 0), head=(-4, -18, 0), hips=(0, 12, 0)),
                 dict(STEG, upperarm_l=(88, 0, -8), forearm_l=(20, 0, 0), spine=(10, -14, 0), chest=(8, -18, 0), head=(-6, 12, 0), hips=(0, -6, 0), hips__loc=(0, -0.05, -0.12)),
                 dict(STEG2, upperarm_l=(95, 0, -22), forearm_l=(15, 0, 0), spine=(14, -26, 0), chest=(10, -32, 0), head=(-8, 22, 0), hips=(0, -12, 0), hips__loc=(0, -0.06, -0.16)), f)


def rorelser(namn, ready):
    k, dk = gor(ready)
    A = {'hit': traff(ready)}
    if namn == 'rowan':
        # snabbhugg: diagonalt från höger axel, genom målet, ner till vänster höft
        A['slag1'] = sving(k, dict(BAK, upperarm_r=(150, 0, -55), forearm_r=(70, 0, 0), hand_r=(10, 0, 0), spine=(0, -26, 0), chest=(-4, -30, 0), head=(-6, 24, 0), hips=(0, -8, 0)),
                           dict(STEG, upperarm_r=(85, 0, -8), forearm_r=(10, 0, 0), hand_r=(-60, 0, 0), spine=(12, 6, 0), chest=(10, 8, 0), head=(-6, -6, 0), hips=(0, 8, 0)),
                           dict(STEG2, upperarm_r=(44, 0, 40), forearm_r=(15, 0, 0), hand_r=(-55, 0, 0), spine=(22, 24, 0), chest=(16, 30, 0), head=(-10, -26, 0), hips=(0, 18, 0)),
                           (6, 11, 15, 19, 30))
        # bakåthugg: från vänster sida, vågrätt genom målet, ut till höger
        A['slag2'] = sving(k, dict(BAK, upperarm_r=(130, 0, -90), forearm_r=(20, 0, 0), hand_r=(-45, 0, 0), spine=(4, 36, 0), chest=(2, 42, 0), head=(-4, -34, 0), hips=(0, 18, 0)),
                           dict(STEG, upperarm_r=(90, 0, -90), forearm_r=(5, 0, 0), hand_r=(-60, 0, 0), spine=(8, -6, 0), chest=(6, -8, 0), head=(-4, 6, 0), hips=(0, -2, 0)),
                           dict(STEG2, upperarm_r=(10, 0, -90), forearm_r=(5, 0, 0), hand_r=(-55, 0, 0), spine=(8, -28, 0), chest=(6, -34, 0), head=(-4, 26, 0), hips=(0, -14, 0)))
        lad = k(hips__loc=(0, -0.09, 0.02), thigh_l=(42, 0, 12), shin_l=(-52, 0, 0), thigh_r=(-22, 0, -12), shin_r=(-30, 0, 0), foot_r=(20, 0, 0),
                spine=(12, -24, 0), chest=(6, -30, 0), head=(-12, 30, 0), upperarm_r=(-28, 0, -34), forearm_r=(34, 0, 0), hand_r=(-20, 0, 0), upperarm_l=(50, 0, 6), forearm_l=(80, 0, 0))
        lad2 = dict(lad, **{'spine': (14, -25, 0), 'hips.loc': (0, -0.1, 0.02)})
        A['ladda'] = {0: ready, 10: lad, 20: lad2, 30: lad}
        A['super'] = {0: lad,
                      7: k(hips__loc=(0, 0.28, -0.12), thigh_l=(70, 0, 10), shin_l=(-100, 0, 0), thigh_r=(40, 0, -10), shin_r=(-90, 0, 0), upperarm_r=(175, 0, -10), forearm_r=(25, 0, 0), hand_r=(0, 0, 0),
                           spine=(-10, 0, 0), chest=(-12, 0, 0), head=(-16, 0, 0), upperarm_l=(40, 0, 30), forearm_l=(60, 0, 0)),
                      14: k(hips__loc=(0, -0.2, -0.26), thigh_l=(72, 0, 12), shin_l=(-82, 0, 0), thigh_r=(-30, 0, -10), shin_r=(-40, 0, 0), foot_r=(20, 0, 0), spine=(30, 0, 0), chest=(24, 0, 0), head=(-32, 0, 0),
                            upperarm_r=(62, 0, 0), forearm_r=(0, 0, 0), hand_r=(-40, 0, 0), upperarm_l=(20, 0, 30), forearm_l=(50, 0, 0)),
                      26: k(hips__loc=(0, -0.2, -0.26), thigh_l=(72, 0, 12), shin_l=(-82, 0, 0), thigh_r=(-30, 0, -10), shin_r=(-40, 0, 0), foot_r=(20, 0, 0), spine=(28, 0, 0), chest=(22, 0, 0), head=(-30, 0, 0),
                            upperarm_r=(60, 0, 0), forearm_r=(0, 0, 0), hand_r=(-40, 0, 0), upperarm_l=(20, 0, 30), forearm_l=(50, 0, 0)),
                      44: ready}
        A['trollA'] = skoldslag(k)  # sköldslag
        A['trollB'] = {0: ready,  # stridsrop
                       10: k(upperarm_r=(150, 0, -40), forearm_r=(20, 0, 0), upperarm_l=(70, 0, 45), forearm_l=(30, 0, 0), spine=(-10, 0, 0), chest=(-16, 0, 0), head=(-26, 0, 0), hips__loc=(0, -0.04, 0)),
                       14: k(upperarm_r=(155, 0, -40), forearm_r=(15, 0, 0), upperarm_l=(72, 0, 48), forearm_l=(28, 0, 0), spine=(-12, 0, 0), chest=(-18, 0, 0), head=(-30, 0, 0), hips__loc=(0, -0.05, 0)),
                       38: k(upperarm_r=(152, 0, -40), forearm_r=(18, 0, 0), upperarm_l=(70, 0, 45), forearm_l=(30, 0, 0), spine=(-10, 0, 0), chest=(-16, 0, 0), head=(-26, 0, 0), hips__loc=(0, -0.04, 0)),
                       52: ready}
        A['seger'] = {0: ready, 14: k(STA, upperarm_r=(172, 0, -12), forearm_r=(12, 0, 0), hand_r=(0, 0, 0), upperarm_l=(30, 0, 10), forearm_l=(70, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0), head=(-16, 0, 0)),
                      50: k(STA, upperarm_r=(170, 0, -12), forearm_r=(14, 0, 0), upperarm_l=(30, 0, 10), forearm_l=(70, 0, 0), spine=(-5, 0, 0), chest=(-7, 0, 0), head=(-14, 0, 0)), 64: ready}

    elif namn == 'mira':
        # klubbslag: rakt ovanifrån, genom målet och ner förbi höften
        A['slag1'] = sving(k, dict(BAK, upperarm_r=(170, 0, -15), forearm_r=(80, 0, 0), hand_r=(10, 0, 0), spine=(-8, -12, 0), chest=(-10, -14, 0), head=(-10, 8, 0), hips=(0, -6, 0)),
                           dict(STEG, upperarm_r=(95, 0, 5), forearm_r=(5, 0, 0), hand_r=(-50, 0, 0), spine=(14, 6, 0), chest=(12, 8, 0), head=(-8, -4, 0), hips=(0, 6, 0)),
                           dict(STEG2, upperarm_r=(20, 0, 25), forearm_r=(10, 0, 0), hand_r=(-40, 0, 0), spine=(28, 14, 0), chest=(20, 18, 0), head=(-24, -10, 0), hips=(0, 12, 0)),
                           (6, 11, 15, 19, 30))
        # svepslag: vågrätt från höger, genom målet, runt till vänster
        A['slag2'] = sving(k, dict(BAK, upperarm_r=(10, 0, -90), forearm_r=(20, 0, 0), hand_r=(-40, 0, 0), spine=(2, -28, 0), chest=(0, -34, 0), head=(-4, 26, 0), hips=(0, -12, 0)),
                           dict(STEG, upperarm_r=(90, 0, -90), forearm_r=(5, 0, 0), hand_r=(-50, 0, 0), spine=(8, 8, 0), chest=(6, 10, 0), head=(-4, -6, 0), hips=(0, 6, 0)),
                           dict(STEG2, upperarm_r=(150, 0, -90), forearm_r=(15, 0, 0), hand_r=(-50, 0, 0), spine=(10, 30, 0), chest=(8, 36, 0), head=(-4, -26, 0), hips=(0, 18, 0)))
        lad = k(upperarm_l=(165, 0, 22), forearm_l=(10, 0, 0), hand_l=(0, 0, 0), upperarm_r=(60, 0, 10), forearm_r=(95, 0, 0), head=(-26, 0, 0), spine=(-8, 0, 0), chest=(-10, 0, 0), hips__loc=(0, 0.03, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'hips.loc': (0, 0.06, 0), 'head': (-28, 0, 0)}), 30: lad}
        A['super'] = {0: lad,
                      8: k(upperarm_l=(172, 0, 15), forearm_l=(5, 0, 0), upperarm_r=(155, 0, -10), forearm_r=(25, 0, 0), spine=(-12, 0, 0), chest=(-14, 0, 0), head=(-30, 0, 0), hips__loc=(0, 0.08, 0)),
                      15: k(upperarm_r=(92, 0, 0), forearm_r=(0, 0, 0), hand_r=(-55, 0, 0), upperarm_l=(90, 0, 18), forearm_l=(0, 0, 0), hand_l=(-60, 0, 0), spine=(12, 0, 0), chest=(10, 0, 0), head=(-8, 0, 0), hips__loc=(0, -0.02, -0.06), thigh_l=(26, 0, 6), shin_l=(-28, 0, 0)),
                      30: k(upperarm_r=(90, 0, 0), forearm_r=(2, 0, 0), hand_r=(-55, 0, 0), upperarm_l=(88, 0, 18), forearm_l=(2, 0, 0), hand_l=(-60, 0, 0), spine=(12, 0, 0), chest=(10, 0, 0), head=(-8, 0, 0), hips__loc=(0, -0.02, -0.06), thigh_l=(26, 0, 6), shin_l=(-28, 0, 0)),
                      46: ready}
        A['trollA'] = {0: ready,  # helande ljus
                       10: k(upperarm_l=(125, 0, 30), forearm_l=(20, 0, 0), hand_l=(-20, 0, 0), head=(-18, -10, 0), spine=(-4, 4, 0), chest=(-6, 4, 0), upperarm_r=(30, 0, 4), forearm_r=(90, 0, 0)),
                       34: k(upperarm_l=(128, 0, 30), forearm_l=(18, 0, 0), hand_l=(-20, 0, 0), head=(-20, -10, 0), spine=(-5, 4, 0), chest=(-7, 4, 0), upperarm_r=(30, 0, 4), forearm_r=(90, 0, 0)),
                       46: ready}
        A['trollB'] = {0: ready,  # heligt skydd
                       10: k(upperarm_l=(88, 0, 15), forearm_l=(15, 0, 0), hand_l=(-60, 0, 0), upperarm_r=(40, 0, 0), forearm_r=(95, 0, 0), spine=(6, 0, 0), chest=(4, 0, 0), head=(-8, 0, 0)),
                       34: k(upperarm_l=(86, 0, 15), forearm_l=(17, 0, 0), hand_l=(-60, 0, 0), upperarm_r=(40, 0, 0), forearm_r=(95, 0, 0), spine=(6, 0, 0), chest=(4, 0, 0), head=(-8, 0, 0)),
                       46: ready}
        A['seger'] = {0: ready, 14: k(STA, upperarm_l=(165, 0, 25), forearm_l=(10, 0, 0), upperarm_r=(30, 0, 0), forearm_r=(100, 0, 0), head=(-18, 0, 8), spine=(-4, 0, 0)),
                      50: k(STA, upperarm_l=(162, 0, 25), forearm_l=(12, 0, 0), upperarm_r=(30, 0, 0), forearm_r=(100, 0, 0), head=(-16, 0, 8), spine=(-3, 0, 0)), 64: ready}

    elif namn == 'pell':
        # arkan stöt: staven dras tillbaka vid höften och stöts rakt fram mot målet med utfall
        A['slag1'] = sving(k, dict(BAK, upperarm_r=(35, 0, -10), forearm_r=(40, 0, 0), hand_r=(-100, 0, 0), upperarm_l=(30, 0, 25), forearm_l=(80, 0, 0), hand_l=(0, 0, 0),
                                   spine=(2, -10, 0), chest=(0, -12, 0), head=(-4, 12, 0), hips=(0, -6, 0)),
                           dict(UTFALL, upperarm_r=(72, 0, 4), forearm_r=(5, 0, 0), hand_r=(-100, 0, 0), upperarm_l=(55, 0, -5), forearm_l=(60, 0, 0), hand_l=(0, 0, 0),
                                spine=(14, 8, 0), chest=(10, 10, 0), head=(-6, -8, 0), hips=(0, 6, 0)),
                           dict(UTFALL, upperarm_r=(78, 0, 6), forearm_r=(2, 0, 0), hand_r=(-102, 0, 0), upperarm_l=(55, 0, -5), forearm_l=(60, 0, 0), hand_l=(0, 0, 0),
                                spine=(18, 18, 0), chest=(12, 22, 0), head=(-8, -14, 0), hips=(0, 12, 0), hips__loc=(0, -0.09, -0.24), thigh_l=(56, 0, 10), shin_l=(-60, 0, 0)),
                           (6, 10, 14, 17, 28))
        # stavslag: vågrätt från höger, genom målet, runt till vänster
        A['slag2'] = sving(k, dict(BAK, upperarm_r=(10, 0, -90), forearm_r=(15, 0, 0), hand_r=(-40, 0, 0), spine=(2, -28, 0), chest=(0, -34, 0), head=(-4, 26, 0), hips=(0, -12, 0)),
                           dict(STEG, upperarm_r=(90, 0, -90), forearm_r=(5, 0, 0), hand_r=(-60, 0, 0), spine=(8, 8, 0), chest=(6, 10, 0), head=(-4, -6, 0), hips=(0, 6, 0)),
                           dict(STEG2, upperarm_r=(150, 0, -90), forearm_r=(10, 0, 0), hand_r=(-60, 0, 0), spine=(10, 30, 0), chest=(8, 36, 0), head=(-4, -26, 0), hips=(0, 18, 0)))
        lad = k(upperarm_r=(40, 0, -10), forearm_r=(30, 0, 0), upperarm_l=(150, 0, 40), forearm_l=(20, 0, 0), hand_l=(0, 0, 0), head=(-22, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0), hips__loc=(0, 0.06, 0),
                thigh_l=(14, 0, 4), shin_l=(-30, 0, 0), thigh_r=(4, 0, -4), shin_r=(-36, 0, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'hips.loc': (0, 0.1, 0)}), 30: lad}
        A['super'] = {0: lad,  # meteor
                      8: k(upperarm_r=(168, 0, -10), forearm_r=(15, 0, 0), upperarm_l=(165, 0, 12), forearm_l=(10, 0, 0), spine=(-12, 0, 0), chest=(-14, 0, 0), head=(-32, 0, 0), hips__loc=(0, 0.12, 0),
                           thigh_l=(14, 0, 4), shin_l=(-30, 0, 0), thigh_r=(4, 0, -4), shin_r=(-36, 0, 0)),
                      16: k(upperarm_r=(100, 0, 0), forearm_r=(0, 0, 0), hand_r=(-30, 0, 0), upperarm_l=(95, 0, 10), forearm_l=(0, 0, 0), hand_l=(-60, 0, 0), spine=(14, 0, 0), chest=(12, 0, 0), head=(-8, 0, 0), hips__loc=(0, -0.02, -0.06),
                            thigh_l=(28, 0, 8), shin_l=(-30, 0, 0)),
                      34: k(upperarm_r=(98, 0, 0), forearm_r=(2, 0, 0), hand_r=(-30, 0, 0), upperarm_l=(93, 0, 10), forearm_l=(2, 0, 0), hand_l=(-60, 0, 0), spine=(14, 0, 0), chest=(12, 0, 0), head=(-8, 0, 0), hips__loc=(0, -0.02, -0.06),
                            thigh_l=(28, 0, 8), shin_l=(-30, 0, 0)),
                      50: ready}
        A['trollA'] = {0: ready,  # eldklot
                       8: k(upperarm_l=(-20, 0, 40), forearm_l=(95, 0, 0), hand_l=(-20, 0, 0), spine=(0, 26, 0), chest=(0, 30, 0), head=(-4, -20, 0)),
                       14: k(upperarm_l=(95, 0, 5), forearm_l=(5, 0, 0), hand_l=(-60, 0, 0), spine=(8, -20, 0), chest=(8, -26, 0), head=(-4, 18, 0), hips__loc=(0, -0.03, -0.06), thigh_l=(26, 0, 8), shin_l=(-28, 0, 0)),
                       18: k(upperarm_l=(92, 0, 5), forearm_l=(8, 0, 0), hand_l=(-60, 0, 0), spine=(8, -20, 0), chest=(8, -26, 0), head=(-4, 18, 0), hips__loc=(0, -0.03, -0.06), thigh_l=(26, 0, 8), shin_l=(-28, 0, 0)),
                       32: ready}
        A['trollB'] = {0: ready,  # blixt från staven
                       10: k(upperarm_r=(110, 0, -5), forearm_r=(10, 0, 0), hand_r=(-50, 0, 0), upperarm_l=(20, 0, 40), forearm_l=(60, 0, 0), spine=(6, -6, 0), chest=(4, -8, 0), head=(-6, 6, 0), hips__loc=(0, -0.02, -0.04)),
                       28: k(upperarm_r=(108, 0, -5), forearm_r=(12, 0, 0), hand_r=(-50, 0, 0), upperarm_l=(20, 0, 40), forearm_l=(60, 0, 0), spine=(6, -6, 0), chest=(4, -8, 0), head=(-6, 6, 0), hips__loc=(0, -0.02, -0.04)),
                       40: ready}
        A['seger'] = {0: ready, 14: k(STA, upperarm_r=(168, 0, -10), forearm_r=(15, 0, 0), upperarm_l=(60, 0, 40), forearm_l=(60, 0, 0), head=(-16, 0, 0), spine=(-6, 0, 0), chest=(-6, 0, 0)),
                      50: k(STA, upperarm_r=(166, 0, -10), forearm_r=(16, 0, 0), upperarm_l=(60, 0, 40), forearm_l=(60, 0, 0), head=(-14, 0, 0), spine=(-5, 0, 0)), 64: ready}

    elif namn == 'kit':
        # korshugg: båda dolkarna korsade högt, snett ner genom målet och ut förbi höfterna
        A['slag1'] = sving(k, dict(BAK, upperarm_r=(150, 0, 35), forearm_r=(50, 0, 0), upperarm_l=(150, 0, -35), forearm_l=(50, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), head=(-10, 0, 0)),
                           dict(STEG, upperarm_r=(85, 0, -15), forearm_r=(10, 0, 0), upperarm_l=(85, 0, 15), forearm_l=(10, 0, 0), spine=(16, 0, 0), chest=(10, 0, 0), head=(-14, 0, 0)),
                           dict(STEG2, upperarm_r=(20, 0, -60), forearm_r=(15, 0, 0), upperarm_l=(20, 0, 60), forearm_l=(15, 0, 0), spine=(26, 0, 0), chest=(16, 0, 0), head=(-26, 0, 0)),
                           (5, 9, 13, 16, 25))
        A['slag2'] = {0: ready,  # snurrhugg: ett helt varv, sedan högerdolken vågrätt genom målet och vidare åt vänster
                      6: k(hips=(8, -50, 0), spine=(10, -30, 0), chest=(8, -30, 0), upperarm_r=(90, 0, 40), forearm_r=(80, 0, 0)),
                      11: k(hips=(8, 200, 0), spine=(10, -10, 0), chest=(8, -10, 0), upperarm_r=(88, 0, -85), forearm_r=(5, 0, 0), upperarm_l=(80, 0, 60), forearm_l=(10, 0, 0), hips__loc=(0, 0.02, -0.04)),
                      15: k(STEG, hips=(8, 330, 0), spine=(12, 10, 0), chest=(8, 14, 0), upperarm_r=(88, 0, -10), forearm_r=(5, 0, 0), upperarm_l=(70, 0, 50), forearm_l=(20, 0, 0)),
                      18: k(STEG2, hips=(8, 380, 0), spine=(12, 24, 0), chest=(8, 30, 0), upperarm_r=(75, 0, 55), forearm_r=(15, 0, 0), upperarm_l=(60, 0, 40), forearm_l=(30, 0, 0)),
                      21: k(STEG2, hips=(8, 382, 0), spine=(12, 24, 0), chest=(8, 30, 0), upperarm_r=(72, 0, 57), forearm_r=(15, 0, 0), upperarm_l=(60, 0, 40), forearm_l=(30, 0, 0)),
                      30: k(hips=(8, 370, 0))}
        lad = k(hips__loc=(0, -0.13, 0.02), thigh_l=(72, 0, 18), shin_l=(-105, 0, 0), thigh_r=(10, 0, -20), shin_r=(-85, 0, 0), spine=(30, -10, 0), chest=(20, -10, 0),
                upperarm_r=(-40, 0, -30), forearm_r=(60, 0, 0), upperarm_l=(-40, 0, 30), forearm_l=(60, 0, 0), head=(-36, 8, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'hips.loc': (0, -0.14, 0.02), 'spine': (32, -10, 0)}), 30: lad}
        x1 = k(upperarm_r=(125, 0, 30), forearm_r=(60, 0, 0), upperarm_l=(125, 0, -30), forearm_l=(60, 0, 0), spine=(8, 0, 0), chest=(0, 0, 0), hips__loc=(0, -0.04, -0.1))
        x2 = k(upperarm_r=(40, 0, -55), forearm_r=(10, 0, 0), upperarm_l=(40, 0, 55), forearm_l=(10, 0, 0), spine=(24, 0, 0), chest=(14, 0, 0), hips__loc=(0, -0.07, -0.14))
        A['super'] = {0: lad, 4: x1, 8: x2, 12: dict(x1, hips=(8, 100, 0)), 16: dict(x2, hips=(8, 190, 0)), 20: dict(x1, hips=(8, 280, 0)),
                      25: k(hips=(8, 370, 0), upperarm_r=(95, 0, -90), forearm_r=(0, 0, 0), upperarm_l=(95, 0, 90), forearm_l=(0, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0), head=(-16, 0, 0), hips__loc=(0, 0.04, 0)),
                      36: k(hips=(8, 370, 0), upperarm_r=(92, 0, -88), forearm_r=(2, 0, 0), upperarm_l=(92, 0, 88), forearm_l=(2, 0, 0), spine=(-5, 0, 0), chest=(-7, 0, 0), head=(-14, 0, 0), hips__loc=(0, 0.03, 0)),
                      46: k(hips=(8, 370, 0))}
        A['trollA'] = {0: ready,  # kastknivar
                       6: k(upperarm_r=(150, 0, -20), forearm_r=(95, 0, 0), spine=(4, -22, 0), chest=(2, -26, 0), head=(-14, 18, 0)),
                       11: k(upperarm_r=(92, 0, 12), forearm_r=(0, 0, 0), hand_r=(-30, 0, 0), spine=(14, 16, 0), chest=(10, 20, 0), head=(-16, -10, 0), hips__loc=(0, -0.04, -0.08)),
                       15: k(upperarm_r=(80, 0, 18), forearm_r=(5, 0, 0), hand_r=(-30, 0, 0), spine=(14, 18, 0), chest=(10, 22, 0), head=(-16, -10, 0), hips__loc=(0, -0.04, -0.08)),
                       27: ready}
        A['trollB'] = {0: ready,  # rökbomb
                       6: k(upperarm_l=(110, 0, 20), forearm_l=(70, 0, 0), spine=(4, 10, 0)),
                       10: k(upperarm_l=(30, 0, 10), forearm_l=(10, 0, 0), hand_l=(-40, 0, 0), spine=(24, 0, 0), chest=(14, 0, 0), hips__loc=(0, -0.08, 0)),
                       14: lad, 34: lad, 44: ready}
        A['seger'] = {0: ready, 14: k(STA, upperarm_r=(150, 0, -30), forearm_r=(40, 0, 0), upperarm_l=(20, 0, 25), forearm_l=(110, 0, 0), head=(-8, -12, 10), spine=(-2, 0, 0), chest=(-2, 0, 0)),
                      50: k(STA, upperarm_r=(148, 0, -30), forearm_r=(42, 0, 0), upperarm_l=(20, 0, 25), forearm_l=(110, 0, 0), head=(-6, -12, 10)), 64: ready}

    elif namn == 'fenna':
        dra = dict(upperarm_l=(88, 0, -5), forearm_l=(0, 0, 0), upperarm_r=(88, 0, -22), forearm_r=(150, 0, 0), spine=(2, -20, 0), chest=(0, -26, 0), head=(-4, 26, 0))
        sla = dict(upperarm_l=(88, 0, -5), forearm_l=(0, 0, 0), upperarm_r=(78, 0, -55), forearm_r=(80, 0, 0), spine=(2, -22, 0), chest=(0, -28, 0), head=(-4, 26, 0))
        # bågslag: bågen (vänster hand) svingas från vänster sida, genom målet, runt till höger
        vakt = dict(upperarm_r=(30, 0, -20), forearm_r=(90, 0, 0))
        A['slag1'] = sving(k, dict(BAK, **vakt, upperarm_l=(10, 0, 90), forearm_l=(15, 0, 0), hand_l=(0, 0, 0), spine=(2, 28, 0), chest=(0, 34, 0), head=(-4, -26, 0), hips=(0, 12, 0)),
                           dict(STEG, **vakt, upperarm_l=(90, 0, 90), forearm_l=(5, 0, 0), hand_l=(0, 0, 0), spine=(8, -8, 0), chest=(6, -10, 0), head=(-4, 6, 0), hips=(0, -4, 0)),
                           dict(STEG2, **vakt, upperarm_l=(150, 0, 90), forearm_l=(10, 0, 0), hand_l=(0, 0, 0), spine=(10, -30, 0), chest=(8, -36, 0), head=(-4, 26, 0), hips=(0, -16, 0)),
                           (6, 10, 14, 18, 28))
        A['slag2'] = {0: ready, 5: k(**dra), 8: k(**sla), 12: k(**dra), 15: k(**sla), 19: k(**sla), 29: ready}
        lad = k(dra, thigh_l=(30, 0, 15), shin_l=(-32, 0, 0), thigh_r=(-14, 0, -12), shin_r=(-14, 0, 0), hips__loc=(0, -0.04, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'upperarm_r': (88, 0, -24), 'forearm_r': (154, 0, 0)}), 30: lad}
        upp = dict(upperarm_l=(150, 0, -5), forearm_l=(0, 0, 0), upperarm_r=(150, 0, -22), forearm_r=(150, 0, 0), spine=(-14, -20, 0), chest=(-14, -26, 0), head=(-30, 26, 0))
        A['super'] = {0: lad, 6: k(**upp), 10: k(**dict(upp, upperarm_r=(140, 0, -50), forearm_r=(80, 0, 0))), 22: k(**dict(upp, upperarm_r=(138, 0, -50), forearm_r=(82, 0, 0))),
                      30: k(**dict(sla, head=(-6, 26, 0))), 50: ready}
        A['trollA'] = {0: ready,  # snärjrötter
                       8: k(upperarm_r=(60, 0, -10), forearm_r=(10, 0, 0), hand_r=(-60, 0, 0), hips__loc=(0, -0.13, -0.02), thigh_l=(72, 0, 15), shin_l=(-105, 0, 0), thigh_r=(-10, 0, -10), shin_r=(-65, 0, 0),
                            spine=(30, 0, 0), chest=(20, 0, 0), head=(-32, 0, 0)),
                       24: k(upperarm_r=(58, 0, -10), forearm_r=(12, 0, 0), hand_r=(-60, 0, 0), hips__loc=(0, -0.13, -0.02), thigh_l=(72, 0, 15), shin_l=(-105, 0, 0), thigh_r=(-10, 0, -10), shin_r=(-65, 0, 0),
                             spine=(30, 0, 0), chest=(20, 0, 0), head=(-32, 0, 0)),
                       36: ready}
        A['trollB'] = {0: ready, 7: k(dra), 11: k(**sla), 16: k(**sla), 27: ready}  # trippelskott
        A['seger'] = {0: ready, 14: k(STA, upperarm_l=(170, 0, 10), forearm_l=(0, 0, 0), upperarm_r=(20, 0, -25), forearm_r=(110, 0, 0), head=(-14, 0, -6), spine=(-4, 0, 0)),
                      50: k(STA, upperarm_l=(168, 0, 10), forearm_l=(2, 0, 0), upperarm_r=(20, 0, -25), forearm_r=(110, 0, 0), head=(-12, 0, -6)), 64: ready}

    elif namn == 'bodo':
        # jabb med vänster (höger axel bak), kross med höger: höften och axeln vrids fram (Y+) och bakre foten trycker
        # Vilan har höften vriden (hips Y 20, bröstet -10): jabben vrider höger axel bak, krossen vrider höften och axeln fram och bakre foten trycker
        jab = dict(upperarm_l=(90, 0, -10), forearm_l=(5, 0, 0), hips=(0, 14, 0), spine=(6, -14, 0), chest=(4, -14, 0), head=(-10, 10, 0), hips__loc=(0, -0.02, -0.13))
        cross = dict(upperarm_r=(90, 0, -5), forearm_r=(5, 0, 0), upperarm_l=(70, 0, -5), forearm_l=(100, 0, 0), hips=(0, 26, 0), spine=(8, 0, 0), chest=(6, 4, 0), head=(-12, -12, 0),
                     hips__loc=(0, -0.06, -0.18), thigh_l=(40, 0, 18), shin_l=(-44, 0, 0), thigh_r=(-18, 0, -22), shin_r=(-24, 0, 0), foot_r=(30, 0, 0))
        cross2 = dict(cross, upperarm_r=(94, 0, 0), forearm_r=(2, 0, 0), hips=(0, 30, 0), spine=(10, 4, 0), chest=(8, 8, 0), head=(-12, -16, 0), hips__loc=(0, -0.07, -0.21))
        A['slag1'] = {0: ready, 4: k(**jab), 8: k(**cross), 11: k(**cross2), 14: k(**cross2), 24: ready}
        # rundspark: knät dras upp, höften vrids runt (Y+), benet sträcks och sveper från höger sida genom målet och vidare åt vänster
        vakt = dict(upperarm_l=(60, 0, -10), forearm_l=(110, 0, 0), upperarm_r=(40, 0, -20), forearm_r=(100, 0, 0))
        A['slag2'] = {0: ready,
                      5: k(vakt, thigh_r=(75, 0, -45), shin_r=(-115, 0, 0), foot_r=(20, 0, 0), hips=(0, 25, 0), spine=(-4, -10, 0), chest=(-4, -8, 0), head=(-6, -14, 0),
                           hips__loc=(0, -0.03, 0), thigh_l=(6, 0, 6), shin_l=(-14, 0, 0)),
                      10: k(vakt, upperarm_r=(30, 0, -50), thigh_r=(20, 0, -88), shin_r=(-8, 0, 0), foot_r=(30, 0, 0), hips=(0, 80, 0), spine=(-8, -22, 0), chest=(-6, -20, 0), head=(-8, -38, 0),
                            hips__loc=(0, 0, 0), thigh_l=(4, 0, 4), shin_l=(-10, 0, 0)),
                      14: k(vakt, upperarm_r=(30, 0, -50), thigh_r=(18, 0, -80), shin_r=(-30, 0, 0), foot_r=(30, 0, 0), hips=(0, 115, 0), spine=(-6, -30, 0), chest=(-4, -28, 0), head=(-8, -55, 0),
                            hips__loc=(0, 0, 0), thigh_l=(4, 0, 4), shin_l=(-10, 0, 0)),
                      18: k(vakt, thigh_r=(65, 0, -35), shin_r=(-110, 0, 0), foot_r=(20, 0, 0), hips=(0, 60, 0), spine=(-2, -16, 0), chest=(-2, -14, 0), head=(-6, -30, 0),
                            hips__loc=(0, -0.03, 0), thigh_l=(6, 0, 6), shin_l=(-14, 0, 0)),
                      28: ready}
        lad = k(hips__loc=(0, -0.14, 0), hips=(0, 0, 0), thigh_l=(40, 0, 42), shin_l=(-62, 0, 0), foot_l=(20, 0, 0), thigh_r=(40, 0, -42), shin_r=(-62, 0, 0), foot_r=(20, 0, 0),
                upperarm_l=(-20, 0, 12), forearm_l=(105, 0, 0), upperarm_r=(-20, 0, -12), forearm_r=(105, 0, 0), spine=(0, 0, 0), chest=(-6, 0, 0), head=(-8, 0, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'chest': (-9, 0, 0), 'hips.loc': (0, -0.15, 0)}), 30: lad}
        pl = dict(upperarm_l=(90, 0, -10), forearm_l=(5, 0, 0), upperarm_r=(60, 0, 5), forearm_r=(110, 0, 0), spine=(6, -14, 0), chest=(4, -16, 0), hips__loc=(0, -0.08, -0.12))  # vänster: höger axel bak
        pr = dict(upperarm_r=(90, 0, 10), forearm_r=(5, 0, 0), upperarm_l=(60, 0, -5), forearm_l=(110, 0, 0), spine=(6, 14, 0), chest=(4, 16, 0), hips__loc=(0, -0.08, -0.12))  # höger: höger axel fram
        S = {0: lad}
        for i, f in enumerate((3, 6, 9, 12, 15, 18)):
            S[f] = k(**(pl if i % 2 == 0 else pr))
        fin = dict(upperarm_l=(90, 0, -12), forearm_l=(0, 0, 0), hand_l=(-70, 0, 0), upperarm_r=(90, 0, 12), forearm_r=(0, 0, 0), hand_r=(-70, 0, 0), spine=(12, 0, 0), chest=(10, 0, 0), head=(-14, 0, 0),
                   hips__loc=(0, -0.12, -0.16), hips=(0, 0, 0), thigh_l=(50, 0, 12), shin_l=(-55, 0, 0), thigh_r=(-20, 0, -12), shin_r=(-20, 0, 0))
        S[22] = k(**dict(fin, upperarm_l=(40, 0, 30), forearm_l=(110, 0, 0), upperarm_r=(40, 0, -30), forearm_r=(110, 0, 0), hand_l=(0, 0, 0), hand_r=(0, 0, 0)))
        S[26] = k(**fin)
        S[38] = k(**fin)
        S[50] = ready
        A['super'] = S
        A['trollA'] = {0: ready,  # chi-klot
                       10: k(upperarm_l=(20, 0, 34), forearm_l=(115, 0, 0), upperarm_r=(10, 0, 14), forearm_r=(115, 0, 0), spine=(0, -40, 0), chest=(0, -40, 0), head=(-12, 40, 0), hips__loc=(0, -0.1, 0)),
                       18: k(upperarm_l=(90, 0, -6), forearm_l=(0, 0, 0), hand_l=(-70, 0, 0), upperarm_r=(90, 0, 6), forearm_r=(0, 0, 0), hand_r=(-70, 0, 0), spine=(8, 10, 0), chest=(6, 10, 0), head=(-12, -8, 0), hips__loc=(0, -0.1, -0.1)),
                       26: k(upperarm_l=(88, 0, -6), forearm_l=(2, 0, 0), hand_l=(-70, 0, 0), upperarm_r=(88, 0, 6), forearm_r=(2, 0, 0), hand_r=(-70, 0, 0), spine=(8, 10, 0), chest=(6, 10, 0), head=(-12, -8, 0), hips__loc=(0, -0.1, -0.1)),
                       40: ready}
        med = k(STA, upperarm_l=(55, 0, -30), forearm_l=(115, 0, 0), hand_l=(0, 0, 0), upperarm_r=(55, 0, 30), forearm_r=(115, 0, 0), hand_r=(0, 0, 0), head=(8, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0))
        A['trollB'] = {0: ready, 12: med, 40: dict(med, head=(10, 0, 0)), 52: ready}  # järnkropp
        A['seger'] = {0: ready, 10: k(STA, upperarm_r=(175, 0, -5), forearm_r=(0, 0, 0), upperarm_l=(20, 0, 20), forearm_l=(110, 0, 0), head=(-16, 0, 0), hips__loc=(0, 0.08, 0)),
                      16: k(STA, upperarm_r=(175, 0, -5), forearm_r=(0, 0, 0), upperarm_l=(20, 0, 20), forearm_l=(110, 0, 0), head=(-16, 0, 0)),
                      50: k(STA, upperarm_r=(172, 0, -5), forearm_r=(2, 0, 0), upperarm_l=(20, 0, 20), forearm_l=(110, 0, 0), head=(-14, 0, 0)), 64: ready}

    elif namn == 'aurelia':
        # lansen pekar framåt när armen är framme och handleden böjd bakåt
        A['slag1'] = {0: ready,  # lansstöt
                      6: k(upperarm_r=(-12, 0, -16), forearm_r=(32, 0, 0), hand_r=(-62, 0, 0), spine=(2, -24, 0), chest=(0, -28, 0), head=(-6, 22, 0)),
                      11: k(upperarm_r=(62, 0, 0), forearm_r=(5, 0, 0), hand_r=(-85, 0, 0), spine=(12, 10, 0), chest=(10, 12, 0), head=(-6, -6, 0), hips__loc=(0, -0.06, -0.16), thigh_l=(44, 0, 8), shin_l=(-44, 0, 0)),
                      15: k(upperarm_r=(64, 0, 0), forearm_r=(4, 0, 0), hand_r=(-85, 0, 0), spine=(12, 10, 0), chest=(10, 12, 0), head=(-6, -6, 0), hips__loc=(0, -0.06, -0.16), thigh_l=(44, 0, 8), shin_l=(-44, 0, 0)),
                      27: ready}
        # uppåtsvep: lansspetsen nere vid marken, upp genom målet (träff när lansen pekar framåt) och vidare upp över huvudet
        A['slag2'] = sving(k, dict(upperarm_r=(5, 0, -20), forearm_r=(10, 0, 0), hand_r=(-80, 0, 0), spine=(16, -14, 0), chest=(12, -16, 0), head=(-8, 10, 0), hips=(0, -8, 0),
                                   hips__loc=(0, -0.07, 0.03), thigh_l=(24, 0, 8), shin_l=(-34, 0, 0), thigh_r=(-4, 0, -6), shin_r=(-30, 0, 0)),
                           dict(STEG, upperarm_r=(60, 0, -12), forearm_r=(8, 0, 0), hand_r=(-80, 0, 0), spine=(6, 6, 0), chest=(4, 8, 0), head=(-8, -4, 0), hips=(0, 4, 0)),
                           dict(upperarm_r=(150, 0, -20), forearm_r=(10, 0, 0), hand_r=(-80, 0, 0), spine=(-12, 14, 0), chest=(-14, 16, 0), head=(-20, -6, 0), hips=(0, 10, 0),
                                hips__loc=(0, 0.03, -0.12), thigh_l=(30, 0, 8), shin_l=(-30, 0, 0), thigh_r=(-18, 0, -6), shin_r=(-8, 0, 0), foot_r=(30, 0, 0)),
                           (7, 11, 15, 19, 31))
        lad = k(upperarm_r=(125, 0, -20), forearm_r=(40, 0, 0), hand_r=(-80, 0, 0), upperarm_l=(80, 0, 60), forearm_l=(10, 0, 0), thigh_l=(14, 0, 4), shin_l=(-34, 0, 0), thigh_r=(-6, 0, -4), shin_r=(-44, 0, 0),
                foot_l=(30, 0, 0), foot_r=(30, 0, 0), hips__loc=(0, 0.16, 0), head=(-22, 0, 0), spine=(-8, 0, 0), chest=(-10, 0, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'hips.loc': (0, 0.21, 0)}), 30: lad}
        sol_luft = k(upperarm_r=(20, 0, -20), forearm_r=(100, 0, 0), hand_r=(-100, 0, 0), upperarm_l=(100, 0, 60), forearm_l=(10, 0, 0), thigh_l=(50, 0, 8), shin_l=(-90, 0, 0), thigh_r=(30, 0, -8), shin_r=(-90, 0, 0),
                     hips__loc=(0, 0.5, 0.05), head=(-14, 10, 0), spine=(-6, -16, 0), chest=(-6, -20, 0))
        sol_stot = dict(upperarm_r=(60, 0, 4), forearm_r=(5, 0, 0), hand_r=(-85, 0, 0), upperarm_l=(40, 0, 60), forearm_l=(10, 0, 0), thigh_l=(75, 0, 12), shin_l=(-90, 0, 0), thigh_r=(-25, 0, -10), shin_r=(-40, 0, 0),
                        hips__loc=(0, -0.18, -0.3), head=(-30, -6, 0), spine=(32, 8, 0), chest=(22, 10, 0))
        A['super'] = {0: lad, 8: sol_luft, 15: k(**sol_stot), 28: k(**dict(sol_stot, spine=(30, 8, 0), upperarm_r=(62, 0, 4))), 46: ready}  # solstörtning
        A['trollA'] = {0: ready,  # ljusspjut (kastar ett spjut av ljus med vänster hand)
                       8: k(upperarm_l=(150, 0, 20), forearm_l=(95, 0, 0), spine=(-2, 24, 0), chest=(-2, 28, 0), head=(-10, -20, 0)),
                       14: k(upperarm_l=(95, 0, -5), forearm_l=(0, 0, 0), hand_l=(-40, 0, 0), spine=(12, -18, 0), chest=(10, -22, 0), head=(-8, 16, 0), hips__loc=(0, -0.04, -0.08), thigh_l=(34, 0, 8), shin_l=(-34, 0, 0)),
                       18: k(upperarm_l=(90, 0, -5), forearm_l=(4, 0, 0), hand_l=(-40, 0, 0), spine=(12, -18, 0), chest=(10, -22, 0), head=(-8, 16, 0), hips__loc=(0, -0.04, -0.08), thigh_l=(34, 0, 8), shin_l=(-34, 0, 0)),
                       32: ready}
        vg = k(upperarm_l=(100, 0, 70), forearm_l=(5, 0, 0), upperarm_r=(100, 0, -60), forearm_r=(30, 0, 0), hand_r=(-60, 0, 0), spine=(-10, 0, 0), chest=(-14, 0, 0), head=(-20, 0, 0), hips__loc=(0, 0.06, 0))
        A['trollB'] = {0: ready, 10: vg, 34: dict(vg, head=(-22, 0, 0)), 46: ready}  # solstrålning
        A['seger'] = {0: ready, 14: k(STA, upperarm_r=(120, 0, -20), forearm_r=(40, 0, 0), hand_r=(-80, 0, 0), upperarm_l=(150, 0, 30), forearm_l=(10, 0, 0), head=(-16, 0, 0), spine=(-6, 0, 0), chest=(-6, 0, 0), hips__loc=(0, 0.1, 0)),
                      50: k(STA, upperarm_r=(118, 0, -20), forearm_r=(42, 0, 0), hand_r=(-80, 0, 0), upperarm_l=(148, 0, 30), forearm_l=(12, 0, 0), head=(-14, 0, 0), hips__loc=(0, 0.13, 0)), 64: ready}

    elif namn == 'brann':
        # hammarslag: högt bakom huvudet, genom målet och ner i marken framför
        A['slag1'] = sving(k, dict(BAK, upperarm_r=(172, 0, -10), forearm_r=(95, 0, 0), spine=(-6, -10, 0), chest=(-8, -12, 0), head=(-10, 8, 0), hips=(0, -10, 0)),
                           dict(STEG, upperarm_r=(105, 0, 4), forearm_r=(15, 0, 0), hand_r=(-20, 0, 0), spine=(12, 4, 0), chest=(10, 4, 0), head=(-14, -2, 0), hips=(0, 4, 0)),
                           dict(upperarm_r=(58, 0, 10), forearm_r=(10, 0, 0), hand_r=(-20, 0, 0), spine=(28, 8, 0), chest=(20, 8, 0), head=(-24, -4, 0), hips=(0, 10, 0),
                                hips__loc=(0, -0.1, -0.12), thigh_l=(46, 0, 12), shin_l=(-52, 0, 0), thigh_r=(-20, 0, -12), shin_r=(-18, 0, 0)),
                           (7, 11, 15, 19, 31))
        A['slag2'] = skoldslag(k, (7, 12, 15, 19, 32))  # sköldstöt
        lad = k(upperarm_r=(175, 0, -15), forearm_r=(40, 0, 0), hand_r=(0, 0, 0), upperarm_l=(40, 0, 10), forearm_l=(80, 0, 0), spine=(-8, -10, 0), chest=(-10, -14, 0), head=(-14, 12, 0),
                thigh_l=(26, 0, 18), shin_l=(-26, 0, 0), thigh_r=(-10, 0, -18), shin_r=(-20, 0, 0), hips__loc=(0, -0.04, 0))
        A['ladda'] = {0: ready, 10: lad, 20: dict(lad, **{'upperarm_r': (178, 0, -15), 'hips.loc': (0, -0.05, 0)}), 30: lad}
        A['super'] = {0: lad,  # åskslaget
                      6: k(hips__loc=(0, 0.32, -0.1), upperarm_r=(185, 0, -10), forearm_r=(70, 0, 0), thigh_l=(60, 0, 12), shin_l=(-90, 0, 0), thigh_r=(40, 0, -12), shin_r=(-90, 0, 0), spine=(-12, 0, 0), chest=(-14, 0, 0), head=(-18, 0, 0),
                           upperarm_l=(40, 0, 20), forearm_l=(70, 0, 0)),
                      14: k(hips__loc=(0, -0.2, -0.3), spine=(36, 0, 0), chest=(26, 0, 0), head=(-34, 0, 0), upperarm_r=(90, 0, 0), forearm_r=(0, 0, 0), hand_r=(-30, 0, 0), thigh_l=(76, 0, 15), shin_l=(-90, 0, 0), thigh_r=(-25, 0, -15), shin_r=(-30, 0, 0),
                            upperarm_l=(30, 0, 20), forearm_l=(70, 0, 0)),
                      26: k(hips__loc=(0, -0.2, -0.3), spine=(34, 0, 0), chest=(24, 0, 0), head=(-32, 0, 0), upperarm_r=(88, 0, 0), forearm_r=(0, 0, 0), hand_r=(-30, 0, 0), thigh_l=(76, 0, 15), shin_l=(-90, 0, 0), thigh_r=(-25, 0, -15), shin_r=(-30, 0, 0),
                            upperarm_l=(30, 0, 20), forearm_l=(70, 0, 0)),
                      44: ready}
        A['trollA'] = {0: ready,  # kedjeblixt
                       9: k(upperarm_r=(102, 0, 0), forearm_r=(10, 0, 0), hand_r=(-40, 0, 0), spine=(8, 0, 0), chest=(6, 0, 0), head=(-8, 0, 0), hips__loc=(0, -0.03, -0.06)),
                       28: k(upperarm_r=(100, 0, 0), forearm_r=(12, 0, 0), hand_r=(-40, 0, 0), spine=(8, 0, 0), chest=(6, 0, 0), head=(-8, 0, 0), hips__loc=(0, -0.03, -0.06)),
                       40: ready}
        mur = k(upperarm_l=(82, 0, -5), forearm_l=(30, 0, 0), hips__loc=(0, -0.08, 0), thigh_l=(36, 0, 14), shin_l=(-44, 0, 0), thigh_r=(-14, 0, -14), shin_r=(-30, 0, 0), spine=(8, 0, 0), chest=(6, 0, 0), head=(-10, 0, 0))
        tap = dict(mur, upperarm_r=(90, 0, 20), forearm_r=(60, 0, 0))
        A['trollB'] = {0: ready, 8: mur, 11: tap, 14: mur, 17: tap, 20: mur, 38: mur, 50: ready}  # tornmur
        A['seger'] = {0: ready, 14: k(STA, upperarm_r=(175, 0, -10), forearm_r=(20, 0, 0), upperarm_l=(30, 0, 10), forearm_l=(80, 0, 0), head=(-18, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0)),
                      50: k(STA, upperarm_r=(173, 0, -10), forearm_r=(22, 0, 0), upperarm_l=(30, 0, 10), forearm_l=(80, 0, 0), head=(-16, 0, 0)), 64: ready}
    return A


def monster_dod(ready):
    k, dk = gor(ready)
    return {0: ready, 6: dk(spine=(-20, 0, 0), chest=(-20, 0, 0), head=(-30, 0, 0), hips__loc=(0, -0.05, 0.12)),
            16: dk(hips=(-70, 0, 0), spine=(-10, 0, 0), head=(-20, 0, 0), hips__loc=(0, -0.55, 0.35), thigh_l=(60, 0, 0), thigh_r=(50, 0, 0), upperarm_l=(60, 0, 40), upperarm_r=(60, 0, -40)),
            22: dk(hips=(-88, 0, 0), spine=(-6, 0, 0), head=(-10, 0, 0), hips__loc=(0, -0.7, 0.45), thigh_l=(50, 0, 0), thigh_r=(40, 0, 0), upperarm_l=(70, 0, 50), upperarm_r=(70, 0, -50)),
            40: dk(hips=(-88, 0, 0), spine=(-6, 0, 0), head=(-10, 0, 0), hips__loc=(0, -0.7, 0.45), thigh_l=(50, 0, 0), thigh_r=(40, 0, 0), upperarm_l=(70, 0, 50), upperarm_r=(70, 0, -50))}
