let pendingFuncs = [];
const METRICS = {
    val:  { n: 'X (Base)', c: '#38bdf8' },
    half: { n: 'Metade', c: '#fbbf24' },
    sqrt: { n: 'Raiz', c: '#a78bfa' },
    pow:  { n: 'X²', c: '#f87171' },
    isP:  { n: 'Primo', c: '#f472b6' }
};

function toggleMainPanel() {
    document.getElementById('mainControls').classList.toggle('collapsed');
}

function changeLayout(type) {
    const container = document.getElementById('dashboards');
    const btnGrid = document.getElementById('btn-grid');
    const btnList = document.getElementById('btn-list');

    if (type === 'grid') {
        container.className = 'grid-layout';
        btnGrid.classList.add('active');
        btnList.classList.remove('active');
    } else {
        container.className = 'list-layout';
        btnList.classList.add('active');
        btnGrid.classList.remove('active');
    }
}

const filterSelect = document.getElementById('filterSelect');
const selectBtn = filterSelect.querySelector('.select-btn');
const hiddenInput = document.getElementById('filterType');

selectBtn.onclick = (e) => {
    e.stopPropagation();
    filterSelect.classList.toggle('open');
}

filterSelect.querySelectorAll('.option').forEach(opt => {
    opt.onclick = () => {
        const val = opt.dataset.value;
        const text = opt.innerText;
        selectBtn.innerText = text;
        hiddenInput.value = val;
        filterSelect.classList.remove('open');
    }
});

window.onclick = (e) => {
    if (!filterSelect.contains(e.target)) filterSelect.classList.remove('open');
};

function addFunctionToList() {
    const val = document.getElementById('newFunc').value.trim();
    if(!val) return;
    pendingFuncs.push(val);
    renderPending();
    document.getElementById('newFunc').value = '';
}

function renderPending() {
    const container = document.getElementById('pending-functions');
    container.innerHTML = pendingFuncs.map((f, i) => `
        <div class="func-tag">
            f(x) = ${f} 
            <span class="remove-func" onclick="pendingFuncs.splice(${i},1); renderPending()">×</span>
        </div>
    `).join('');
}

function isPrime(n) {
    if (n <= 1) return false;
    for (let i = 2, s = Math.sqrt(n); i <= s; i++) if (n % i === 0) return false;
    return true;
}

function gerarDashboard() {
    const start = parseInt(document.getElementById('start').value);
    const end = parseInt(document.getElementById('end').value);
    const filter = hiddenInput.value;

    let rawNumbers = [];
    for(let i = start; i <= end; i++) rawNumbers.push(i);

    if(filter === 'prime') rawNumbers = rawNumbers.filter(n => isPrime(n));
    else if(filter === 'notPrime') rawNumbers = rawNumbers.filter(n => !isPrime(n));
    else if(filter === 'even') rawNumbers = rawNumbers.filter(n => n % 2 === 0);
    else if(filter === 'odd') rawNumbers = rawNumbers.filter(n => n % 2 !== 0);

    if(rawNumbers.length === 0) return alert("Nenhum dado com este filtro.");

    const id = "d" + Date.now();
    const container = document.getElementById('dashboards');
    const dashDiv = document.createElement('div');
    dashDiv.className = 'dashboard-item';
    dashDiv.id = id;

    const togglesHtml = `
        ${Object.entries(METRICS).map(([key, obj]) => `
            <label class="toggle-label">
                <input type="checkbox" data-key="${key}" onchange="sync('${id}')" ${key==='val'?'checked':''}> ${obj.n}
            </label>
        `).join('')}
        ${pendingFuncs.map((f, i) => `
            <label class="toggle-label" style="border: 1px dashed var(--accent-blue)">
                <input type="checkbox" data-func="${f}" onchange="sync('${id}')" checked> f(x)=${f}
            </label>
        `).join('')}
    `;

    dashDiv.innerHTML = `
        <div class="dashboard-header">
            <strong style="color: var(--accent-blue)">Range: ${start}-${end} | ${filter.toUpperCase()}</strong>
            <button class="del-btn" onclick="document.getElementById('${id}').remove()">Excluir</button>
        </div>
        <div class="chart-toggles">${togglesHtml}</div>
        <div class="canvas-holder"><canvas id="canvas_${id}"></canvas></div>
    `;

    container.prepend(dashDiv);

    const ctx = document.getElementById(`canvas_${id}`).getContext('2d');
    const chart = new Chart(ctx, {
        type: 'line',
        data: { labels: rawNumbers, datasets: [] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
            scales: {
                x: { grid: { color: '#334155' }, ticks: { color: '#64748b' } },
                y: { grid: { color: '#334155' }, ticks: { color: '#64748b' } }
            }
        }
    });

    dashDiv.dataset.nums = JSON.stringify(rawNumbers);
    dashDiv.chartObj = chart;
    sync(id);
}

function sync(dashId) {
    const el = document.getElementById(dashId);
    const chart = el.chartObj;
    const nums = JSON.parse(el.dataset.nums);
    const activeToggles = el.querySelectorAll('input:checked');
    const datasets = [];

    activeToggles.forEach(toggle => {
        if(toggle.dataset.key) {
            const k = toggle.dataset.key;
            datasets.push({
                label: METRICS[k].n,
                data: nums.map(n => {
                    if(k==='val') return n;
                    if(k==='half') return n/2;
                    if(k==='sqrt') return Math.sqrt(n);
                    if(k==='pow') return n*n;
                    if(k==='isP') return isPrime(n) ? 1 : 0;
                }),
                borderColor: METRICS[k].c,
                backgroundColor: 'transparent',
                borderWidth: 2, tension: 0.3
            });
        } else if(toggle.dataset.func) {
            const expr = toggle.dataset.func;
            try {
                const compiled = math.compile(expr);
                datasets.push({
                    label: `f(x)=${expr}`,
                    data: nums.map(n => compiled.evaluate({x: n})),
                    borderColor: '#ffffff',
                    borderDash: [5, 5], borderWidth: 2, tension: 0.1
                });
            } catch(e) { console.error(e); }
        }
    });

    chart.data.datasets = datasets;
    chart.update();
}
