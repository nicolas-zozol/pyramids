#!/usr/bin/env python3
"""Sources (rock-8bits/) -> MP3 pour le jeu (dist/rock-8bits/) + manifest.json.

Pour chaque morceau de sources.json :
  1. coupe le silence de début (sous -70 dBFS) ;
  2. mesure le volume perçu (EBU R128, passe 1 de loudnorm) ;
  3. normalise à la cible (-14 LUFS, crête vraie -1 dBTP), passe 2 linéaire ;
  4. encode en MP3 LAME VBR (V0 par défaut, ~245 kb/s), 44,1 kHz stéréo ;
  5. re-mesure le fichier produit et l'inscrit dans dist/rock-8bits/manifest.json.

Usage :
  python3 scripts/build.py                 # tout reconstruire
  python3 scripts/build.py --only alison-night
  python3 scripts/build.py --quality 2     # V2 (~190 kb/s) si on veut plus léger
Prérequis : ffmpeg avec libmp3lame (macOS : brew install ffmpeg), python3.
"""
import argparse, hashlib, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CAT = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
T = CAT["target"]
PRE = "silenceremove=start_periods=1:start_threshold=-70dB:start_silence=0.05"
LN = f"loudnorm=I={T['I']}:TP={T['TP']}:LRA={T['LRA']}"


def ff(args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"ffmpeg a échoué :\n{r.stderr[-2000:]}")
    return r.stderr


def loud_json(stderr):
    m = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr, re.S)
    return json.loads(m[-1])


def measure(src, pre=PRE):
    chain = f"{pre},{LN}:print_format=json" if pre else f"{LN}:print_format=json"
    return loud_json(ff(["-i", str(src), "-af", chain, "-f", "null", "-"]))


def probe_duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
                       capture_output=True, text=True, check=True)
    return round(float(r.stdout.strip()), 2)


def build(t, q):
    src = ROOT / CAT["sourceDir"] / t["file"]
    out = ROOT / CAT["outDir"] / f"{t['id']}.mp3"
    m = measure(src)
    chain = (f"{PRE},{LN}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
             f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=44100")
    ff(["-y", "-i", str(src), "-af", chain, "-ar", "44100", "-ac", "2", "-c:a", "libmp3lame", "-q:a", str(q),
        "-map_metadata", "-1", "-id3v2_version", "3", "-metadata", f"title={t['title']}", "-metadata", f"artist={t['author']}",
        "-metadata", f"comment={t['license']} - {t['url']}", str(out)])
    o = measure(out, pre=None)
    data = out.read_bytes()
    return {
        "id": t["id"], "file": out.name, "title": t["title"], "author": t["author"], "url": t["url"], "license": t["license"],
        "use": t.get("use", ""), "source": t["file"], "duration": probe_duration(out), "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "loudness": {"source_LUFS": float(m["input_i"]), "source_TP": float(m["input_tp"]),
                     "out_LUFS": float(o["input_i"]), "out_TP": float(o["input_tp"])},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", action="append", help="id à reconstruire (répétable)")
    ap.add_argument("--quality", type=int, default=CAT.get("mp3Quality", 0), help="LAME VBR 0 (meilleur) à 9")
    a = ap.parse_args()
    outdir = ROOT / CAT["outDir"]
    outdir.mkdir(parents=True, exist_ok=True)
    mf = outdir / "manifest.json"
    old = {e["id"]: e for e in json.loads(mf.read_text())["tracks"]} if mf.exists() else {}
    for t in CAT["tracks"]:
        if a.only and t["id"] not in a.only:
            continue
        print(f"→ {t['id']}", flush=True)
        old[t["id"]] = build(t, a.quality)
        e = old[t["id"]]
        print(f"   {e['duration']} s, {e['bytes']/1e6:.1f} Mo, {e['loudness']['source_LUFS']} → {e['loudness']['out_LUFS']} LUFS, crête {e['loudness']['out_TP']} dBTP", flush=True)
    order = [t["id"] for t in CAT["tracks"] if t["id"] in old]
    mf.write_text(json.dumps({"pack": CAT["pack"], "target": T, "mp3Quality": a.quality,
                              "tracks": [old[i] for i in order]}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"manifest : {mf.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
