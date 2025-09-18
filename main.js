// ============ عناصر DOM ============
const $ = id => document.getElementById(id);

const title = $('title'), price = $('price'), taxes = $('taxes'),
      ads = $('ads'), discount = $('discount'), totalEl = $('total'),
      count = $('count'), category = $('category'), submit = $('submit');

const tbody = $('tbody');
const deleteAllBtn = $('deleteAll'), clearDataBtn = $('clearData');

const searchInput = $('search');
const filterCategory = $('filterCategory');
const minPriceInput = $('minPrice'), maxPriceInput = $('maxPrice'), applyPriceFilter = $('applyPriceFilter');

const undoBtn = $('undoButton'), redoBtn = $('redoButton');

const exportExcelBtn = $('exportExcel'), exportPDFBtn = $('exportPDF'), importFile = $('importFile');

const chartTypeSelector = $('chartType'), chartColorPicker = $('chartColor'), colorMode = $('colorMode');
const chartFilterCategory = $('chartFilterCategory'), refreshChartBtn = $('refreshChart'), downloadChartBtn = $('downloadChart');

const totalProductsSpan = $('totalProducts'), avgPriceSpan = $('avgPrice'), maxPriceStatSpan = $('maxPriceStat'), minPriceStatSpan = $('minPriceStat');

const autoThemeBtn = $('autoTheme'), darkModeToggle = $('darkModeToggle'), blueModeToggle = $('blueModeToggle');

// ============ حالة وذاكرة ============
let dataPro = JSON.parse(localStorage.getItem('product')) || [];
let mood = 'create', tmpIndex = null;
let historyStack = [], redoStack = [];
let categoryChart = null;

// ============ وظائف مساعدة ============
function saveState() {
  historyStack.push(JSON.parse(JSON.stringify(dataPro)));
  if (historyStack.length > 60) historyStack.shift();
  redoStack = [];
}
function setStorage() { localStorage.setItem('product', JSON.stringify(dataPro)); }

// توليد ألوان عشوائية (HSL palette) أو ثابتة
function generateColors(count, singleColor=null) {
  if (singleColor) {
    // for charts that accept array of colors, repeat the color
    return Array.from({length:count}, ()=> singleColor);
  }
  const colors=[];
  for (let i=0;i<count;i++){
    const h = Math.round((i * 360 / Math.max(1,count)) + (Math.random()*12-6));
    colors.push(`hsl(${h},65%,55%)`);
  }
  return colors;
}

// تنزيل صورة للرسم
function downloadCanvasPNG(canvas, filename='chart.png') {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}

// ============ حساب الإجمالي ============
function getTotal() {
  const p = Number(price.value) || 0;
  const t = Number(taxes.value) || 0;
  const a = Number(ads.value) || 0;
  const d = Number(discount.value) || 0;
  const tot = (p + t + a) - d;
  totalEl.innerText = `Total: ${tot}`;
  totalEl.dataset.value = tot;
  totalEl.style.background = p ? '#166534' : '#7a0f0f';
  return tot;
}

// ============ CRUD ============
submit.addEventListener('click', () => {
  if (title.value.trim()==='' || price.value.trim()==='' || category.value.trim()==='') {
    alert('Please fill Title, Price and Category');
    return;
  }

  const newPro = {
    title: title.value.trim(),
    price: Number(price.value) || 0,
    taxes: Number(taxes.value) || 0,
    ads: Number(ads.value) || 0,
    discount: Number(discount.value) || 0,
    total: Number(totalEl.dataset.value) || getTotal(),
    count: parseInt(count.value) || 1,
    category: category.value.trim()
  };

  saveState();

  if (mood === 'create') {
    const qty = Math.max(1, newPro.count);
    for (let i=0;i<qty;i++){ dataPro.push(JSON.parse(JSON.stringify(newPro))); }
  } else {
    dataPro[tmpIndex] = JSON.parse(JSON.stringify(newPro));
    mood='create'; tmpIndex=null; submit.textContent='Create'; count.style.display='block';
  }

  setStorage();
  clearForm();
  refreshAll();
});

