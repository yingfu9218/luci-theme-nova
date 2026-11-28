#
# luci-theme-nova — sci-fi LuCI theme with three variants (HUD / Nebula / Cyber)
# Licensed to the public under the Apache License 2.0.
#

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Nova Theme (HUD / Nebula / Cyber, responsive, animated)
LUCI_DEPENDS:=+luci-base
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-nova/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	for t in Nova NovaHUD NovaNebula NovaCyber; do uci -q delete luci.themes.$$t; done
	case "$$(uci -q get luci.main.mediaurlbase)" in
		/luci-static/nova*) uci -q set luci.main.mediaurlbase='/luci-static/bootstrap' ;;
	esac
	uci -q commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
