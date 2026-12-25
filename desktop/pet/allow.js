(async () => {
  const host = window.petHost, $ = id => document.getElementById(id), go = $('go'), text = $('text'), out = await host.outside();
  text.textContent = out ? '先把桌宠放进“应用程序”文件夹，不然系统记不住权限。' : '点下面的按钮，在打开的“辅助功能”设置里，打开“桌宠”的开关。以前开过也要再开一次。';
  go.textContent = out ? '帮我放进去' : '打开设置'; go.hidden = false;
  go.onclick = async () => {
    go.disabled = true; const ok = await host.allow(); go.disabled = false;
    if (out) { if (!ok) text.textContent = '没放成功。请自己把桌宠拖进“应用程序”文件夹，再从那里打开。'; return; }
    text.textContent = '在设置里打开“桌宠”（也可能叫 MyDesktopPet）的开关，桌宠就会跟着敲。'; go.textContent = '再打开一次设置'; $('again').hidden = false;
  };
  $('again').onclick = () => host.again();
  host.on('allowed', () => { $('title').textContent = '好了，敲键盘试试'; text.textContent = ''; go.hidden = $('again').hidden = true; });
})();
