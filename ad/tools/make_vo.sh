#!/usr/bin/env bash
# MED-K — توليد التعليق الصوتي للإعلان بـ Edge TTS (مجاني، صوت جزائري) في Cloud Shell.
# الاستعمال: bash make_vo.sh [VOICE]   (افتراضي: ar-DZ-IsmaelNeural — أو ar-DZ-AminaNeural لصوت نسائي)
set -euo pipefail
cd "$(dirname "$0")"
VOICE="${1:-ar-DZ-IsmaelNeural}"
python3 -m pip install -q --user edge-tts >/dev/null 2>&1 || pip install -q edge-tts
export PATH="$HOME/.local/bin:$PATH"
OUT="$HOME/medk-vo"; rm -rf "$OUT"; mkdir -p "$OUT"
while IFS=$'\t' read -r id text; do
  [ -n "$id" ] || continue
  edge-tts --voice "$VOICE" --rate=+8% --pitch=-3Hz --text "$text" --write-media "$OUT/$id.mp3"
  printf '✓ %s\n' "$id"
done < vo-lines.tsv
(cd "$HOME" && rm -f medk-vo.zip && zip -qr medk-vo.zip medk-vo)
echo "✅ تم! سيبدأ تنزيل medk-vo.zip — أرسله في المحادثة."
cloudshell download "$HOME/medk-vo.zip" 2>/dev/null || echo "إن لم يبدأ التنزيل: الملف في $HOME/medk-vo.zip (⋮ ← Download)"
