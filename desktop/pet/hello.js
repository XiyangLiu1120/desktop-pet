const $ = id => document.getElementById(id), done = ok => { if (ok === false) $('say').textContent = '这个文件不对，请选后缀是 .deskpet 的那个文件。'; };
$('pick').onclick = async () => done(await window.petHost.pick());
$('site').onclick = () => window.petHost.site();
for (const t of ['dragover', 'dragleave', 'drop']) addEventListener(t, async e => { e.preventDefault(); $('drop').classList.toggle('over', t === 'dragover'); if (t === 'drop' && e.dataTransfer.files[0]) done(await window.petHost.open(e.dataTransfer.files[0])); });
