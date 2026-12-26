#!/bin/bash
# 自动检查（GitHub 的 Mac 机器上跑）：权限、敲键盘、点、拖、右键，截整个屏幕
R=$(cd .. && pwd); id=io.github.xiyangliu1120.desktoppet; db="/Library/Application Support/com.apple.TCC/TCC.db"
swiftc -O mac/mouse.swift -o /tmp/mouse || echo 'no mouse tool'
hdiutil attach "$1" -mountpoint /tmp/dmg -nobrowse; ls -la /tmp/dmg; cp -R /tmp/dmg/MyDesktopPet.app /tmp/; app=/tmp/MyDesktopPet.app
codesign --verify --deep --strict --verbose=2 $app; lipo -archs $app/Contents/MacOS/*; du -sh $app; plutil -p $app/Contents/Info.plist
# 用 open 启动：从终端直接运行会借到终端自己的权限，测不准
go() { local a=$1 n=$2 w=$3; shift 3; rm -f "$R/state-$n.json"; open -n -W --stdout /tmp/out.txt --stderr /tmp/out.txt --env PET_TEST="$R/state-$n.json" --env PET_WAIT=$w "$@" "$a" --args "$PWD/test.deskpet"; echo "== $n"; cat "$R/state-$n.json" || echo 'NO STATE'; echo; cat /tmp/out.txt; }
tap() { for k in a s d f; do osascript -e "tell application \"System Events\" to keystroke \"$k\""; done; }
front() { echo "front $1: $(lsappinfo info -only name "$(lsappinfo front)")"; }
shot() { screencapture -x "$R/shot-mac-$1.png"; }
at() { osascript -l JavaScript -e "ObjC.import('AppKit'); const f=\$.NSScreen.mainScreen.visibleFrame, h=\$.NSScreen.mainScreen.frame.size.height; Math.round(f.origin.x+f.size.width-564)+' '+Math.round(h-f.origin.y-315)"; }
grant() { sudo sqlite3 "$db" "INSERT OR REPLACE INTO access (service,client,client_type,auth_value,auth_reason,auth_version,csreq,indirect_object_identifier) VALUES ('kTCCServiceAccessibility','$id',0,2,3,1,$1,'UNUSED');"; sudo killall tccd || true; }
echo '1 不在“应用程序”里：点按钮应自己放进去并重开'; rm -rf /Applications/MyDesktopPet.app
go $app move 9000 --env PET_WINDOW=allow --env PET_JS='allow|document.getElementById("go").click()' & sleep 2.5; shot move; wait; sleep 5; ls -d /Applications/MyDesktopPet.app; pgrep -fl MyDesktopPet; pkill MyDesktopPet; sleep 1
rm -rf /Applications/MyDesktopPet.app; cp -R $app /Applications/; app=/Applications/MyDesktopPet.app
echo '2 旧版本留下的失效授权：开关是开的，软件仍收不到，点按钮后应清掉'; echo 'identifier "'$id'" and cdhash H"0000000000000000000000000000000000000000"' > /tmp/r.txt; csreq -r /tmp/r.txt -b /tmp/r.bin; grant "X'$(xxd -p /tmp/r.bin | tr -d '\n')'"
go $app allow 10000 --env PET_WINDOW=allow --env PET_JS='allow|document.getElementById("go").click()' & sleep 9; shot allow; wait; sudo sqlite3 "$db" "SELECT client,auth_value,hex(csreq) FROM access WHERE client='$id'"; osascript -e 'quit app "System Settings"' || true
echo '3 打开后自己接上（会自己重开一次），并收到 4 个键；点、拖、右键都不抢走正在用的软件'; open -a TextEdit; sleep 3; read x y <<< "$(at)"; echo "pet at $x $y"
go $app keys 38000 & sleep 7; grant NULL; sleep 11; front before; pgrep -fl MacOS/MyDesktopPet; open -a TextEdit; sleep 2; front textedit; tap; sleep 1; shot keys
/tmp/mouse $((x + 200)) $((y + 275)) move click; sleep 2; front click; /tmp/mouse $((x + 200)) $((y + 275)) move drag:-200,-150; sleep 2; front drag
(/tmp/mouse $x $((y + 125)) move right) & sleep 2.5; shot menu; /tmp/mouse $x $((y + 125)) esc esc; front menu; for i in $(seq 30); do [ -f "$R/state-keys.json" ] && break; sleep 1; done; echo '重开以后的：'; cat "$R/state-keys.json"; echo; sleep 3; wait
echo '4 权限中途被收回：应停止监听，之后敲的键不算'; go $app off 24000 & sleep 6; open -a TextEdit; sleep 1; tap; sleep 1; shot off; tccutil reset Accessibility $id; sleep 9; tap; wait
echo '5 调大小和透明度，重开后还记得'; go $app look 9000 --env PET_WINDOW=look --env PET_JS='look|for(const [i,v] of [["scale",60],["opacity",50]]){const n=document.getElementById(i);n.value=v;n.dispatchEvent(new Event("input"))}' & sleep 7; shot look; wait
go $app small 7000 & sleep 6; shot small; wait
