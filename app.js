(() => {
  "use strict";
  const $ = (query, parent = document) => parent.querySelector(query);
  const $$ = (query, parent = document) => [...parent.querySelectorAll(query)];
  const icons = {
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6z"/>',
    gate: '<path d="M2 10c4 0 7-2 10-6 3 4 6 6 10 6M4 11h16M6 14h12M6 14v5m4-5v5m4-5v5m4-5v5M3 20h18M11 4h2"/>',
    box: '<path d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5m-9 5v10m-5-17 10 6"/>',
    'volume-off': '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6m0-6-5 6"/>',
    volume: '<path d="m11 5-5 4H3v6h3l5 4z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
    x: '<path d="m6 6 12 12m0-12L6 18"/>',
    door: '<path d="M4 20h16M6 20V5l11-2v17M10 6v14m3-8v1"/>',
    book: '<path d="M3 5c3-1 6 0 9 2 3-2 6-3 9-2v14c-3-1-6 0-9 2-3-2-6-3-9-2zM12 7v14"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>'
  };
  function icon(name) {
    return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">' + (icons[name] || '') + '</svg>';
  }
  $$('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
  const palaces = window.PALACES || {};
  const dialog = $('#content-dialog');
  const atlas = $('#atlas-dialog');
  const body = $('#dialog-content');
  const cards = $('#palace-cards');
  let filter = 'all';
  let activeOpener;
  let lastKnown = [];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function discoveries() {
    try {
      const stored = JSON.parse(localStorage.getItem('palace-atlas-discoveries') || '[]');
      return [...new Set([...(Array.isArray(stored) ? stored : []), ...lastKnown])];
    } catch { return lastKnown; }
  }
  function showDialog(markup, opener) {
    if (!dialog.open) activeOpener = opener || document.activeElement;
    body.innerHTML = markup;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('.dialog-close', dialog).focus({preventScroll:true});
  }
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog.pxr[open]') && activeOpener?.isConnected) activeOpener.focus({preventScroll:true});
  });
  $('.dialog-close', dialog).onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  function showPalace(id, opener) {
    const p = palaces[id];
    if (!p) return;
    showDialog('<article class="feature-dialog"><img src="'+escape(p.exterior)+'" alt="'+escape(p.name)+'外观"><div class="feature-info"><span class="zone">'+escape(p.zone)+' · '+escape(p.era)+'</span><h2 id="dialog-title">'+escape(p.name)+'</h2><span class="card-en" lang="en">'+escape(p.en)+'</span><p>'+escape(p.description || p.brief)+'</p><button class="primary" id="enter-room">'+icon('door')+'进入内部</button></div></article>',opener);
    $('#enter-room').onclick = () => {
      const returnTarget = activeOpener;
      dialog.close();
      window.startPalaceExplore?.(id, returnTarget);
    };
  }
  function showRelic(id, item, opener) {
    const p = palaces[id];
    const source = typeof item.source === 'string' ? item.source : item.source?.url;
    const link = /^https?:\/\//.test(source || '') ? '<a class="source-link" target="_blank" rel="noopener" href="'+escape(source)+'">阅读馆方资料</a>' : '';
    showDialog('<article class="feature-dialog"><img src="'+escape(item.image)+'" alt="'+escape(item.name)+'"><div class="feature-info"><span class="zone">'+escape(p.name)+' · 宫廷陈设</span><h2 id="dialog-title">'+escape(item.name)+'</h2><span class="card-en" lang="en">'+escape(item.en)+'</span><p>'+escape(item.short)+'</p><p>'+escape(item.detail)+'</p>'+link+'</div></article>',opener);
  }
  for (const [id,p] of Object.entries(palaces)) {
    const button = document.createElement('button');
    button.className = 'palace-card';
    button.dataset.palace = id;
    button.innerHTML = '<span class="cover"><img src="'+escape(p.exterior)+'" alt="'+escape(p.name)+'建筑外景"></span><span class="palace-card-text"><span class="zone">'+escape(p.zone)+'</span><h3>'+escape(p.name)+'</h3><span class="card-en" lang="en">'+escape(p.en)+'</span><span class="card-action">查看宫殿 '+icon('chevron')+'</span></span>';
    cards.append(button);
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-palace]');
    if (button) showPalace(button.dataset.palace,button);
  });
  function renderCollection() {
    const grid = $('#relic-grid');
    const done = discoveries();
    grid.replaceChildren();
    const all = Object.entries(palaces).flatMap(([id,p]) => p.artifacts.map(item => ({id,p,item})));
    $('#discovery-count').textContent = '殿内已发现 '+all.filter(entry => done.includes(entry.item.id)).length+' / '+all.length+' 处';
    for (const {id,p,item} of all.filter(entry => filter === 'all' || entry.id === filter)) {
      const b = document.createElement('button');
      b.className = 'relic-card';
      b.innerHTML = '<img src="'+escape(item.image)+'" alt="'+escape(item.name)+'"><span class="zone">'+escape(p.name)+'</span>'+(done.includes(item.id) ? '<span class="found-label">已发现</span>' : '')+'<h3>'+escape(item.name)+'</h3>';
      b.onclick = () => showRelic(id,item,b);
      grid.append(b);
    }
  }
  $$('[data-filter]').forEach(button => button.onclick = () => {
    filter = button.dataset.filter;
    $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    renderCollection();
  });
  function route() {
    const path = location.hash.slice(1);
    const current = ['palaces','collection'].includes(path) ? path : 'overview';
    $('#overview-view').hidden = current === 'collection';
    $('#collection').hidden = current !== 'collection';
    $$('[data-nav]').forEach(node => node.dataset.nav === current ? node.setAttribute('aria-current','page') : node.removeAttribute('aria-current'));
    if (current === 'collection') renderCollection();
    if (current === 'palaces') requestAnimationFrame(() => $('#palaces').scrollIntoView({block:'start'}));
    else if (document.documentElement.scrollTop) window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('palace:progress',event => {
    if (Array.isArray(event.detail?.discoveries)) lastKnown = event.detail.discoveries;
    if (!$('#collection').hidden) renderCollection();
  });
  window.addEventListener('storage',() => { if (!$('#collection').hidden) renderCollection(); });
  route();
  function showCredits(opener) {
    showDialog('<article class="credits"><div class="zone">关于导览</div><h2 id="dialog-title">资料与鸣谢</h2><p>这是一份为《文化遗产》课程制作的故宫数字导览。首页鸟瞰插画由 AI 辅助绘制，用于选点。三维场景为建筑示意，宫殿室内与文物详情使用实拍照片。</p><h3>建筑与陈设资料</h3><p>两座宫殿的介绍和陈设讲解参考故宫博物院公开资料。<a target="_blank" rel="noopener" href="https://www.dpm.org.cn/explore/building/236465.html">太和殿</a> · <a target="_blank" rel="noopener" href="https://www.dpm.org.cn/explore/building/236472.html">乾清宫</a></p><h3>摄影与授权</h3><p>摄影者、原图链接、许可及裁剪说明列于<a href="assets/photos/credits.html" target="_blank" rel="noopener">逐图来源表</a>。</p><h3>三维鸟瞰</h3><p>宫城布局与屋顶几何改编自 <a href="https://github.com/zghstart/digital-forbidden-city" target="_blank" rel="noopener">zghstart / digital-forbidden-city</a>，采用 MIT 许可证。外围建筑使用 © OpenStreetMap contributors 的轮廓数据。<a href="atlas3d/CREDITS.md" target="_blank" rel="noopener">模型来源与许可</a></p><p>标题字体采用思源宋体系列 Noto Serif SC。<a href="assets/FONT-LICENSE.txt" target="_blank" rel="noopener">字体许可</a></p></article>',opener);
  }
  $('#credits-open').onclick = event => showCredits(event.currentTarget);
  $('#about-open').onclick = event => showCredits(event.currentTarget);
  $('#find-censer').onclick = event => window.startPalaceExplore('taihe',event.currentTarget);
  let frame;
  $('#atlas-open').onclick = () => {
    atlas.showModal();
    frame = document.createElement('iframe');
    frame.title = '可旋转缩放的紫禁城三维简模';
    frame.src = 'atlas3d/index.html';
    $('#atlas-canvas').replaceChildren(frame);
  };
  $('#atlas-close').onclick = () => atlas.close();
  atlas.addEventListener('close',() => {
    $('#atlas-canvas').replaceChildren();
    frame = undefined;
    if (!dialog.open) $('#atlas-open').focus({preventScroll:true});
  });
  window.addEventListener('message',event => {
    if (!atlas.open || !frame || event.source !== frame.contentWindow || (location.protocol !== 'file:' && event.origin !== location.origin)) return;
    if (event.data?.type === 'palace:select' && Object.hasOwn(palaces,event.data.id)) {
      atlas.close();
      showPalace(event.data.id,$('#atlas-open'));
    } else if (event.data?.type === 'palace:close') atlas.close();
  });
  let context, timer, master;
  const sound = $('#sound-toggle');
  const notes = [196, 246.94, 293.66, 329.63, 392, 329.63, 293.66, 246.94];
  let note = 0;
  function tone() {
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = notes[(note++) % notes.length];
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.08,now+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,now+2.2);
    oscillator.connect(gain).connect(master);
    oscillator.start(now); oscillator.stop(now+2.22);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  sound.onclick = async () => {
    const enable = sound.getAttribute('aria-pressed') !== 'true';
    if (enable) {
      try {
        if (!context) {
          context = new (window.AudioContext || window.webkitAudioContext)();
          master = context.createGain(); master.gain.value = .45; master.connect(context.destination);
        }
        await context.resume(); tone(); clearInterval(timer); timer = setInterval(tone,2200);
      } catch { sound.setAttribute('title','当前浏览器无法播放环境音'); return; }
    } else { clearInterval(timer); await context?.suspend(); }
    sound.setAttribute('aria-pressed',String(enable));
    sound.setAttribute('aria-label',enable ? '关闭环境音' : '开启环境音');
    $('[data-icon]', sound).innerHTML = icon(enable ? 'volume' : 'volume-off');
  };
})();
