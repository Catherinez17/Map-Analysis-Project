/**
 * Detail Page Main Logic
 */

// 全局变量
let viewerManager = null;
let sliderComparison = null;
let currentTileData = null;
let tilesData = null;

// Layer name mapping
const layerNames = {
    'original': 'Original',
    'prediction': 'Prediction',
    'groundtruth': 'Ground Truth',
    'shadow': 'Shadow Mask',
    'difference': 'Difference',
    'shadowdiff_total': 'Total Diff',
    'shadowdiff_shadow': 'Shadow Diff',
    'shadowdiff_nonshadow': 'Non-Shadow Diff',
    'fpfn_fn': 'FN (Miss)',
    'fpfn_fp': 'FP (False)'
};

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // 获取URL参数
        const urlParams = new URLSearchParams(window.location.search);
        const tileId = urlParams.get('tile');
        
        if (!tileId) {
            showError('No Tile ID specified');
            return;
        }
        
        // 加载tiles数据
        const response = await fetch('data/tiles.json');
        if (!response.ok) {
            throw new Error('Failed to load tiles.json');
        }
        tilesData = await response.json();
        
        // 查找指定的tile
        currentTileData = tilesData.tiles.find(t => t.id === tileId);
        
        if (!currentTileData) {
            showError(`Tile not found: ${tileId}`);
            return;
        }
        
        console.log('Loaded tile data:', currentTileData);
        
        // 更新页面标题
        updateHeader(currentTileData);
        
        // 初始化ViewerManager
        viewerManager = new ViewerManager();
        
        // 初始化SliderComparison
        sliderComparison = new SliderComparison('slider-comparison');
        
        // 初始化各个viewer
        initializeViewers();
        
        // 设置事件监听
        setupEventListeners();
        
        // 更新统计数据
        updateStatistics(currentTileData);
        
        // 渲染图表
        renderCharts(currentTileData);
        
        // 设置初始视图模式
        updateViewMode('single');
        
        console.log('Detail page initialized successfully');
        
    } catch (error) {
        console.error('Error initializing detail page:', error);
        showError('Failed to load data');
    }
});

/**
 * 更新页面头部
 */
function updateHeader(tile) {
    const title = document.getElementById('detail-title');
    const subtitle = document.getElementById('detail-subtitle');
    
    if (title) {
        title.textContent = `Tile ${tile.id} Analysis`;
    }
    if (subtitle) {
        subtitle.textContent = `Row ${tile.row + 1}, Col ${tile.col + 1}`;
    }
}

/**
 * 初始化图像查看器
 */
function initializeViewers() {
    const basePath = 'data/';
    
    // 添加各个viewer
    viewerManager.addViewer('original', 'canvas-original', basePath + currentTileData.images.original);
    viewerManager.addViewer('prediction', 'canvas-prediction', basePath + currentTileData.images.prediction);
    viewerManager.addViewer('groundtruth', 'canvas-groundtruth', basePath + currentTileData.images.groundtruth);
    viewerManager.addViewer('difference', 'canvas-difference', basePath + currentTileData.images.difference);
    viewerManager.addViewer('shadow', 'canvas-shadow', basePath + currentTileData.images.shadow);
    viewerManager.addViewer('fpfn', 'canvas-fpfn', basePath + currentTileData.images.fpfn_fp);
    
    // 设置叠加层
    const viewers = ['original', 'prediction', 'groundtruth'];
    viewers.forEach(name => {
        const viewer = viewerManager.getViewer(name);
        if (viewer) {
            viewer.setOverlayImage('prediction', basePath + currentTileData.images.prediction);
            viewer.setOverlayImage('shadow', basePath + currentTileData.images.shadow);
            viewer.setOverlayImage('difference', basePath + currentTileData.images.difference);
            viewer.setOverlayImage('shadowdiff_shadow', basePath + currentTileData.images.shadowdiff_shadow);
            viewer.setOverlayImage('shadowdiff_nonshadow', basePath + currentTileData.images.shadowdiff_nonshadow);
            viewer.setOverlayImage('fp', basePath + currentTileData.images.fpfn_fp);
            viewer.setOverlayImage('fn', basePath + currentTileData.images.fpfn_fn);
        }
    });
}

/**
 * 设置事件监听
 */
