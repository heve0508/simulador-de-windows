/* Windows 11 Simulator - atualizado (sem faixa cinza na taskbar, sem bateria, VS Code) */

/* Elementos principais */
const desktop = document.getElementById('desktop');
const windowTemplate = document.getElementById('window-template');
const startMenuTemplate = document.getElementById('start-menu-template');
const runningApps = document.getElementById('running-apps');
const startButton = document.getElementById('start-button');
const clickSound = document.getElementById('click-sound');
const clockEl = document.getElementById('clock');

/* Tocar som de clique (seguro) */
function safePlayClick() {
  if (!clickSound) return;
  try { clickSound.currentTime = 0; clickSound.play(); } catch(e) {}
}

/* Relógio (hora + data) */
function updateClock() {
  if (!clockEl) return;
  const now = new Date();
  const time = now.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
  const date = now.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'});
  clockEl.innerText = time + '\n' + date;
}
setInterval(updateClock, 1000);
updateClock();

/* z-index gerenciamento */
let zIndex = 100;
function bringToFront(el) {
  el.style.zIndex = ++zIndex;
}

/* Criar janela a partir do template */
function createWindow(title, htmlContent, appType) {
  const node = windowTemplate.content.cloneNode(true).firstElementChild.cloneNode(true);
  const id = `${appType || 'app'}-${Date.now()}`;
  node.id = id;
  node.querySelector('.title').textContent = title;
  node.querySelector('.content').innerHTML = htmlContent;
  node.style.left = `${120 + Math.random() * 240}px`;
  node.style.top = `${80 + Math.random() * 140}px`;
  node.style.display = 'flex';
  bringToFront(node);

  const closeBtn = node.querySelector('.close');
  const minimizeBtn = node.querySelector('.minimize');
  const maximizeBtn = node.querySelector('.maximize');

  closeBtn && (closeBtn.onclick = (e) => { e.stopPropagation(); node.remove(); removeFromTaskbar(id); safePlayClick(); });
  minimizeBtn && (minimizeBtn.onclick = (e) => { e.stopPropagation(); node.style.display = 'none'; safePlayClick(); });
  maximizeBtn && (maximizeBtn.onclick = (e) => { e.stopPropagation(); node.classList.toggle('maximized'); bringToFront(node); safePlayClick(); });

  makeDraggable(node);
  makeResizable(node);

  desktop.appendChild(node);
  addToTaskbar(id, title, appType, node);
  node.onmousedown = () => bringToFront(node);

  return node;
}

/* Taskbar icons - add / remove */
function addToTaskbar(id, title, type, winRef) {
  if (!runningApps) return;
  if (runningApps.querySelector(`[data-id="${id}"]`)) return;

  const icon = document.createElement('div');
  icon.className = 'running-app-icon';
  icon.dataset.id = id;

  const iconSrc = (() => {
    switch(type){
      case 'notepad': return 'https://img.icons8.com/fluency/40/notepad.png';
      case 'calculator': return 'https://img.icons8.com/fluency/40/calculator.png';
      case 'edge': return 'https://img.icons8.com/fluency/40/ms-edge.png';
      case 'folder': return 'https://img.icons8.com/fluency/40/folder-invoices.png';
      case 'vscode': return 'https://img.icons8.com/fluency/40/visual-studio-code-2019.png';
      default: return 'https://placehold.co/40x40/0078D4/FFFFFF?text=APP';
    }
  })();

  icon.innerHTML = `<img src="${iconSrc}" alt="${title}">`;
  icon.title = title;

  icon.onclick = (e) => {
    e.stopPropagation();
    if (!winRef) winRef = document.getElementById(id);
    if (!winRef) { icon.remove(); return; }
    if (winRef.style.display === 'none') winRef.style.display = 'flex';
    else {
      const isTop = parseInt(winRef.style.zIndex || 0) === zIndex;
      if (isTop) winRef.style.display = 'none';
      else bringToFront(winRef);
    }
    safePlayClick();
  };

  runningApps.appendChild(icon);
}

