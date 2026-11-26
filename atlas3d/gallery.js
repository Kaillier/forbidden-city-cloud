(() => {
  const exhibits = [
    { id:'city', label:'全城总览', name:'紫禁城', en:'The Forbidden City', category:'全景', icon:'city', zone:'北京 · 建筑沙盘',
      description:'以中轴为序，从午门望向御花园。转动整座宫城，观察外朝与内廷的院落、屋脊与城墙。' },
    { id:'wumen', name:'午门', en:'Meridian Gate', category:'宫门', icon:'gate', zone:'外朝 · 南入口',
      description:'从南面看，午门两翼向前伸展，围出凹字形的入口。绕至侧面，可以看清中央门楼与两翼之间的关系。' },
    { id:'taihe', name:'太和殿', en:window.PALACES.taihe.en, category:'外朝', icon:'hall', zone:window.PALACES.taihe.zone,
      description:'沿三层台基仰看太和殿，两重屋檐覆盖十一开间的殿身。这里是明清两代举行登基等大典的地方。' },
    { id:'qianqing', name:'乾清宫', en:window.PALACES.qianqing.en, category:'内廷', icon:'palace', zone:window.PALACES.qianqing.zone,
      description:'穿过乾清门，乾清宫立在内廷中轴线上。殿内的御案、宝座与屏风也沿这条轴线排列。' },
    { id:'garden', name:'御花园', en:'Imperial Garden', category:'园林', icon:'tree', zone:'内廷 · 宫城北端',
      description:'沿中轴向北，宫殿院落在这里转为园林。环绕钦安殿，可以从不同方向辨认树丛间的亭阁。' }
  ];
  const $ = id => document.getElementById(id);
  const list = $('exhibit-list');
  const buttons = new Map();
  let selected = 'city';
  const dispatch = (type, id) => window.dispatchEvent(new CustomEvent(type, {detail:{id}}));

  for (const entry of exhibits) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.exhibit = entry.id;
    // Only fixed exhibit metadata is used here.
    button.innerHTML = '<svg aria-hidden="true"><use href="#'+entry.icon+'-icon"/></svg><span>'+ (entry.label || entry.name) +'</span><small>'+entry.category+'</small>';
    button.setAttribute('aria-label', '观察' + (entry.label || entry.name));
    button.onclick = () => dispatch('atlas:focus',entry.id);
    buttons.set(entry.id,button);
    list.append(button);
  }
  function setExhibit(id) {
    const entry = exhibits.find(item => item.id === id);
    if (!entry) return;
    selected = id;
    $('entry-zone').textContent = entry.zone;
    $('entry-name').textContent = entry.name;
    $('entry-en').textContent = entry.en;
    $('entry-description').textContent = entry.description;
    $('room-from-gallery').hidden = !Object.hasOwn(window.PALACES,id);
    for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === id));
    $('walk-mode').setAttribute('aria-label', entry.id==='city' ? '进入地面漫游' : '前往'+entry.name+'步行漫游');
  }
  setExhibit(selected);
  window.addEventListener('atlas:selected',event => setExhibit(event.detail.id));

  $('room-from-gallery').onclick = () => dispatch('atlas:room',selected);
  window.addEventListener('atlas:room',event => {
    const id = event.detail.id;
    if (!Object.hasOwn(window.PALACES,id) || document.querySelector('dialog.pxr[open]')) return;
    const walking = document.body.dataset.mode === 'walk';
    window.startPalaceExplore(id, walking ? $('view') : $('room-from-gallery'), {
      backLabel:walking ? '返回三维漫游' : '返回三维展厅',
      onClose:() => dispatch('atlas:resume',id)
    });
  });
  const markers = $('marker-toggle');
  markers.onclick = () => {
    const visible = markers.getAttribute('aria-pressed') !== 'true';
    markers.setAttribute('aria-pressed',String(visible));
    $('markers').classList.toggle('labels-off',!visible);
  };
  const fullscreen = $('fullscreen');
  if (document.fullscreenEnabled) {
    fullscreen.hidden = false;
    fullscreen.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { fullscreen.hidden = true; }
    };
    document.addEventListener('fullscreenchange',() => {
      const active = Boolean(document.fullscreenElement);
      fullscreen.setAttribute('aria-pressed',String(active));
      fullscreen.querySelector('span').textContent = active ? '退出全屏' : '全屏展示';
    });
  }
})();