function setupEventListeners() {
    // 视图模式切换
    const viewMode = document.getElementById('view-mode');
    if (viewMode) {
        viewMode.addEventListener('change', (e) => {
            updateViewMode(e.target.value);
        });
    }
    
    // 图层选择
    const layerSelect = document.getElementById('layer-select');
    if (layerSelect) {
        layerSelect.addEventListener('change', (e) => {
            updateActiveLayer(e.target.value);
        });
    }
    
    // 叠加层控制
    const predictionOverlay = document.getElementById('show-prediction-overlay');
    if (predictionOverlay) {
        predictionOverlay.addEventListener('change', (e) => {
            toggleOverlay('prediction', e.target.checked);
        });
    }

    const shadowOverlay = document.getElementById('show-shadow-overlay');
    if (shadowOverlay) {
        shadowOverlay.addEventListener('change', (e) => {
            toggleOverlay('shadow', e.target.checked);
        });
    }
    
    const differenceOverlay = document.getElementById('show-difference-overlay');
    if (differenceOverlay) {
        differenceOverlay.addEventListener('change', (e) => {
            toggleOverlay('difference', e.target.checked);
        });
    }
    
    const shadowdiffShadowOverlay = document.getElementById('show-shadowdiff-shadow-overlay');
    if (shadowdiffShadowOverlay) {
        shadowdiffShadowOverlay.addEventListener('change', (e) => {
            toggleOverlay('shadowdiff_shadow', e.target.checked);
        });
    }
    
    const shadowdiffNonshadowOverlay = document.getElementById('show-shadowdiff-nonshadow-overlay');
    if (shadowdiffNonshadowOverlay) {
        shadowdiffNonshadowOverlay.addEventListener('change', (e) => {
            toggleOverlay('shadowdiff_nonshadow', e.target.checked);
        });
    }

    const fpOverlay = document.getElementById('show-fp-overlay');
    if (fpOverlay) {
        fpOverlay.addEventListener('change', (e) => {
            toggleOverlay('fp', e.target.checked);
        });
    }

    const fnOverlay = document.getElementById('show-fn-overlay');
    if (fnOverlay) {
        fnOverlay.addEventListener('change', (e) => {
            toggleOverlay('fn', e.target.checked);
        });
    }

    // 滑块对比图层选择
    const sliderLeft = document.getElementById('slider-left');
    if (sliderLeft) {
        sliderLeft.addEventListener('change', () => updateSliderImages());
    }
    
    const sliderRight = document.getElementById('slider-right');
    if (sliderRight) {
        sliderRight.addEventListener('change', () => updateSliderImages());
    }
    
    // 缩放控制
    const zoomInBtn = document.getElementById('zoom-in-btn');
    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => handleZoom('in'));
    }
    
    const zoomOutBtn = document.getElementById('zoom-out-btn');
    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => handleZoom('out'));
    }
    
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => handleZoom('reset'));
    }
}

/**
 * 更新视图模式
 */
function updateViewMode(mode) {
    const imageGrid = document.getElementById('image-grid');
    const layerControls = document.getElementById('layer-controls');
    const overlayControls = document.getElementById('overlay-controls');
    const sliderControls = document.getElementById('slider-controls');
    const imageContainers = document.querySelectorAll('.image-container');
    
    switch (mode) {
        case 'single':
            imageGrid.style.display = 'grid';
            imageGrid.classList.add('single-view');
            layerControls.style.display = 'flex';
            overlayControls.style.display = 'flex';
            sliderControls.style.display = 'none';
            if (sliderComparison) sliderComparison.hide();
            
            // 只显示当前选中的图层
            const activeLayer = document.getElementById('layer-select').value;
            updateActiveLayer(activeLayer);
            break;
            
        case 'slider':
            imageGrid.style.display = 'none';
            layerControls.style.display = 'none';
            overlayControls.style.display = 'none';
            sliderControls.style.display = 'flex';
            if (sliderComparison) {
                sliderComparison.show();
                updateSliderImages();
            }
            break;
            
        case 'comparison':
            imageGrid.style.display = 'grid';
            imageGrid.classList.remove('single-view');
            layerControls.style.display = 'none';
            overlayControls.style.display = 'none';
            sliderControls.style.display = 'none';
            if (sliderComparison) sliderComparison.hide();
            
            // 显示所有容器
            imageContainers.forEach(container => {
                container.style.display = 'block';
            });
            break;
    }
    
    // 重置所有viewer视图
    viewerManager.resetAll();
}

/**
 * 更新当前活动图层
 */
function updateActiveLayer(layer) {
    const imageContainers = document.querySelectorAll('.image-container');
    const basePath = 'data/';
    
    // 在单视图模式下，显示对应的容器
    const viewMode = document.getElementById('view-mode').value;
    if (viewMode === 'single') {
        imageContainers.forEach(container => {
            const containerLayer = container.dataset.layer;
            if (containerLayer === layer || 
                (layer.startsWith('shadowdiff') && containerLayer === 'difference') ||
                (layer.startsWith('fpfn') && containerLayer === 'fpfn')) {
                container.style.display = 'block';
                
                // 更新图片
                const viewer = viewerManager.getViewer(containerLayer);
                if (viewer) {
                    let imagePath = currentTileData.images[layer];
                    if (imagePath) {
                        viewer.loadImage(basePath + imagePath);
                    }
                }
            } else {
                container.style.display = 'none';
            }
        });
    }
}

