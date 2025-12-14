/**
 * Main - Dashboard 主逻辑
 */

// 全局变量
let gridMap = null;
let charts = null;
let tilesData = null;

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // 加载tiles数据
        const response = await fetch('data/tiles.json');
        if (!response.ok) {
            throw new Error('Failed to load tiles.json');
        }
        tilesData = await response.json();
        
        console.log('Tiles data loaded:', tilesData.tiles.length, 'tiles');
        
        // 初始化GridMap
        gridMap = new GridMap('grid-map-canvas', tilesData);
        
        // 初始化Charts
        charts = new Charts(tilesData);
        charts.renderAllCharts();
        
        // 设置事件监听
        setupEventListeners();
        
        // 设置GridMap回调
        setupGridMapCallbacks();
        
        console.log('Dashboard initialized successfully');
        
    } catch (error) {
        console.error('Error initializing dashboard:', error);
        showError('Failed to load data. Please check if tiles.json exists');
    }
});

/**
 * 设置事件监听器
 */
function setupEventListeners() {
    // 图层切换
    const layerSelect = document.getElementById('layer-select');
    if (layerSelect) {
        layerSelect.addEventListener('change', (e) => {
            gridMap.setLayer(e.target.value);
        });
    }
    
    // 叠加层控制
    const overlayPrediction = document.getElementById('overlay-prediction');
    if (overlayPrediction) {
        overlayPrediction.addEventListener('change', (e) => {
            gridMap.setOverlay('prediction', e.target.checked);
        });
    }

    const overlayShadow = document.getElementById('overlay-shadow');
    if (overlayShadow) {
        overlayShadow.addEventListener('change', (e) => {
            gridMap.setOverlay('shadow', e.target.checked);
        });
    }
    
    const overlayDifference = document.getElementById('overlay-difference');
    if (overlayDifference) {
        overlayDifference.addEventListener('change', (e) => {
            gridMap.setOverlay('difference', e.target.checked);
        });
    }

    // 阴影区差异叠加
    const overlayShadowdiffShadow = document.getElementById('overlay-shadowdiff-shadow');
    if (overlayShadowdiffShadow) {
        overlayShadowdiffShadow.addEventListener('change', (e) => {
            gridMap.setOverlay('shadowdiff_shadow', e.target.checked);
        });
    }
    
    // 非阴影区差异叠加
    const overlayShadowdiffNonshadow = document.getElementById('overlay-shadowdiff-nonshadow');
    if (overlayShadowdiffNonshadow) {
        overlayShadowdiffNonshadow.addEventListener('change', (e) => {
            gridMap.setOverlay('shadowdiff_nonshadow', e.target.checked);
        });
    }

    // FP叠加
    const overlayFp = document.getElementById('overlay-fp');
    if (overlayFp) {
        overlayFp.addEventListener('change', (e) => {
            gridMap.setOverlay('fp', e.target.checked);
        });
    }

    // FN叠加
    const overlayFn = document.getElementById('overlay-fn');
    if (overlayFn) {
        overlayFn.addEventListener('change', (e) => {
            gridMap.setOverlay('fn', e.target.checked);
        });
    }

    // 透明度控制
    const opacitySlider = document.getElementById('overlay-opacity');
    const opacityValue = document.getElementById('opacity-value');
    if (opacitySlider && opacityValue) {
        opacitySlider.addEventListener('input', (e) => {
            const value = e.target.value;
            opacityValue.textContent = value + '%';
            gridMap.setOverlayOpacity(value / 100);
        });
    }
    
    // 热力图指标
    const heatmapMetric = document.getElementById('heatmap-metric');
    if (heatmapMetric) {
        heatmapMetric.addEventListener('change', (e) => {
            gridMap.setHeatmapMetric(e.target.value);
        });
    }
    
    // 缩放控制
    const zoomInBtn = document.getElementById('zoom-in-btn');
    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => gridMap.zoomIn());
    }
    
    const zoomOutBtn = document.getElementById('zoom-out-btn');
    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => gridMap.zoomOut());
    }
    
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => gridMap.resetView());
    }
    
    // 查看详情按钮
    const viewDetailBtn = document.getElementById('view-detail-btn');
    if (viewDetailBtn) {
        viewDetailBtn.addEventListener('click', () => {
            const tile = gridMap.getSelectedTile();
            if (tile) {
                window.location.href = `detail.html?tile=${tile.id}`;
            }
        });
    }
}

/**
 * 设置GridMap回调
 */
function setupGridMapCallbacks() {
    // 小图悬停回调
    gridMap.onTileHover = (tile, mouseX, mouseY) => {
        updateTooltip(tile, mouseX, mouseY);
    };
}

/**
 * 更新工具提示
 */
function updateTooltip(tile, mouseX, mouseY) {
    const tooltip = document.getElementById('grid-tooltip');
    if (!tooltip) return;
    
    if (!tile) {
        tooltip.classList.add('hidden');
        return;
    }
    
    const m = tile.metrics;
    
    tooltip.innerHTML = `
        <div class="tooltip-title">Tile (${tile.row + 1}, ${tile.col + 1})</div>
        <div class="tooltip-row">
            <span class="tooltip-label">F1 Score:</span>
            <span class="tooltip-value">${(m.f1_score * 100).toFixed(1)}%</span>
        </div>
        <div class="tooltip-row">
            <span class="tooltip-label">Precision:</span>
            <span class="tooltip-value">${(m.precision * 100).toFixed(1)}%</span>
        </div>
        <div class="tooltip-row">
            <span class="tooltip-label">Shadow Coverage:</span>
            <span class="tooltip-value">${(m.shadow_coverage * 100).toFixed(1)}%</span>
        </div>
        <div class="tooltip-row">
            <span class="tooltip-label">FP Ratio:</span>
            <span class="tooltip-value" style="color: #FF6B6B;">${(m.fp_ratio * 100).toFixed(2)}%</span>
        </div>
        <div class="tooltip-row">
            <span class="tooltip-label">FN Ratio:</span>
            <span class="tooltip-value" style="color: #4ECB71;">${(m.fn_ratio * 100).toFixed(2)}%</span>
        </div>
    `;
    
    // 定位tooltip
    const container = document.querySelector('.grid-map-container');
    const containerRect = container.getBoundingClientRect();
    
    let left = mouseX + 15;
    let top = mouseY + 15;
    
    // 防止超出边界
    const tooltipRect = tooltip.getBoundingClientRect();
    if (left + 200 > containerRect.width) {
        left = mouseX - 200;
    }
    if (top + 150 > containerRect.height) {
        top = mouseY - 150;
    }
    
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
    tooltip.classList.remove('hidden');
}

/**
 * 显示错误信息
 */
function showError(message) {
    const container = document.querySelector('.grid-map-container');
    if (container) {
        container.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #e94560;">
                <div style="text-align: center;">
                    <p style="font-size: 1.5em; margin-bottom: 10px;">⚠️</p>
                    <p>${message}</p>
                </div>
            </div>
        `;
    }
}
