# Patpat

Neye vurursan o davul olur. Kamerayı koltuğa, masaya ya da bir kutuya çevir, davulları görüntünün üstüne yerleştir, vur ve çal.

**Çal:** https://erenciracioglu-dotcom.github.io/patpat/

![Patpat](ekran.webp)

1. **Kur:** Otomatik kur'a bas ve çalacağın alanı çerçevele. Davullar yüzeylere kendiliğinden dağılır, sürükleyip düzeltirsin.
2. **Öğret:** Her davula 6 kez vur. Program elinin izini ve vuruşun sesini öğrenir. İsabeti en çok bu adım artırır.
3. **Çal:** Boşluk tuşu kick, 1-9 tuşları davullar. Çalarken videoya kaydedebilirsin.

Kulaklık önerilir. Kamera görüntüsü ve ses cihazından çıkmaz.

## English

Whatever you hit becomes a drum. Point a camera at a sofa, a table or a box, place drums on the picture, teach each one with six hits, then play. A drum sounds only when the microphone and the camera agree: the mic catches the moment of the hit, and the learned motion trace confirms it and decides which drum it was. The interface is in Turkish. Video and audio never leave your device.

## Nasıl çalışıyor / How it works

- `algi.js` hit classification from frame differences and taught examples
- `goruntu.js` surface finding for auto setup, and realignment when the camera moves
- `ses.js`, `uret.js` low-latency onset detection and playback
- `astra/sesler.js` 198 drum sounds synthesized in code by GPT Astra, no samples

No build step and no dependencies: `python -m http.server`, then open `http://localhost:8000`.