/**
 * 切换叠加层
 */
function toggleOverlay(type, show) {
    const activeLayer = document.getElementById('layer-select').value;
    const viewer = viewerManager.getViewer(activeLayer);
    
    if (viewer) {
        viewer.toggleOverlay(type, show);
    }
}

/**
 * 处理缩放
 */
function handleZoom(action) {
    const currentMode = document.getElementById('view-mode').value;
    
    if (currentMode === 'slider' && sliderComparison) {
        switch (action) {
            case 'in':
                sliderComparison.zoomIn();
                break;
            case 'out':
                sliderComparison.zoomOut();
                break;
            case 'reset':
                sliderComparison.resetView();
                break;
        }
    } else {
        switch (action) {
            case 'in':
                const firstViewer = viewerManager.getViewer('original');
                if (firstViewer) firstViewer.zoomIn();
                break;
            case 'out':
                const viewer = viewerManager.getViewer('original');
                if (viewer) viewer.zoomOut();
                break;
            case 'reset':
                viewerManager.resetAll();
                break;
        }
    }
}

/**
 * 更新滑块对比图像
 */
function updateSliderImages() {
    if (!sliderComparison || !currentTileData) return;
    
    const basePath = 'data/';
    const leftLayer = document.getElementById('slider-left').value;
    const rightLayer = document.getElementById('slider-right').value;
    
    // 获取图像路径
    const leftImagePath = currentTileData.images[leftLayer];
    const rightImagePath = currentTileData.images[rightLayer];
    
    if (leftImagePath) {
        sliderComparison.loadLeftImage(basePath + leftImagePath);
    }
    if (rightImagePath) {
        sliderComparison.loadRightImage(basePath + rightImagePath);
    }
    
    // 更新标签
    const leftLabel = layerNames[leftLayer] || leftLayer;
    const rightLabel = layerNames[rightLayer] || rightLayer;
    sliderComparison.updateLabels(leftLabel, rightLabel);
    
    // 更新标题
    const sliderTitle = document.getElementById('slider-title');
    if (sliderTitle) {
        sliderTitle.textContent = `${leftLabel} vs ${rightLabel}`;
    }
}

/**
 * 更新统计数据
 */
function updateStatistics(tile) {
    const m = tile.metrics;
    
    // 基础指标
    updateStatElement('detail-f1', (m.f1_score * 100).toFixed(1) + '%');
    updateStatElement('detail-precision', (m.precision * 100).toFixed(1) + '%');
    updateStatElement('detail-recall', (m.recall * 100).toFixed(1) + '%');
    
    // 阴影分析
    updateStatElement('detail-shadow-coverage', (m.shadow_coverage * 100).toFixed(1) + '%');
    updateStatElement('detail-shadow-precision', (m.shadow_precision * 100).toFixed(1) + '%');
    updateStatElement('detail-nonshadow-precision', (m.non_shadow_precision * 100).toFixed(1) + '%');
    
    const precisionDrop = (m.non_shadow_precision - m.shadow_precision) * 100;
    updateStatElement('detail-precision-drop', precisionDrop.toFixed(1) + '%');
    
    // 错误分析
    updateStatElement('detail-fp-ratio', (m.fp_ratio * 100).toFixed(2) + '%');
    updateStatElement('detail-fn-ratio', (m.fn_ratio * 100).toFixed(2) + '%');
    updateStatElement('detail-shadow-fp', (m.shadow_fp_ratio * 100).toFixed(2) + '%');
    updateStatElement('detail-shadow-fn', (m.shadow_fn_ratio * 100).toFixed(2) + '%');
    updateStatElement('detail-nonshadow-fp', (m.non_shadow_fp_ratio * 100).toFixed(2) + '%');
    updateStatElement('detail-nonshadow-fn', (m.non_shadow_fn_ratio * 100).toFixed(2) + '%');
    
    // 像素统计
    updateStatElement('detail-fp-count', m.fp_count.toLocaleString());
    updateStatElement('detail-fn-count', m.fn_count.toLocaleString());
    updateStatElement('detail-total-pixels', m.total_pixels.toLocaleString());
}

function updateStatElement(id, value) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = value;
    }
}

/**
 * 渲染图表
 */
