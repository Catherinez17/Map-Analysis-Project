/**
 * GridMap - 6列×8行网格地图渲染和交互模块
 */
class GridMap {
    constructor(canvasId, tilesData) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error('Canvas element not found:', canvasId);
            return;
        }
        
        this.ctx = this.canvas.getContext('2d');
        this.container = this.canvas.parentElement;
        this.tilesData = tilesData;
        
        // Grid configuration - 交换行列：实际显示为6列8行
        this.gridRows = tilesData.grid.cols; // 8行
        this.gridCols = tilesData.grid.rows; // 6列
        this.tileSize = 256; // 每个小图的原始尺寸（像素）
        
        // View state
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        
        // Selection state
        this.selectedTileId = null;
        this.hoveredTileId = null;
        
        // Layer state
        this.currentLayer = 'original';
        this.overlays = {
            prediction: false,
            shadow: false,
            difference: false,
            fpfn: false,
            shadowdiff_shadow: false,
            shadowdiff_nonshadow: false,
            fp: false,
            fn: false
        };
        this.overlayOpacity = 0.9;
        
        // Heatmap state
        this.heatmapMetric = 'none';
        
        // Image cache
        this.imageCache = {};
        this.loadingImages = new Set();
        
        // Callbacks
        this.onTileSelect = null;
        this.onTileHover = null;
        
        this.init();
    }
    
    init() {
        this.setupCanvas();
        this.addEventListeners();
        this.loadAllImages();
    }
    
    setupCanvas() {
        const rect = this.container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        // Calculate initial scale to fit grid
        const gridWidth = this.gridCols * this.tileSize;
        const gridHeight = this.gridRows * this.tileSize;
        const scaleX = (this.canvas.width - 5) / gridWidth;
        const scaleY = (this.canvas.height - 40) / gridHeight;
        this.scale = Math.min(scaleX, scaleY);

        // Center the grid
        this.offsetX = (this.canvas.width - gridWidth * this.scale) / 2;
        this.offsetY = (this.canvas.height - gridHeight * this.scale) / 2;
    }
    
    addEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.handleMouseUp());
        this.canvas.addEventListener('mouseleave', () => this.handleMouseLeave());
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        
        // Wheel zoom
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.handleWheel(e);
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.draw();
        });
    }
    
    handleMouseDown(e) {
        this.isDragging = true;
        const rect = this.canvas.getBoundingClientRect();
        this.dragStartX = e.clientX - rect.left - this.offsetX;
        this.dragStartY = e.clientY - rect.top - this.offsetY;
        this.canvas.style.cursor = 'grabbing';
    }
    
    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        if (this.isDragging) {
            this.offsetX = mouseX - this.dragStartX;
            this.offsetY = mouseY - this.dragStartY;
            this.draw();
        } else {
            // Check hover
            const tile = this.getTileAtPosition(mouseX, mouseY);
            const newHoveredId = tile ? tile.id : null;
            
            if (newHoveredId !== this.hoveredTileId) {
                this.hoveredTileId = newHoveredId;
                this.draw();
                
                if (this.onTileHover) {
                    this.onTileHover(tile, mouseX, mouseY);
                }
            }
        }
    }
    
    handleMouseUp() {
        this.isDragging = false;
        this.canvas.style.cursor = 'move';
    }
    
    handleMouseLeave() {
        this.isDragging = false;
        this.hoveredTileId = null;
        this.canvas.style.cursor = 'move';
        this.draw();
        
        if (this.onTileHover) {
            this.onTileHover(null);
        }
    }
    
    handleClick(e) {
        if (this.isDragging) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const tile = this.getTileAtPosition(mouseX, mouseY);
        
        if (tile) {
            // 直接跳转到详情页
            window.location.href = `detail.html?tile=${tile.id}`;
        }
    }
    
    handleWheel(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const oldScale = this.scale;
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        this.scale *= delta;
        this.scale = Math.max(0.2, Math.min(3, this.scale));
        
        // Zoom towards mouse position
        const scaleFactor = this.scale / oldScale;
        this.offsetX = mouseX - (mouseX - this.offsetX) * scaleFactor;
        this.offsetY = mouseY - (mouseY - this.offsetY) * scaleFactor;
        
        this.draw();
        this.updateZoomDisplay();
    }
    
    getTileAtPosition(mouseX, mouseY) {
        for (const tile of this.tilesData.tiles) {
            // 交换 row/col：文件名格式是 {col}_{row}_{seq}.png
            const x = this.offsetX + tile.row * this.tileSize * this.scale;
            const y = this.offsetY + tile.col * this.tileSize * this.scale;
            const size = this.tileSize * this.scale;
            
            if (mouseX >= x && mouseX < x + size && mouseY >= y && mouseY < y + size) {
                return tile;
            }
        }
        return null;
    }
    
    loadAllImages() {
        // 预加载所有图层的图片
        const layers = ['original', 'prediction', 'groundtruth', 'shadow', 'difference',
                       'shadowdiff_total', 'shadowdiff_shadow', 'shadowdiff_nonshadow',
                       'fpfn_fn', 'fpfn_fp'];
        
        for (const tile of this.tilesData.tiles) {
            for (const layer of layers) {
                const imagePath = tile.images[layer];
                if (imagePath && !this.imageCache[imagePath] && !this.loadingImages.has(imagePath)) {
                    this.loadImage(imagePath);
                }
            }
        }
    }
    
    loadImage(path) {
        if (this.imageCache[path] || this.loadingImages.has(path)) return;
        
        this.loadingImages.add(path);
        const img = new Image();
        img.onload = () => {
            this.imageCache[path] = img;
            this.loadingImages.delete(path);
            this.draw();
        };
        img.onerror = () => {
            console.warn('Failed to load image:', path);
            this.loadingImages.delete(path);
        };
        img.src = 'data/' + path;
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw each tile
        for (const tile of this.tilesData.tiles) {
            this.drawTile(tile);
        }
        
        // Draw grid lines
        this.drawGridLines();
        
        // Draw selection highlight
        if (this.selectedTileId) {
            const tile = this.tilesData.tiles.find(t => t.id === this.selectedTileId);
            if (tile) {
                this.drawTileHighlight(tile, true);
            }
        }
        
        // Draw hover highlight
        if (this.hoveredTileId && this.hoveredTileId !== this.selectedTileId) {
            const tile = this.tilesData.tiles.find(t => t.id === this.hoveredTileId);
            if (tile) {
                this.drawTileHighlight(tile, false);
            }
        }
    }
    
    drawTile(tile) {
        // 交换 row/col：文件名格式是 {col}_{row}_{seq}.png
        const x = this.offsetX + tile.row * this.tileSize * this.scale;
        const y = this.offsetY + tile.col * this.tileSize * this.scale;
        const size = this.tileSize * this.scale;
        
        // Skip if tile is outside visible area
        if (x + size < 0 || x > this.canvas.width || y + size < 0 || y > this.canvas.height) {
            return;
        }
        
        // Draw base layer
        const imagePath = tile.images[this.currentLayer];
        const img = this.imageCache['data/' + imagePath] || this.imageCache[imagePath];
        
        if (img) {
            this.ctx.drawImage(img, x, y, size, size);
        } else {
            // Draw placeholder
            this.ctx.fillStyle = '#2a2a2a';
            this.ctx.fillRect(x, y, size, size);
            
            // Loading indicator
            this.ctx.fillStyle = '#666';
            this.ctx.font = '12px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('Loading...', x + size/2, y + size/2);
        }
        
        // Draw overlays
        if (this.overlays.prediction) {
            this.drawOverlay(tile, 'prediction', x, y, size);
        }
        if (this.overlays.shadow) {
            this.drawOverlay(tile, 'shadow', x, y, size);
        }
        if (this.overlays.difference) {
            this.drawOverlay(tile, 'difference', x, y, size);
        }
        if (this.overlays.fpfn) {
            this.drawOverlay(tile, 'fpfn_fp', x, y, size);
            this.drawOverlay(tile, 'fpfn_fn', x, y, size);
        }
        if (this.overlays.shadowdiff_shadow) {
            this.drawOverlay(tile, 'shadowdiff_shadow', x, y, size);
        }
        if (this.overlays.shadowdiff_nonshadow) {
            this.drawOverlay(tile, 'shadowdiff_nonshadow', x, y, size);
        }
        if (this.overlays.fp) {
            this.drawOverlay(tile, 'fpfn_fp', x, y, size);
        }
        if (this.overlays.fn) {
            this.drawOverlay(tile, 'fpfn_fn', x, y, size);
        }
        
        // Draw heatmap overlay
        if (this.heatmapMetric !== 'none') {
            this.drawHeatmapOverlay(tile, x, y, size);
        }
    }
    
    drawOverlay(tile, layer, x, y, size) {
        const imagePath = tile.images[layer];
        const img = this.imageCache['data/' + imagePath] || this.imageCache[imagePath];

        if (img) {
            // Set opacity: prediction 30%, shadow 50%, others 85%
            let opacity;
            if (layer === 'prediction') {
                opacity = 0.3;
            } else if (layer === 'shadow') {
                opacity = 0.5;
            } else {
                opacity = 0.85;
            }
            this.ctx.globalAlpha = opacity * this.overlayOpacity;
            this.ctx.drawImage(img, x, y, size, size);
            this.ctx.globalAlpha = 1;
        }
    }
    
    drawHeatmapOverlay(tile, x, y, size) {
        let value = 0;
        let color = '';

        switch (this.heatmapMetric) {
            case 'precision':
                value = tile.metrics.precision;
                // Green (high) to Red (low)
                color = this.getHeatmapColor(value, 0.7, 1.0, true);
                break;
            case 'recall':
                value = tile.metrics.recall;
                // Green (high) to Red (low)
                color = this.getHeatmapColor(value, 0.7, 1.0, true);
                break;
            case 'f1_score':
                value = tile.metrics.f1_score;
                // Green (high) to Red (low)
                color = this.getHeatmapColor(value, 0.7, 1.0, true);
                break;
            case 'shadow_coverage':
                value = tile.metrics.shadow_coverage;
                // Blue (low) to Purple (high)
                color = this.getHeatmapColor(value, 0, 0.7, false);
                break;
            case 'fp_ratio':
                value = tile.metrics.fp_ratio;
                // Yellow (low) to Red (high)
                color = `rgba(255, ${Math.round(255 * (1 - value * 20))}, 0, 0.5)`;
                break;
            case 'fn_ratio':
                value = tile.metrics.fn_ratio;
                // Cyan (low) to Green (high)
                color = `rgba(0, 255, ${Math.round(255 * (1 - value * 15))}, 0.5)`;
                break;
        }

        if (color) {
            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, y, size, size);
        }
    }
    
    getHeatmapColor(value, min, max, reverseGradient) {
        const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
        const hue = reverseGradient ? normalized * 120 : (1 - normalized) * 240;
        return `hsla(${hue}, 70%, 50%, 0.4)`;
    }
    
    drawGridLines() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 1;
        
        // Vertical lines
        for (let col = 0; col <= this.gridCols; col++) {
            const x = this.offsetX + col * this.tileSize * this.scale;
            this.ctx.beginPath();
            this.ctx.moveTo(x, this.offsetY);
            this.ctx.lineTo(x, this.offsetY + this.gridRows * this.tileSize * this.scale);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let row = 0; row <= this.gridRows; row++) {
            const y = this.offsetY + row * this.tileSize * this.scale;
            this.ctx.beginPath();
            this.ctx.moveTo(this.offsetX, y);
            this.ctx.lineTo(this.offsetX + this.gridCols * this.tileSize * this.scale, y);
            this.ctx.stroke();
        }
    }
    
    drawTileHighlight(tile, isSelected) {
        // 交换 row/col：文件名格式是 {col}_{row}_{seq}.png
        const x = this.offsetX + tile.row * this.tileSize * this.scale;
        const y = this.offsetY + tile.col * this.tileSize * this.scale;
        const size = this.tileSize * this.scale;
        
        if (isSelected) {
            // Selected tile - bright border
            this.ctx.strokeStyle = '#e94560';
            this.ctx.lineWidth = 4;
            this.ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
            
            // Glow effect
            this.ctx.shadowColor = '#e94560';
            this.ctx.shadowBlur = 10;
            this.ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
            this.ctx.shadowBlur = 0;
        } else {
            // Hovered tile - subtle highlight
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            this.ctx.fillRect(x, y, size, size);
            
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
        }
    }
    
    // Public methods
    setLayer(layer) {
        this.currentLayer = layer;
        this.draw();
    }
    
    setOverlay(type, enabled) {
        if (this.overlays.hasOwnProperty(type)) {
            this.overlays[type] = enabled;
            this.draw();
        }
    }
    
    setOverlayOpacity(opacity) {
        this.overlayOpacity = opacity;
        this.draw();
    }
    
    setHeatmapMetric(metric) {
        this.heatmapMetric = metric;
        this.draw();
    }
    
    zoomIn() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const oldScale = this.scale;
        this.scale = Math.min(3, this.scale * 1.2);
        
        const scaleFactor = this.scale / oldScale;
        this.offsetX = centerX - (centerX - this.offsetX) * scaleFactor;
        this.offsetY = centerY - (centerY - this.offsetY) * scaleFactor;
        
        this.draw();
        this.updateZoomDisplay();
    }
    
    zoomOut() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const oldScale = this.scale;
        this.scale = Math.max(0.2, this.scale * 0.8);
        
        const scaleFactor = this.scale / oldScale;
        this.offsetX = centerX - (centerX - this.offsetX) * scaleFactor;
        this.offsetY = centerY - (centerY - this.offsetY) * scaleFactor;
        
        this.draw();
        this.updateZoomDisplay();
    }
    
    resetView() {
        this.setupCanvas();
        this.draw();
        this.updateZoomDisplay();
    }
    
    updateZoomDisplay() {
        const zoomDisplay = document.getElementById('zoom-level');
        if (zoomDisplay) {
            zoomDisplay.textContent = Math.round(this.scale * 100);
        }
    }
    
    getSelectedTile() {
        if (!this.selectedTileId) return null;
        return this.tilesData.tiles.find(t => t.id === this.selectedTileId);
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GridMap;
}
