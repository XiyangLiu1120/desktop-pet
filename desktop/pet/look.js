(async () => {
  const host = window.petHost, $ = id => document.getElementById(id), both = ['scale', 'opacity'];
  const show = () => { for (const id of both) $(id + 'Out').textContent = $(id).value + '%'; };
  const send = () => { show(); host.setLook({ scale: +$('scale').value, opacity: +$('opacity').value }); };
  const now = await host.look(); for (const id of both) { $(id).value = now[id]; $(id).oninput = send; } show();
  $('reset').onclick = () => { for (const id of both) $(id).value = 100; send(); };
})();