// حذف
function deleteData(i) {
  if (!confirm('Delete this product?')) return;
  saveState();
  dataPro.splice(i,1);
  setStorage();
  refreshAll();
}

// تحديث
function updateData(i) {
  const item = dataPro[i];
  title.value = item.title; price.value = item.price; taxes.value=item.taxes;
  ads.value=item.ads; discount.value=item.discount; category.value=item.category;
  getTotal();
  count.style.display='none';
  submit.textContent='Update';
  mood='update'; tmpIndex=i;
  window.scrollTo({top:0,behavior:'smooth'});
}

// مسح الحقول
function clearForm() {
  title.value=''; price.value=''; taxes.value=''; ads.value=''; discount.value='';
  totalEl.innerText='Total: 0'; totalEl.dataset.value=0; count.value=''; category.value='';
  totalEl.style.background='#7a0f0f';
}
clearDataBtn.addEventListener('click', clearForm);

// حذف الكل
deleteAllBtn.addEventListener('click', ()=>{
  if (!confirm('Delete all products?')) return;
  saveState();
  dataPro=[]; localStorage.removeItem('product');
  refreshAll();
});

// ============ عرض الجدول وملء خيارات الفلاتر ============
function buildCategoryOptions() {
  const cats = Array.from(new Set(dataPro.map(p=>p.category).filter(Boolean)));
  // clear old
  filterCategory.innerHTML = `<option value="all">All Categories</option>`;
  chartFilterCategory.innerHTML = `<option value="all">All</option>`;
  cats.forEach(c=>{
    const opt = document.createElement('option'); opt.value=c; opt.textContent=c;
    filterCategory.appendChild(opt);
    const opt2 = opt.cloneNode(true); chartFilterCategory.appendChild(opt2);
  });
}

