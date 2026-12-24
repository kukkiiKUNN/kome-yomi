#!/bin/bash
# LinuxでDMGを作る（普段の更新では使わない。Electron本体や boot.js を変えたときだけ）
# いるもの: @electron/packager, rcodesign, libdmg-hfsplus（untarコマンドを足したもの）, hfsprogs, pip: ds_store mac_alias
set -e
APP=$1; OUT=$2; T=/home/claude/tools
HERE=$(cd "$(dirname "$0")/.." && pwd)
H=$T/libdmg-hfsplus-master/b/hfs/hfsplus; D=$T/libdmg-hfsplus-master/b/dmg/dmg
W=$(mktemp -d); mkdir -p $W/in/.background
# 使わない言語を消して小さくする
find "$APP" -name '*.lproj' -type d | grep -vE '/(en|ja|zh_CN|zh_TW)\.lproj$' | tr '\n' '\0' | xargs -0 rm -rf
$T/apple-codesign*/rcodesign sign "$APP" > $W/sign.log 2>&1 || { tail -5 $W/sign.log; exit 1; }
cp -a "$APP" $W/in/; cp "$HERE/build/back.tiff" $W/in/.background/; ln -s /Applications $W/in/Applications
SIZE=$(( ($(du -sm $W/in | cut -f1) + 40) ))
dd if=/dev/zero of=$W/a.hfs bs=1M count=$SIZE status=none
mkfs.hfsplus -v KomeYomi $W/a.hfs > /dev/null
(cd $W/in && tar --format=ustar --owner=0 --group=0 -cf $W/in.tar .background Applications KomeYomi.app)
$H $W/a.hfs untar $W/in.tar > $W/untar.log
id() { sed -n "s/^#\([0-9]*\) .* $1\$/\1/p" | head -1; }
BACK=$($H $W/a.hfs ls / | id '.background'); FILE=$($H $W/a.hfs ls /.background | id 'back.tiff')
python3 "$HERE/tools/icon-places.py" $W/DS_Store $W/a.hfs $BACK $FILE
$H $W/a.hfs add $W/DS_Store .DS_Store
fsck.hfsplus -fn $W/a.hfs | tail -2
$D build $W/a.hfs "$OUT" > $W/dmg.log 2>&1
echo "$W"; ls -la "$OUT"
