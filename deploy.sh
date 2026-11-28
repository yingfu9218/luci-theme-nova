#!/bin/sh
# Push the theme files to a running OpenWrt router for quick testing (no rebuild needed).
# Usage: ./deploy.sh root@<router-ip>
set -e
HOST="${1:?usage: ./deploy.sh root@<router-ip>}"
cd "$(dirname "$0")"

COPYFILE_DISABLE=1 tar -cf - -C htdocs luci-static -C ../ucode template -C ../root usr | ssh "$HOST" '
	set -e
	T=/tmp/nova-deploy
	mkdir -p $T && cd $T && tar -xf -
	chown -R root:root $T
	cp -R luci-static/nova luci-static/resources /www/luci-static/
	for v in hud nebula cyber; do [ -e /www/luci-static/nova-$v ] || ln -s nova /www/luci-static/nova-$v; done
	cp -R template/themes/nova /usr/share/ucode/luci/template/themes/
	for v in hud nebula cyber; do [ -e /usr/share/ucode/luci/template/themes/nova-$v ] || ln -s nova /usr/share/ucode/luci/template/themes/nova-$v; done
	cp usr/share/rpcd/acl.d/luci-theme-nova.json /usr/share/rpcd/acl.d/
	cd / && rm -r $T
	rm -f /tmp/luci-indexcache*
	echo "deployed"
'
