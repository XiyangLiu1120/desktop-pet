; Windows 安装包：双击就装好并打开，不用选。装在当前用户下面，不要管理员权限。
; 编译：makensis -DVERSION=0.6.0 -DOUT=... win/installer.nsi（见 .github/workflows/app.yml）
Unicode true
SetCompressor /SOLID lzma
RequestExecutionLevel user
!include LogicLib.nsh
!define ID "MyDesktopPet"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${ID}"
!define OLD "Software\Microsoft\Windows\CurrentVersion\Uninstall\231b8bda-8f85-5554-8ab0-b76b3a371e6f"
!define VIEW "Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
Name "桌宠"
OutFile "${OUT}"
Icon "..\icons\icon.ico"
UninstallIcon "..\icons\icon.ico"
InstallDir "$LOCALAPPDATA\Programs\${ID}"
AutoCloseWindow true
ShowInstDetails nevershow
ShowUninstDetails nevershow
BrandingText " "
LoadLanguageFile "${NSISDIR}\Contrib\Language files\SimpChinese.nlf"
VIProductVersion "${VERSION}.0"
VIAddVersionKey ProductName "桌宠"
VIAddVersionKey FileDescription "桌宠安装程序"
VIAddVersionKey FileVersion "${VERSION}"
VIAddVersionKey LegalCopyright "XiyangLiu1120"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Section
  nsExec::Exec 'taskkill /F /IM MyDesktopPet.exe'
  Sleep 500
  ; 0.5.3 和更早的大安装包：先卸掉，形象和设置在另一个文件夹里，会留着
  ReadRegStr $R0 HKCU "${OLD}" "UninstallString"
  StrCpy $R1 "$LOCALAPPDATA\Programs\my-desktop-pet"
  ${If} $R0 != ""
  ${AndIf} ${FileExists} "$R1\Uninstall MyDesktopPet.exe"
    ExecWait '"$R1\Uninstall MyDesktopPet.exe" /S /currentuser _?=$R1'
    RMDir /r "$R1"
  ${EndIf}

  SetOutPath "$INSTDIR"
  File "..\target\release\MyDesktopPet.exe"
  WriteUninstaller "$INSTDIR\uninstall.exe"

  ; 画面要用系统的 WebView2。Win11 和更新过的 Win10 都有，没有的话在这里装上（要联网）
  ReadRegStr $R2 HKLM "SOFTWARE\WOW6432Node\${VIEW}" "pv"
  ${If} $R2 == ""
  ${OrIf} $R2 == "0.0.0.0"
    ReadRegStr $R2 HKCU "Software\${VIEW}" "pv"
  ${EndIf}
  ${If} $R2 == ""
  ${OrIf} $R2 == "0.0.0.0"
    InitPluginsDir
    File "/oname=$PLUGINSDIR\webview2.exe" "webview2.exe"
    DetailPrint "正在装画面组件，要几分钟……"
    ExecWait '"$PLUGINSDIR\webview2.exe" /silent /install' $R3
    ${If} $R3 != 0
      MessageBox MB_OK|MB_ICONEXCLAMATION "画面组件没装上。请连上网，再双击一次安装包。" /SD IDOK
    ${EndIf}
  ${EndIf}

  WriteRegStr HKCU "Software\Classes\.deskpet" "" "${ID}.deskpet"
  WriteRegStr HKCU "Software\Classes\${ID}.deskpet" "" "桌宠形象"
  WriteRegStr HKCU "Software\Classes\${ID}.deskpet\DefaultIcon" "" "$INSTDIR\MyDesktopPet.exe,0"
  WriteRegStr HKCU "Software\Classes\${ID}.deskpet\shell\open\command" "" '"$INSTDIR\MyDesktopPet.exe" "%1"'
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  CreateShortcut "$SMPROGRAMS\桌宠.lnk" "$INSTDIR\MyDesktopPet.exe"
  CreateShortcut "$DESKTOP\桌宠.lnk" "$INSTDIR\MyDesktopPet.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "桌宠"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\MyDesktopPet.exe"
  WriteRegStr HKCU "${KEY}" "Publisher" "XiyangLiu1120"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\uninstall.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${IfNot} ${Silent}
    Exec '"$INSTDIR\MyDesktopPet.exe"'
  ${EndIf}
SectionEnd

Section Uninstall
  nsExec::Exec 'taskkill /F /IM MyDesktopPet.exe'
  Sleep 500
  Delete "$INSTDIR\MyDesktopPet.exe"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  RMDir /r "$LOCALAPPDATA\io.github.xiyangliu1120.desktoppet"
  Delete "$SMPROGRAMS\桌宠.lnk"
  Delete "$DESKTOP\桌宠.lnk"
  DeleteRegKey HKCU "Software\Classes\.deskpet"
  DeleteRegKey HKCU "Software\Classes\${ID}.deskpet"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