function removeFromTaskbar(id) {
  if (!runningApps) return;
  const el = runningApps.querySelector(`[data-id="${id}"]`);
  if (el) el.remove();
}

/* Drag & Resize */
function makeDraggable(win) {
  const titleBar = win.querySelector('.title-bar');
  if (!titleBar) return;
  let dragging = false, offsetX = 0, offsetY = 0;

  titleBar.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    dragging = true;
    offsetX = e.clientX - win.offsetLeft;
    offsetY = e.clientY - win.offsetTop;
    bringToFront(win);
    document.body.style.userSelect = 'none';
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const maxX = window.innerWidth - win.offsetWidth;
    const maxY = window.innerHeight - 80;
    win.style.left = `${Math.max(0, Math.min(e.clientX - offsetX, maxX))}px`;
    win.style.top = `${Math.max(0, Math.min(e.clientY - offsetY, maxY))}px`;
  });

  window.addEventListener('mouseup', () => {
    dragging = false;
    document.body.style.userSelect = '';
  });
}

function makeResizable(win) {
  const handle = win.querySelector('.resize-handle');
  if (!handle) return;
  let resizing = false, startX, startY, startW, startH;

  handle.addEventListener('mousedown', (e) => {
    resizing = true;
    startX = e.clientX; startY = e.clientY;
    startW = win.offsetWidth; startH = win.offsetHeight;
    bringToFront(win);
    e.preventDefault();
    document.body.style.userSelect = 'none';
  });

  window.addEventListener('mousemove', (e) => {
    if (!resizing) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    win.style.width = `${Math.max(320, startW + dx)}px`;
    win.style.height = `${Math.max(200, startH + dy)}px`;
  });

  window.addEventListener('mouseup', () => { resizing = false; document.body.style.userSelect = ''; });
}

