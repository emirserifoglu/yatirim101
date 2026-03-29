document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    const defaultState = {
        ufuk: "Uzun Vade",
        risk: "Dengeli",
        birikim: 3000,
        hedef: "Servet Büyütme",
        portfolio: {
            hisse: 45,
            tahvil: 25,
            altin: 15,
            doviz: 10,
            nakit: 5
        }
    };

    let userState = JSON.parse(localStorage.getItem('yatirim101_state'));
    if (!userState) {
        userState = JSON.parse(JSON.stringify(defaultState));
    }

    // --- DOM Elements ---
    const btnEdit = document.getElementById('editbtnProfile');
    const btnSave = document.getElementById('savebtnProfile');
    
    const profileView = document.getElementById('profileView');
    const profileEdit = document.getElementById('profileEdit');
    const portfolioEditPanel = document.getElementById('portfolioEditPanel');
    const chartViewContainer = document.getElementById('chartViewContainer');

    const viewUfuk = document.getElementById('viewUfuk');
    const viewRisk = document.getElementById('viewRisk');
    const viewBirikim = document.getElementById('viewBirikim');
    const viewHedef = document.getElementById('viewHedef');

    const inputUfuk = document.getElementById('inputUfuk');
    const inputRisk = document.getElementById('inputRisk');
    const inputBirikim = document.getElementById('inputBirikim');
    const inputHedef = document.getElementById('inputHedef');

    const ranges = {
        hisse: document.getElementById('rangeHisse'),
        tahvil: document.getElementById('rangeTahvil'),
        altin: document.getElementById('rangeAltin'),
        doviz: document.getElementById('rangeDoviz'),
        nakit: document.getElementById('rangeNakit')
    };

    const badges = {
        hisse: document.getElementById('valHisse'),
        tahvil: document.getElementById('valTahvil'),
        altin: document.getElementById('valAltin'),
        doviz: document.getElementById('valDoviz'),
        nakit: document.getElementById('valNakit')
    };

    const errBox = document.getElementById('portfolioError');
    const errSum = document.getElementById('portfolioTotalSum');

    // --- Chart Initialization ---
    const ctx = document.getElementById('portfolioChart').getContext('2d');
    const style = getComputedStyle(document.body);
    const colors = [
        style.getPropertyValue('--color-hisse').trim() || '#2ec4b6',
        style.getPropertyValue('--color-tahvil').trim() || '#e76f51',
        style.getPropertyValue('--color-altin').trim() || '#f4a261',
        style.getPropertyValue('--color-doviz').trim() || '#264653',
        style.getPropertyValue('--color-nakit').trim() || '#e9c46a'
    ];

    const generateLabels = (state) => {
        const b = parseInt(state.birikim) || 0;
        return [
            `Hisse Senedi (${Math.round(b * state.portfolio.hisse / 100).toLocaleString('tr-TR')}₺)`,
            `Tahvil/Para P. (${Math.round(b * state.portfolio.tahvil / 100).toLocaleString('tr-TR')}₺)`,
            `Altın (${Math.round(b * state.portfolio.altin / 100).toLocaleString('tr-TR')}₺)`,
            `Döviz/Eurobond (${Math.round(b * state.portfolio.doviz / 100).toLocaleString('tr-TR')}₺)`,
            `Likit/Nakit (${Math.round(b * state.portfolio.nakit / 100).toLocaleString('tr-TR')}₺)`
        ];
    };

    const getChartData = (state) => [
        state.portfolio.hisse,
        state.portfolio.tahvil,
        state.portfolio.altin,
        state.portfolio.doviz,
        state.portfolio.nakit
    ];

    const chartConfig = {
        type: 'doughnut',
        data: {
            labels: generateLabels(userState),
            datasets: [{
                data: getChartData(userState),
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#f8fafc', font: { family: "'Inter', sans-serif", size: 11 }, padding: 15, usePointStyle: true, pointStyle: 'circle' }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', titleColor: '#fff', bodyColor: '#fff', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 12,
                    callbacks: {
                        label: function(context) { return ' ' + context.label.split(' ')[0] + ': %' + context.parsed; }
                    }
                }
            },
            animation: { animateScale: true, animateRotate: true, duration: 800, easing: 'easeOutQuart' }
        }
    };
    
    let chartInstance = new Chart(ctx, chartConfig);

    // --- UI Update Helpers ---
    const updateUIFromState = () => {
        // Update View Mode texts
        viewUfuk.innerText = userState.ufuk;
        viewRisk.innerText = userState.risk;
        viewBirikim.innerText = parseInt(userState.birikim).toLocaleString('tr-TR') + " ₺";
        viewHedef.innerText = userState.hedef;

        // Update Edit Mode inputs
        inputUfuk.value = userState.ufuk;
        inputRisk.value = userState.risk;
        inputBirikim.value = userState.birikim;
        inputHedef.value = userState.hedef;

        // Update Sliders and Badges
        for (const key in ranges) {
            ranges[key].value = userState.portfolio[key];
            badges[key].innerText = "%" + userState.portfolio[key];
        }

        // Update Chart
        chartInstance.data.labels = generateLabels(userState);
        chartInstance.data.datasets[0].data = getChartData(userState);
        chartInstance.update();
    };

    // Initial Render
    updateUIFromState();

    // --- Event Listeners ---
    let isEditing = false;

    btnEdit.addEventListener('click', () => {
        isEditing = true;
        profileView.classList.add('hidden');
        profileEdit.classList.remove('hidden');
        portfolioEditPanel.classList.remove('hidden');
        chartViewContainer.style.height = "200px"; // Make chart slightly smaller during edit
        
        btnEdit.classList.add('hidden');
        btnSave.classList.remove('hidden');
        
        validatePortfolioSum();
    });

    const closeEditMode = () => {
        isEditing = false;
        profileView.classList.remove('hidden');
        profileEdit.classList.add('hidden');
        portfolioEditPanel.classList.add('hidden');
        chartViewContainer.style.height = "250px";

        btnEdit.classList.remove('hidden');
        btnSave.classList.add('hidden');
        errBox.classList.add('hidden');
    };

    const validatePortfolioSum = () => {
        let sum = 0;
        for (const key in ranges) {
            sum += parseInt(ranges[key].value);
            badges[key].innerText = "%" + ranges[key].value; // Update badge while sliding
        }
        
        errSum.innerText = "%" + sum;
        
        if (sum !== 100) {
            errBox.classList.remove('hidden');
            btnSave.disabled = true;
            return false;
        } else {
            errBox.classList.add('hidden');
            btnSave.disabled = false;
            return true;
        }
    };

    // Listen to range sliders to live-validate and live-update chart
    for (const key in ranges) {
        ranges[key].addEventListener('input', () => {
            const isValid = validatePortfolioSum();
            
            // Generate a temporary state to preview on chart
            let tempState = JSON.parse(JSON.stringify(userState));
            tempState.birikim = inputBirikim.value;
            for (const k in ranges) {
                tempState.portfolio[k] = parseInt(ranges[k].value);
            }
            
            chartInstance.data.labels = generateLabels(tempState);
            chartInstance.data.datasets[0].data = getChartData(tempState);
            chartInstance.update('none'); // Update without animation for smooth sliding
        });
    }

    // Input Birikim shouldn't trigger chart slider animation, but updates labels
    inputBirikim.addEventListener('input', () => {
        let tempState = JSON.parse(JSON.stringify(userState));
        tempState.birikim = inputBirikim.value;
        for (const k in ranges) {
            tempState.portfolio[k] = parseInt(ranges[k].value);
        }
        chartInstance.data.labels = generateLabels(tempState);
        chartInstance.update('none');
    });

    btnSave.addEventListener('click', () => {
        if (!validatePortfolioSum()) return;

        // Save to state
        userState.ufuk = inputUfuk.value;
        userState.risk = inputRisk.value;
        userState.birikim = parseInt(inputBirikim.value);
        userState.hedef = inputHedef.value;

        for (const key in ranges) {
            userState.portfolio[key] = parseInt(ranges[key].value);
        }

        // Persist to local storage
        localStorage.setItem('yatirim101_state', JSON.stringify(userState));

        // Update UI View and close
        updateUIFromState();
        closeEditMode();
    });
});
