// JavaScript tradizionale. Nessuna dipendenza da Socket.IO, storage o Web Crypto.
(function () {
  var previous = {},
    failures = 0;
  function el(id) {
    return document.getElementById(id);
  }
  function reload() {
    location.reload();
  }
  if (!window.XMLHttpRequest || !window.JSON) {
    setTimeout(reload, 2000);
    return;
  }
  function update(f) {
    var names = ['title', 'left', 'main', 'foot', 'voice', 'cheers'],
      i,
      k,
      pic;
    for (i = 0; i < names.length; i++) {
      k = names[i];
      if (previous[k] !== f[k]) el(k).innerHTML = f[k];
    }
    if (previous.showcase !== f.showcase) {
      if (
        previous.sceneKey === f.sceneKey &&
        f.showcase &&
        el('joke') &&
        el('stands')
      ) {
        var tmp = document.createElement('div');
        tmp.innerHTML = f.showcase;
        var lines = tmp.getElementsByTagName('div'),
          node;
        for (i = 0; i < lines.length; i++) {
          node = lines[i];
          if (
            (node.id === 'joke' || node.id === 'stands') &&
            el(node.id).innerHTML !== node.innerHTML
          )
            el(node.id).innerHTML = node.innerHTML;
        }
      } else el('showcase').innerHTML = f.showcase;
    }
    if (previous.classes !== f.classes) document.body.className = f.classes;
    document.body.style.backgroundColor = f.skin;
    el('voice').style.display = f.voice ? 'block' : 'none';
    pic = el('pic');
    if (pic) {
      if (
        window.CSS &&
        CSS.supports &&
        (CSS.supports('filter', 'blur(1px)') ||
          CSS.supports('-webkit-filter', 'blur(1px)'))
      ) {
        pic.style.clip = 'auto';
        pic.style.filter = pic.style.webkitFilter = 'blur(' + f.blur + 'px)';
      } else {
        pic.style.clip =
          'rect(0px,' +
          pic.offsetWidth +
          'px,' +
          Math.round(pic.offsetHeight * (1 - f.cover / 100)) +
          'px,0px)';
      }
    }
    previous = f;
  }
  function tick() {
    var xhr,
      timer,
      done = false;
    function finish(ok) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (ok) {
        try {
          update(JSON.parse(xhr.responseText));
        } catch (e) {
          ok = false;
        }
      }
      failures = ok ? 0 : failures + 1;
      el('error').style.display = failures ? 'block' : 'none';
      setTimeout(failures >= 4 ? reload : tick, failures ? 1400 : 350);
    }
    try {
      xhr = new XMLHttpRequest();
      xhr.open('GET', '/tv-base/state?t=' + new Date().getTime(), true);
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) finish(xhr.status === 200);
      };
      timer = setTimeout(function () {
        finish(false);
        xhr.abort();
      }, 4000);
      xhr.send(null);
    } catch (e) {
      finish(false);
    }
  }
  setTimeout(tick, 250);
})();