/* Apps */
function openApp(type) {
  safePlayClick();
  try {
    switch(type) {
      case 'notepad': {
        const content = `<textarea class="notepad-textarea">${localStorage.getItem('notepad')||''}</textarea>`;
        const win = createWindow('Bloco de Notas', content, 'notepad');
        const ta = win.querySelector('textarea');
        ta.addEventListener('input', e=> localStorage.setItem('notepad', e.target.value));
        break;
      }

      case 'folder': {
        const items = [
          {name:'Simulador_OS-main', icon:'https://placehold.co/48x48/88CCFF/000000?text=F'},
          {name:'Documentos', icon:'https://placehold.co/48x48/CCCCFF/000000?text=D'}
        ];
        let html = `<div class="folder-items">`;
        items.forEach(i => html += `<div class="folder-item"><img src="${i.icon}" alt=""><span>${i.name}</span></div>`);
        html += `</div>`;
        createWindow('Explorador de Arquivos', html, 'folder');
        break;
      }

      case 'calculator': {
        let html = `<div class="calculator"><div class="calc-display">0</div>`;
        const buttons = ['C','±','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.','='];
        buttons.forEach(b => html += `<button class="calc-btn">${b}</button>`);
        html += `</div>`;
        const win = createWindow('Calculadora', html, 'calculator');
        let display = win.querySelector('.calc-display');
        win.querySelectorAll('.calc-btn').forEach(btn => {
          btn.onclick = () => {
            safePlayClick();
            const v = btn.textContent;
            try {
              if (v==='C') display.textContent='0';
              else if(v==='=') {
                const expr = display.textContent.replace('×','*').replace('÷','/');
                display.textContent = (Function('"use strict";return (' + expr + ')')()) ?? '0';
              }
              else if(display.textContent==='0') display.textContent=v;
              else display.textContent+=v;
            } catch { display.textContent='Erro'; }
          };
        });
        break;
      }

      case 'edge': {
        createWindow('Microsoft Edge', `<iframe src="https://www.bing.com" style="width:100%;height:100%;border:none;"></iframe>`, 'edge');
        break;
      }

      case 'chrome': {
        createWindow('Google Chrome (simulado)', `<div style="padding:16px;">Simulador do Chrome — abertura externa desativada por segurança.</div>`, 'chrome');
        break;
      }

      case 'settings': {
        createWindow('Configurações', `<div style="padding:12px;"><h3>Configurações</h3><p>Modo, temas e preferências (em desenvolvimento).</p></div>`, 'settings');
        break;
      }

      case 'store': {
        createWindow('Microsoft Store', `<div style="padding:20px;text-align:center;"><h2>Store</h2><p>Em breve...</p></div>`, 'store');
        break;
      }

      case 'clock': {
        const win = createWindow('Relógio', `<div id="clock-app" style="font-size:28px;text-align:center;margin-top:20px;"></div>`, 'clock');
        const clockBox = win.querySelector('#clock-app');
        function tick(){ clockBox.textContent = new Date().toLocaleTimeString('pt-BR'); }
        tick(); setInterval(tick, 1000);
        break;
      }

      case 'quotes': {
        const win = createWindow('Frases do Dia', `<div id="quote-box" style="padding:12px;">Carregando...</div>`, 'quotes');
        fetch('https://api.quotable.io/random').then(r=>r.json()).then(data=>{
          const box = win.querySelector('#quote-box');
          box.innerHTML = `<blockquote style="font-style:italic;">"${data.content}"</blockquote><div style="text-align:right;margin-top:8px;">— ${data.author}</div>`;
        }).catch(()=>{ win.querySelector('#quote-box').textContent = 'Erro ao carregar citação.'; });
        break;
      }

      case 'weather': {
        const lat=-23.55, lon=-46.63;
        const win = createWindow('Clima', `<div id="weather-box" style="padding:12px;">Carregando clima...</div>`, 'weather');
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=celsius`)
          .then(r=>r.json()).then(data=>{
            const w = data.current_weather;
            const box = win.querySelector('#weather-box');
            box.innerHTML = `<div><strong>Temperatura:</strong> ${w.temperature}°C</div>
                             <div><strong>Vento:</strong> ${w.windspeed} km/h</div>
                             <div><small>${w.time}</small></div>`;
          }).catch(()=>{ win.querySelector('#weather-box').textContent = 'Erro ao obter clima.'; });
        break;
      }

      case 'recycle': {
        createWindow('Lixeira', `<div style="padding:12px;">Lixeira vazia.</div>`, 'recycle');
        break;
      }

      case 'simulator': {
        createWindow('Simulador_OS-main', `<div style="padding:12px;">Pasta do projeto com arquivos do simulador.</div>`, 'folder');
        break;
      }

      case 'vscode': {
        openVSCode();
        break;
      }

      default:
        createWindow('Aplicativo', `<div style="padding:12px;">Aplicativo "${type}" não encontrado.</div>`, 'app');
    }
  } catch(err){
    console.error(err);
    createWindow('Erro', `<div style="padding:12px;">Erro ao abrir ${type}.</div>`,'error');
  }
}

/* VS Code - editor simplificado */
function openVSCode() {
  const editorHTML = `
    <div class="vscode-editor">
      <div class="vscode-toolbar">
        <button id="vsc-new">Novo</button>
        <button id="vsc-save">Salvar</button>
        <button id="vsc-run">Visualizar (HTML)</button>
        <select id="vsc-mode"><option value="html">HTML</option><option value="js">JavaScript</option><option value="css">CSS</option></select>
      </div>
      <textarea id="vsc-area" class="vscode-textarea" spellcheck="false">${localStorage.getItem('vscode.editor')||'<!-- Comece seu código aqui -->'}</textarea>
      <div id="vsc-output"></div>
    </div>`;
  const win = createWindow('Visual Studio Code', editorHTML, 'vscode');

  const area = win.querySelector('#vsc-area');
  const sel = win.querySelector('#vsc-mode');
  const out = win.querySelector('#vsc-output');

  win.querySelector('#vsc-new').onclick = () => { area.value = ''; safePlayClick(); };
  win.querySelector('#vsc-save').onclick = () => { localStorage.setItem('vscode.editor', area.value); safePlayClick(); alert('Arquivo salvo localmente (localStorage).'); };
  win.querySelector('#vsc-run').onclick = () => {
    safePlayClick();
    const mode = sel.value;
    out.style.display = 'block';
    if (mode === 'html') {
      out.innerHTML = `<iframe style="width:100%;height:100%;border:none;"></iframe>`;
      const iframe = out.querySelector('iframe');
      iframe.srcdoc = area.value;
    } else if (mode === 'js') {
      try {
        const result = Function(area.value)();
        out.innerHTML = `<pre style="padding:8px;">${String(result)}</pre>`;
      } catch (e) { out.innerHTML = `<pre style="padding:8px;color:#900;">Erro: ${e.message}</pre>`; }
    } else if (mode === 'css') {
      out.innerHTML = `<iframe style="width:100%;height:100%;border:none;"></iframe>`;
      const iframe = out.querySelector('iframe');
      iframe.srcdoc = `<style>${area.value}</style><div style="padding:12px;">Preview para CSS aplicado</div>`;
    }
  };
}

/* Desktop icons: clique e duplo clique */
document.querySelectorAll('.desktop-icon').forEach(icon => {
  icon.addEventListener('click', e=>{
    safePlayClick();
    document.querySelectorAll('.desktop-icon').forEach(i=>i.classList.remove('selected'));
    icon.classList.add('selected');
  });
  icon.addEventListener('dblclick', ()=> openApp(icon.dataset.app));
});

/* Start Menu */
let startMenuInstance = null;
function toggleStartMenu(show){
  if(!startMenuInstance){
    startMenuInstance = startMenuTemplate.content.cloneNode(true).firstElementChild.cloneNode(true);
    document.body.appendChild(startMenuInstance);
    startMenuInstance.querySelectorAll('.app').forEach(a=>{
      a.onclick = ()=>{ openApp(a.dataset.app); startMenuInstance.style.display='none'; safePlayClick(); };
    });
    const startSearch = startMenuInstance.querySelector('#start-search');
    if(startSearch){
      startSearch.addEventListener('keydown', e=>{
        if(e.key==='Enter'){
          const q = startSearch.value.trim().toLowerCase();
          if(!q) return;
          const map = {'bloco':'notepad','notepad':'notepad','notas':'notepad','calc':'calculator','calculadora':'calculator','edge':'edge','explorador':'folder','documentos':'folder','clima':'weather','frases':'quotes','vscode':'vscode','relógio':'clock','settings':'settings','configurações':'settings','store':'store'};
          const key = Object.keys(map).find(k=>q.includes(k));
          if(key) openApp(map[key]); else openApp('edge');
          startMenuInstance.style.display='none';
        }
      });
    }
  }
  if(typeof show === 'boolean') startMenuInstance.style.display = show ? 'flex' : 'none';
  else startMenuInstance.style.display = (startMenuInstance.style.display === 'flex') ? 'none' : 'flex';
  if(startMenuInstance.style.display === 'flex'){
    const inp = startMenuInstance.querySelector('#start-search');
    inp && setTimeout(()=> inp.focus(), 0);
  }
}

/* Start button and external clicks */
startButton && (startButton.onclick = (e) => { e.stopPropagation(); toggleStartMenu(); safePlayClick(); });
document.addEventListener('click', e => {
  if(startMenuInstance && !startMenuInstance.contains(e.target) && e.target !== startButton) startMenuInstance.style.display = 'none';
});

/* Taskbar fixed icons: abrir apps */
document.querySelectorAll('.tb-icon').forEach(btn => {
  btn.addEventListener('click', e => {
    const app = btn.dataset.app;
    openApp(app);
  });
});

/* Accessibility: ESC fecha Start */
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && startMenuInstance) startMenuInstance.style.display='none'; });

/* Segurança se template ausente */
if(!windowTemplate) console.warn('window-template não encontrado no HTML.');
