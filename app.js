(() => {
  const input = document.getElementById('taskInput');
  const addBtn = document.getElementById('addTaskBtn');
  const activeList = document.getElementById('activeList');
  const doneList = document.getElementById('doneList');
  const emptyActive = document.getElementById('emptyActive');
  const emptyDone = document.getElementById('emptyDone');
  const colActive = document.getElementById('colActive');
  const colDone = document.getElementById('colDone');
  const KEY = 'simple_todo_2cols_v2';

  let tasks = JSON.parse(localStorage.getItem(KEY) || '[]');

  function save(){ localStorage.setItem(KEY, JSON.stringify(tasks)); }
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
  function esc(s){ return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[m])); }

  function render(){
    activeList.innerHTML = '';
    doneList.innerHTML = '';
    const active = tasks.filter(t => !t.done);
    const done = tasks.filter(t => t.done);

    emptyActive.style.display = active.length ? 'none' : 'block';
    emptyDone.style.display = done.length ? 'none' : 'block';

    function makeItem(t){
      const li = document.createElement('li');
      li.className = 'task-item' + (t.done ? ' done' : '');
      li.draggable = true;
      li.dataset.id = t.id;
      li.innerHTML = `
        <button class="check" aria-label="toggle">${t.done ? '✓' : ''}</button>
        <div class="title">${esc(t.text)}</div>
        <div class="btns">
          <button class="icon-btn delete" title="Hapus">✕</button>
        </div>
      `;
      return li;
    }

    active.forEach(t => activeList.appendChild(makeItem(t)));
    done.forEach(t => doneList.appendChild(makeItem(t)));
  }

  // delegated click (toggle/delete)
  [activeList, doneList].forEach(list => {
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.task-item');
      if (!li) return;
      const id = li.dataset.id;
      if (e.target.classList.contains('delete')) {
        tasks = tasks.filter(t => t.id !== id);
        save(); render(); return;
      }
      if (e.target.classList.contains('check')) {
        const t = tasks.find(x => x.id === id);
        if (t){ t.done = !t.done; save(); render(); }
      }
    });
  });

  // add
  function addTask(txt){
    const v = String(txt || '').trim();
    if (!v) return;
    tasks.unshift({ id: uid(), text: v, done: false });
    save(); render();
  }
  addBtn.addEventListener('click', () => { addTask(input.value); input.value=''; input.focus(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter'){ addTask(input.value); input.value=''; } });

  // Drag data
  let draggingId = null;

  document.addEventListener('dragstart', (e) => {
    const li = e.target.closest('.task-item');
    if (!li) return;
    draggingId = li.dataset.id;
    li.classList.add('dragging');
    try { e.dataTransfer.setData('text/plain', draggingId); } catch {}
    e.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragend', (e) => {
    const el = document.querySelector('.task-item.dragging');
    if (el) el.classList.remove('dragging');
    draggingId = null;
    colActive.classList.remove('drop-target');
    colDone.classList.remove('drop-target');
  });

  function allowDrop(e){
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function onDragEnter(e){
    e.currentTarget.classList.add('drop-target');
  }
  function onDragLeave(e){
    e.currentTarget.classList.remove('drop-target');
  }

  // drop handler: move task to target column (no reorder)
  function onDropTo(listType, e){
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    if (!id) return;
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const targetDone = (listType === 'done');
    if (task.done === targetDone) {
      // already in target column — do nothing
    } else {
      // update flag and move to end of tasks in that group
      task.done = targetDone;
      // remove from array and push to end
      tasks = tasks.filter(t => t.id !== id);
      tasks.push(task);
      save();
    }
    render();
    colActive.classList.remove('drop-target');
    colDone.classList.remove('drop-target');
  }

  // wire lists/columns
  [activeList, doneList].forEach(el => {
    el.addEventListener('dragover', allowDrop);
    el.addEventListener('dragenter', onDragEnter);
    el.addEventListener('dragleave', onDragLeave);
  });
  activeList.addEventListener('drop', onDropTo.bind(null, 'active'));
  doneList.addEventListener('drop', onDropTo.bind(null, 'done'));

  render();
})();
