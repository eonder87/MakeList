# makelist

[English](README.md) | **Türkçe**

LaunchBox ve MAME XML veritabanlarından oyun listeleri üretir. Yalnızca Node.js gerekir, ek paket yoktur.

## Gereksinimler

- [Node.js](https://nodejs.org/) 18 veya üstü
- `run.bat` menüsü için Windows (betikler doğrudan da çalıştırılabilir)

## Girdi dosyaları

XML dosyaları bu depoda yoktur, kendiniz eklemelisiniz:

| Dosya | Konum | Nasıl edinilir |
|---|---|---|
| `metadata.xml` | `data/input/launchbox/` | [Açıklama](data/input/launchbox/PUT_LAUNCHBOX_XML_HERE.md) |
| `mame<sürüm>.xml` | `data/input/mame/` | [Açıklama](data/input/mame/PUT_MAME_XML_HERE.md) |

## Kullanım

`run.bat`'ı açıp menüden seçin ya da betiği doğrudan çalıştırın:

| Tuş | Komut | Çıktı |
|:-:|---|---|
| `1` | `node code/makeplatforms.js` | `data/output/platforms/<platform>.json` |
| `2` | `node code/makemamelist.js` | `data/output/mame.json` |
| `3` | `node code/makemameromlist.js` | `data/output/mameromlist.txt` |
| `0` | Çıkış | |

`3`, `mame.json`'u okur, bu yüzden önce `2`'yi çalıştırın. Mevcut çıktıların üzerine yazılır.

## Çıktılar

### LaunchBox platformları

Her platform için ada göre sıralı bir dosya. Dosya adında kullanılamayan karakterlerin yerine `-` yazılır.

```json
{
  "DatabaseID": 4,
  "Name": "Star Fox 64",
  "AlternateName": ["Lylatwars", "Lylat Wars", "星际火狐", "星际火狐64"],
  "ReleaseType": "Released"
}
```

### MAME listesi

XML'deki bütün makineler, filtresiz ve gruplamasız. BIOS setleri, cihazlar, mekanik makineler ve klonlar dahildir.

| Anahtar | Açıklama |
|---|---|
| `name` | Set adı |
| `description` | Tam adı |
| `year`, `manufacturer` | Metin, yoksa `null` |
| `sourcefile` | MAME sürücüsünün kaynak dosyası |
| `cloneof` | Parent set |
| `romof` | Rom dosyalarını paylaştığı set (parent veya BIOS) |
| `sampleof` | Ses örneklerinin geldiği set |
| `isbios`, `isdevice`, `ismechanical` | `true` / `false` |
| `chd` | Makinenin kendi CHD'lerinin adları |
| `chdnodump` | Dökümü olmayan CHD'ler |
| `status`, `emulation` | Sürücü durumu: `good`, `imperfect`, `preliminary` veya `null` |

### MAME romlist

Setler CHD, parent, klon sırasıyla gruplanır, gruplar arasında boş satır bulunur. CHD yolları merged yapıya göredir, yani parent adıyla yazılır.

```
sfiii3/cap-33s-1.chd
sfiii3/cap-33s-2.chd
sfiii3
sfiii3j
sfiii3jr1
...
```

## Not

Bu proje ROM, CHD veya oyun verisi içermez. MAME ve LaunchBox ile bağlantısı yoktur.