function renderCharts(tile) {
    const m = tile.metrics;
    
    // Precision对比图
    renderPrecisionChart('#detail-precision-chart', [
        { label: 'Shadow', value: m.shadow_precision * 100, color: '#6c757d' },
        { label: 'Non-Shadow', value: m.non_shadow_precision * 100, color: '#28a745' }
    ]);
    
    // FP/FN分布图
    renderFpFnChart('#detail-fpfn-chart', [
        { label: 'Shadow FP', value: m.shadow_fp_ratio * 100, color: '#FF6B6B' },
        { label: 'Shadow FN', value: m.shadow_fn_ratio * 100, color: '#4ECB71' },
        { label: 'Non-Shadow FP', value: m.non_shadow_fp_ratio * 100, color: '#FF0000' },
        { label: 'Non-Shadow FN', value: m.non_shadow_fn_ratio * 100, color: '#00FF00' }
    ]);
}

function renderPrecisionChart(containerId, data) {
    const container = d3.select(containerId);
    container.selectAll('*').remove();
    
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const width = container.node().clientWidth - margin.left - margin.right;
    const height = 180 - margin.top - margin.bottom;
    
    const svg = container
        .attr('width', width + margin.left + margin.right)
        .attr('height', height + margin.top + margin.bottom)
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);
    
    const x = d3.scaleBand()
        .domain(data.map(d => d.label))
        .range([0, width])
        .padding(0.4);
    
    const y = d3.scaleLinear()
        .domain([80, 100])
        .range([height, 0]);
    
    svg.append('g')
        .attr('class', 'chart-axis')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(x));
    
    svg.append('g')
        .attr('class', 'chart-axis')
        .call(d3.axisLeft(y).ticks(5).tickFormat(d => d + '%'));
    
    svg.selectAll('rect')
        .data(data)
        .enter()
        .append('rect')
        .attr('x', d => x(d.label))
        .attr('y', d => y(d.value))
        .attr('width', x.bandwidth())
        .attr('height', d => height - y(d.value))
        .attr('fill', d => d.color)
        .attr('rx', 4);
    
    svg.selectAll('text.value')
        .data(data)
        .enter()
        .append('text')
        .attr('class', 'chart-label')
        .attr('x', d => x(d.label) + x.bandwidth() / 2)
        .attr('y', d => y(d.value) - 5)
        .attr('text-anchor', 'middle')
        .text(d => d.value.toFixed(1) + '%');
}

function renderFpFnChart(containerId, data) {
    const container = d3.select(containerId);
    container.selectAll('*').remove();
    
    const margin = { top: 20, right: 20, bottom: 50, left: 50 };
    const width = container.node().clientWidth - margin.left - margin.right;
    const height = 180 - margin.top - margin.bottom;
    
    const svg = container
        .attr('width', width + margin.left + margin.right)
        .attr('height', height + margin.top + margin.bottom)
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);
    
    const x = d3.scaleBand()
        .domain(data.map(d => d.label))
        .range([0, width])
        .padding(0.2);
    
    const maxVal = Math.max(...data.map(d => d.value)) * 1.2;
    
    const y = d3.scaleLinear()
        .domain([0, maxVal])
        .range([height, 0]);
    
    svg.append('g')
        .attr('class', 'chart-axis')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(x))
        .selectAll('text')
        .attr('font-size', '8px')
        .attr('transform', 'rotate(-25)')
        .attr('text-anchor', 'end');
    
    svg.append('g')
        .attr('class', 'chart-axis')
        .call(d3.axisLeft(y).ticks(5).tickFormat(d => d.toFixed(1) + '%'));
    
    svg.selectAll('rect')
        .data(data)
        .enter()
        .append('rect')
        .attr('x', d => x(d.label))
        .attr('y', d => y(d.value))
        .attr('width', x.bandwidth())
        .attr('height', d => height - y(d.value))
        .attr('fill', d => d.color)
        .attr('rx', 3);
    
    svg.selectAll('text.value')
        .data(data)
        .enter()
        .append('text')
        .attr('class', 'chart-label')
        .attr('x', d => x(d.label) + x.bandwidth() / 2)
        .attr('y', d => y(d.value) - 3)
        .attr('text-anchor', 'middle')
        .attr('font-size', '9px')
        .text(d => d.value.toFixed(2) + '%');
}

/**
 * 显示错误信息
 */
function showError(message) {
    const container = document.querySelector('.detail-content');
    if (container) {
        container.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; 
                        height: 400px; color: #e94560; grid-column: span 2;">
                <div style="text-align: center;">
                    <p style="font-size: 2em; margin-bottom: 10px;">⚠️</p>
                    <p style="font-size: 1.2em;">${message}</p>
                    <a href="index.html" style="color: #e94560; margin-top: 20px; display: inline-block;">
                        ← 返回 Dashboard
                    </a>
                </div>
            </div>
        `;
    }
}