function showData(filtered = null) {
  const arr = filtered || dataPro;
  tbody.innerHTML = '';
  arr.forEach((p,idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx+1}</td>
      <td>${escapeHtml(p.title)}</td>
      <td>${p.price}</td>
      <td>${p.taxes}</td>
      <td>${p.ads}</td>
      <td>${p.discount}</td>
      <td>${p.total}</td>
      <td>${escapeHtml(p.category)}</td>
      <td><button class="btn-update">Update</button></td>
      <td><button class="btn-delete">Delete</button></td>
    `;
    // attach handlers with correct index in original dataPro
    const origIndex = dataPro.indexOf(p);
    tr.querySelector('.btn-delete').addEventListener('click', ()=> deleteData(origIndex));
    tr.querySelector('.btn-update').addEventListener('click', ()=> updateData(origIndex));
    tbody.appendChild(tr);
  });

  // stats
  const totalProducts = dataPro.length;
  totalProductsSpan.innerText = totalProducts;
  const prices = dataPro.map(d=>d.price);
  const max = prices.length ? Math.max(...prices) : 0;
  const min = prices.length ? Math.min(...prices) : 0;
  const avg = prices.length ? (prices.reduce((a,b)=>a+b,0)/prices.length).toFixed(2) : 0;
  maxPriceStatSpan.innerText = max; minPriceStatSpan.innerText = min; avgPriceSpan.innerText = avg;

  buildCategoryOptions();
}

// helper: escape html
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ============ بحث وفلترة وفرز ============
searchInput.addEventListener('input', ()=> {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) { showData(); return; }
  const filtered = dataPro.filter(p=> p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  showData(filtered);
  renderChart(filtered);
});

filterCategory.addEventListener('change', ()=> {
  const v = filterCategory.value;
  if (v==='all') { showData(); renderChart(); return; }
  const filtered = dataPro.filter(p=>p.category===v);
  showData(filtered);
  renderChart(filtered);
});

applyPriceFilter.addEventListener('click', ()=>{
  const min = Number(minPriceInput.value) || 0;
  const max = Number(maxPriceInput.value) || Infinity;
  const filtered = dataPro.filter(p => p.price >= min && p.price <= max);
  showData(filtered);
  renderChart(filtered);
});

let sortDirection = {};
function sortData(key) {
  const dir = sortDirection[key] === 'asc' ? 'desc' : 'asc';
  sortDirection[key] = dir;
  dataPro.sort((a,b)=>{
    const va = a[key], vb=b[key];
    if (typeof va === 'number' && typeof vb==='number') return dir==='asc' ? va - vb : vb - va;
    return dir==='asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });
  setStorage(); showData(); renderChart();
}

// ============ Undo / Redo ============
undoBtn.addEventListener('click', ()=>{
  if (!historyStack.length) return alert('No actions to undo.');
  redoStack.push(JSON.parse(JSON.stringify(dataPro)));
  dataPro = historyStack.pop();
  setStorage(); showData(); renderChart();
});
redoBtn.addEventListener('click', ()=>{
  if (!redoStack.length) return alert('No actions to redo.');
  historyStack.push(JSON.parse(JSON.stringify(dataPro)));
  dataPro = redoStack.pop();
  setStorage(); showData(); renderChart();
});

// ============ Import / Export ============
exportExcelBtn.addEventListener('click', ()=> {
  if (!dataPro.length) return alert('No data to export');
  const ws = XLSX.utils.json_to_sheet(dataPro);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Products');
  XLSX.writeFile(wb, 'products.xlsx');
});

exportPDFBtn.addEventListener('click', ()=> {
  if (!dataPro.length) return alert('No data to export');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(14); doc.text('Products Report', 14, 16);
  let y = 26;
  dataPro.forEach((p,i)=>{
    const line = `${i+1}. ${p.title} | ${p.category} | Price: ${p.price} | Total: ${p.total}`;
    doc.text(line, 14, y);
    y+=8;
    if (y>280){ doc.addPage(); y=20; }
  });
  doc.save('products.pdf');
});

// import: JSON or CSV or XLSX basic support
importFile.addEventListener('change', (e)=>{
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  const name = file.name.toLowerCase();
  if (name.endsWith('.json')) {
    reader.onload = () => {
      try {
        saveState();
        const arr = JSON.parse(reader.result);
        if (Array.isArray(arr)) { dataPro = arr; setStorage(); refreshAll(); alert('Imported JSON'); }
        else alert('JSON format must be an array');
      } catch(e){ alert('Invalid JSON'); }
    };
    reader.readAsText(file);
  } else if (name.endsWith('.csv') || name.endsWith('.xlsx')) {
    reader.onload = (ev)=>{
      const data = new Uint8Array(ev.target.result);
      const wb = XLSX.read(data, {type:'array'});
      const wsName = wb.SheetNames[0];
      const ws = wb.Sheets[wsName];
      const json = XLSX.utils.sheet_to_json(ws);
      saveState(); dataPro = json.map(r=>normalizeImportedRow(r)); setStorage(); refreshAll(); alert('Imported Sheet');
    };
    reader.readAsArrayBuffer(file);
  } else alert('Unsupported file type');
});

function normalizeImportedRow(r){
  // ensure proper keys
  return {
    title: r.title || r.Title || '',
    category: r.category || r.Category || '',
    price: Number(r.price||r.Price||0),
    taxes: Number(r.taxes||r.Taxes||0),
    ads: Number(r.ads||r.Ads||0),
    discount: Number(r.discount||r.Discount||0),
    total: Number(r.total||r.Total||0),
    count: Number(r.count||r.Count||1)
  };
}

// ============ Chart rendering ============
function renderChart(data = dataPro) {
  // optionally filter by chart filter
  const chartFilter = chartFilterCategory.value || 'all';
  const source = (chartFilter === 'all') ? data : data.filter(d=>d.category===chartFilter);
  if (!source.length) {
    if (categoryChart) { categoryChart.destroy(); categoryChart = null; }
    return;
  }

  // aggregate categories counts for most charts
  const categoryCounts = source.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  const labels = Object.keys(categoryCounts);
  const counts = Object.values(categoryCounts);

  // special handling for bubble & scatter: map price vs discount/taxes
  const chartType = chartTypeSelector.value;
  const ctx = document.getElementById('categoryChart').getContext('2d');
  if (categoryChart) categoryChart.destroy();

  // choose colors
  const colorModeVal = colorMode.value;
  const primary = chartColorPicker.value;
  let background;
  if (colorModeVal === 'single') background = generateColors(labels.length, primary);
  else background = generateColors(labels.length, null);

  // dataset construction per type
  let config;
  if (chartType === 'bubble') {
    // create bubble points from each product (price -> x, total -> y, r -> scaled)
    const bubbleData = source.map(p=>({ x: p.price || 0, y: p.total || 0, r: Math.max(4, Math.min(20, (p.ads||0)+2)) }));
    config = {
      type: 'bubble',
      data: { datasets: [{ label: 'Products (price vs total)', data: bubbleData, backgroundColor: primary, borderColor:'#fff' }]},
      options: { responsive:true, maintainAspectRatio:false }
    };
  } else if (chartType === 'scatter') {
    const scatterData = source.map(p=>({ x: p.price||0, y: p.total||0 }));
    config = {
      type: 'scatter',
      data: { datasets: [{ label:'Price vs Total', data: scatterData, backgroundColor: primary, borderColor:'#fff' }]},
      options: { responsive:true, maintainAspectRatio:false }
    };
  } else {
    // default: dataset by category counts
    const ds = { label:'Products by Category', data: counts, backgroundColor: background, borderColor:'#fff', borderWidth:1 };
    const dataObj = { labels, datasets: [ds] };

    // stacked bar uses stacked scales
    if (chartType === 'stackedBar') {
      config = {
        type: 'bar',
        data: dataObj,
        options: {
          responsive:true, maintainAspectRatio:false,
          scales: { x:{ stacked:true }, y:{ stacked:true, beginAtZero:true } }
        }
      };
    } else {
      config = {
        type: chartType,
        data: dataObj,
        options: { responsive:true, maintainAspectRatio:false }
      };
    }
  }

  categoryChart = new Chart(ctx, config);
}

// refresh populate and chart
function refreshAll() {
  showData();
  renderChart();
  buildCategoryOptions();
}

// chart controls
chartTypeSelector.addEventListener('change', ()=> renderChart());
chartColorPicker.addEventListener('change', ()=> renderChart());
colorMode.addEventListener('change', ()=> renderChart());
chartFilterCategory.addEventListener('change', ()=> renderChart());
refreshChartBtn.addEventListener('click', ()=> renderChart());
downloadChartBtn.addEventListener('click', ()=>{
  const canvas = document.querySelector('#categoryChart');
  downloadCanvasPNG(canvas, 'chart.png');
});

// ============ theme helpers ============
darkModeToggle.addEventListener('click', ()=>{
  document.documentElement.style.setProperty('--bg','#0f1724');
  document.documentElement.style.setProperty('--panel','#0b1220');
});
blueModeToggle.addEventListener('click', ()=>{
  document.documentElement.style.setProperty('--bg','#071227');
  document.documentElement.style.setProperty('--panel','#0b2336');
});
autoThemeBtn.addEventListener('click', ()=>{
  const h = new Date().getHours();
  if (h>=19 || h<7) darkModeToggle.click();
  else blueModeToggle.click();
});

// ============ helpers ============
function refreshUIOptions() {
  // sync filter lists
  buildCategoryOptions();
  // populate chart filter
  const cats = Array.from(new Set(dataPro.map(p=>p.category).filter(Boolean)));
  chartFilterCategory.innerHTML = `<option value="all">All</option>`;
  cats.forEach(c=> { const o=document.createElement('option'); o.value=c; o.text=c; chartFilterCategory.appendChild(o);});
}

// ============ safe init ============
(function init(){
  // ensure totalEl dataset
  totalEl.dataset.value = Number(totalEl.dataset.value) || 0;
  refreshAll();
})();
