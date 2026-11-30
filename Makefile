#
# luci-theme-nova — sci-fi LuCI theme with three variants (HUD / Nebula / Cyber)
# Licensed to the public under the Apache License 2.0.
#

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Nova Theme (HUD / Nebula / Cyber, responsive, animated)
LUCI_DEPENDS:=+luci-base
PKG_VERSION:=1.0.2
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-nova/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	cur="$$(uci -q get luci.main.mediaurlbase)"
	case "$$cur" in
		/luci-static/nova*) echo "$$cur" > /tmp/.nova-theme; uci -q set luci.main.mediaurlbase='/luci-static/bootstrap' ;;
	esac
	for t in Nova NovaHUD NovaNebula NovaCyber; do uci -q delete luci.themes.$$t; done
	uci -q commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
