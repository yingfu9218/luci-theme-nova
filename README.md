# luci-theme-nova

科幻风 LuCI 主题，适用于 OpenWrt 24.10 及以上（ucode 模板，luci-base 26.x）。电脑和手机都能用，包含三套风格：

| 主题选项 | 说明 |
|---|---|
| **Nova** | 页面右上角的调色盘按钮可以在三种风格间循环切换，选择保存在当前浏览器 |
| **NovaHUD** | 固定为 ⑤ 星舰 HUD：六边形蜂窝背景、雷达扫描、卡片四角发光框 |
| **NovaNebula** | 固定为 ⑥ 星云：粒子连线背景（会跟随鼠标）、卡片边框流光、渐变标题 |
| **NovaCyber** | 固定为 ⑦ 霓虹赛博：合成波网格地面、切角卡片、故障闪烁标题 |

## 预览

| ⑤ 星舰 HUD | ⑥ 星云 Nebula |
|---|---|
| ![HUD](screenshots/hud.png) | ![Nebula](screenshots/nebula.png) |
| **⑦ 霓虹 Cyberpunk** | **登录页** |
| ![Cyber](screenshots/cyber.png) | ![Login](screenshots/login.png) |

> 三张风格图是设计稿，用的是模拟数据，实际页面的动态效果更丰富。

## 功能

- **概览页仪表盘**：设备信息、运行时间、在线设备数、WAN 地址；CPU、内存、存储、连接数的环形仪表加迷你折线；实时流量曲线（可切换接口）；DHCP 设备拓扑图，连线上有流动的数据包。数据都来自路由器的实时接口。
- **侧边栏**：两级菜单，底部有 CPU 和内存小仪表。
- **手机端**：侧边栏变成抽屉，左滑可关闭；表单改为上下排列，「保存并应用」等按钮固定在底部；已适配刘海屏安全区域。
- **动画开关**：右上角的星形按钮可以关闭全部动画，以节省电量和性能。系统开启「减少动态效果」时，动画默认关闭。
- **登录页**：动态背景，三个圆点可切换风格。
- **其他页面**：所有 LuCI 原生控件（表格、表单、下拉框、弹窗、进度条、标签页等）都已重新配色，插件页面也能正常显示。

## 安装

### 方式一：ipk（推荐）

```bash
./build-ipk.sh
```

```bash
scp -O dist/luci-theme-nova_1.0.1-r1_all.ipk root@192.168.2.1:/tmp/
```

```bash
ssh root@192.168.2.1 opkg install /tmp/luci-theme-nova_1.0.1-r1_all.ipk
```

装好后在「系统 → 系统 → 语言和界面」里选择 Nova / NovaHUD / NovaNebula / NovaCyber。

### 方式二：开发时直接推送文件

```bash
./deploy.sh root@192.168.2.1
```

### 方式三：放进 OpenWrt 源码一起编译

把整个目录复制到 `feeds/luci/themes/luci-theme-nova`（或 `package/`），然后在 `make menuconfig` 里选中 `LuCI → Themes → luci-theme-nova`。

## 卸载

```bash
ssh root@192.168.2.1 opkg remove luci-theme-nova
```

如果当前用的是 Nova 主题，卸载时会自动切回 bootstrap。

## 目录结构

```
htdocs/luci-static/nova/       base.css（基于 bootstrap 的控件样式）、mobile.css、nova.css（三套皮肤）、nova.js（背景动画和仪表盘）
htdocs/luci-static/resources/  menu-nova.js（侧边栏、标签页菜单）
ucode/template/themes/nova/    header.ut / footer.ut / sysauth.ut
root/                          uci-defaults（登记主题）、rpcd ACL（仪表盘读取的数据）
```

`base.css` 和 `mobile.css` 改编自 luci-theme-bootstrap（Apache-2.0）。整个主题以 Apache-2.0 许可发布。
