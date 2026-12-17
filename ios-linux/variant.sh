# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Dawnkeep Heroes har bara en variant.
#   . ios-linux/variant.sh [dawnkeep]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-dawnkeep}
case "$VARIANT" in
  dawnkeep) APPNAMN=DawnkeepHeroes; BUNDLE=io.eightbitcat.dawnkeep; APPID=6848601191; NAMN="Dawnkeep Heroes"; SCHEMA=dawnkeep ;;
  *) echo "okänd variant «$VARIANT» (dawnkeep)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
