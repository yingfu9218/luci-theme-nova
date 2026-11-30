#!/bin/sh
# Build an architecture-independent .ipk without the OpenWrt SDK.
# Output: dist/luci-theme-nova_<ver>_all.ipk
set -e
cd "$(dirname "$0")"
VER=1.0.2-r1
OUT=dist
WORK=$(mktemp -d)
trap 'rm -r "$WORK"' EXIT

mkdir -p "$WORK/data/www" "$WORK/data/usr/share/ucode/luci" "$WORK/control" "$OUT"
cp -R htdocs/luci-static "$WORK/data/www/"
cp -R ucode/template "$WORK/data/usr/share/ucode/luci/"
cp -R root/. "$WORK/data/"
find "$WORK/data" -name '.DS_Store' -exec rm {} +

SIZE=$(du -sk "$WORK/data" | cut -f1)
cat > "$WORK/control/control" <<EOF
Package: luci-theme-nova
Version: $VER
Depends: libc, luci-base
Source: luci-theme-nova
SourceName: luci-theme-nova
License: Apache-2.0
Section: luci
Architecture: all
Installed-Size: $((SIZE * 1024))
Description: Nova theme for LuCI - HUD / Nebula / Cyber variants, responsive, animated dashboard.
EOF
cp pkg/postinst pkg/postrm "$WORK/control/"
chmod 755 "$WORK/control/postinst" "$WORK/control/postrm"
echo "2.0" > "$WORK/debian-binary"

if tar --version 2>/dev/null | grep -q 'GNU tar'; then
	TAROPTS="--owner=0 --group=0 --numeric-owner --format=gnu"
else
	TAROPTS="--uid 0 --gid 0 --uname root --gname root --format ustar"
fi
export COPYFILE_DISABLE=1
( cd "$WORK/data" && tar $TAROPTS -czf ../data.tar.gz . )
( cd "$WORK/control" && tar $TAROPTS -czf ../control.tar.gz . )
( cd "$WORK" && tar $TAROPTS -czf pkg.ipk ./debian-binary ./data.tar.gz ./control.tar.gz )
cp "$WORK/pkg.ipk" "$OUT/luci-theme-nova_${VER}_all.ipk"
ls -l "$OUT/luci-theme-nova_${VER}_all.ipk"
