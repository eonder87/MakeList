# makelist

**English** | [Türkçe](README.tr.md)

Generates game lists from the LaunchBox and MAME XML databases. It needs only Node.js, no packages.

## Requirements

- [Node.js](https://nodejs.org/) 18 or later
- Windows for the `run.bat` menu (the scripts can also be run directly)

## Input files

The XML files are not included in this repository. Add them yourself:

| File | Where | How to get it |
|---|---|---|
| `metadata.xml` | `data/input/launchbox/` | [Instructions](data/input/launchbox/PUT_LAUNCHBOX_XML_HERE.md) |
| `mame<version>.xml` | `data/input/mame/` | [Instructions](data/input/mame/PUT_MAME_XML_HERE.md) |

## Usage

Run `run.bat` and choose from the menu (shown in Turkish), or run a script directly:

| Key | Command | Output |
|:-:|---|---|
| `1` | `node code/makeplatforms.js` | `data/output/platforms/<platform>.json` |
| `2` | `node code/makemamelist.js` | `data/output/mame.json` |
| `3` | `node code/makemameromlist.js` | `data/output/mameromlist.txt` |
| `0` | Exit | |

`3` reads `mame.json`, so run `2` first. Existing output files are overwritten.

## Output

### LaunchBox platforms

One file per platform, sorted by name. Characters not allowed in file names are replaced with `-`.

```json
{
  "DatabaseID": 4,
  "Name": "Star Fox 64",
  "AlternateName": ["Lylatwars", "Lylat Wars", "星际火狐", "星际火狐64"],
  "ReleaseType": "Released"
}
```

### MAME list

Every machine in the XML, unfiltered and ungrouped, including BIOS sets, devices, mechanical machines and clones.

| Key | Description |
|---|---|
| `name` | Set name |
| `description` | Full name |
| `year`, `manufacturer` | Text, `null` if missing |
| `sourcefile` | MAME driver source file |
| `cloneof` | Parent set |
| `romof` | Set it shares ROM files with (parent or BIOS) |
| `sampleof` | Set its sound samples come from |
| `isbios`, `isdevice`, `ismechanical` | `true` / `false` |
| `chd` | Names of the machine's own CHDs |
| `chdnodump` | CHDs that have not been dumped |
| `status`, `emulation` | Driver status: `good`, `imperfect`, `preliminary`, or `null` |

### MAME ROM list

Sets grouped by parent in the order CHD, parent, clones, with a blank line between groups. CHD paths assume a merged layout, so they use the parent's name.

```
sfiii3/cap-33s-1.chd
sfiii3/cap-33s-2.chd
sfiii3
sfiii3j
sfiii3jr1
...
```

## Note

This project contains no ROMs, CHDs or game data. It is not affiliated with MAME or LaunchBox.
