/**
 * ImageViewer - 图像查看器类
 * 支持缩放、平移、叠加层显示
 */
class ImageViewer {
    constructor(canvasId, imageUrl, viewerManager = null) {
        this.canvas = document.getElementById(canvasId);

        if (!this.canvas) {
            console.error('Canvas element not found:', canvasId);
            return;
        }

        this.ctx = this.canvas.getContext('2d');
        this.wrapper = this.canvas.parentElement;

        this.imageUrl = imageUrl;
        this.image = new Image();
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.viewerManager = viewerManager;

        // Overlay support - multiple overlays
        this.overlayImages = {
            prediction: null,
            difference: null,
            shadow: null,
            shadowdiff: null,
            shadowdiff_shadow: null,
            shadowdiff_nonshadow: null,
            fp: null,
            fn: null
        };
        this.activeOverlays = {
            prediction: false,
            difference: false,
            shadow: false,
            shadowdiff: false,
            shadowdiff_shadow: false,
            shadowdiff_nonshadow: false,
            fp: false,
            fn: false
        };

        this.init();
    }
    
    init() {
        // Load image
        this.image.onload = () => {
            this.resetView();
        };
        this.image.onerror = () => {
            console.error(`Failed to load image: ${this.imageUrl}`);
            this.drawPlaceholder();
        };

        // Try to load image, if fails draw placeholder
        if (this.imageUrl && this.imageUrl !== 'placeholder') {
            this.image.src = this.imageUrl;
        } else {
            this.drawPlaceholder();
        }

        // Add event listeners
        this.addEventListeners();
    }
    
    addEventListeners() {
        // Mouse drag - bind to WRAPPER, not canvas
        this.wrapper.addEventListener('mousedown', (e) => this.startDrag(e));
        this.wrapper.addEventListener('mousemove', (e) => this.drag(e));
        this.wrapper.addEventListener('mouseup', () => this.endDrag());
        this.wrapper.addEventListener('mouseleave', () => this.endDrag());

        // Mouse wheel zoom - bind to WRAPPER
        this.wrapper.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = this.wrapper.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const offsetY = e.clientY - rect.top;
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.zoom(delta, offsetX, offsetY);
        });

        // Touch events for mobile - bind to WRAPPER
        this.wrapper.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.wrapper.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.wrapper.addEventListener('touchend', () => this.endDrag());
    }
    
    startDrag(e) {
        this.isDragging = true;
        const rect = this.wrapper.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
        this.dragStartX = offsetX - this.offsetX;
        this.dragStartY = offsetY - this.offsetY;
        this.wrapper.style.cursor = 'grabbing';
    }
    
    drag(e) {
        if (!this.isDragging) return;

        const rect = this.wrapper.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
        this.offsetX = offsetX - this.dragStartX;
        this.offsetY = offsetY - this.dragStartY;
        this.draw();

        // Sync with other viewers
        if (this.viewerManager) {
            this.viewerManager.synchronizeFromViewer(this);
        }
    }
    
    endDrag() {
        this.isDragging = false;
        this.wrapper.style.cursor = 'move';
    }
    
    handleTouchStart(e) {
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            this.startDrag({
                clientX: touch.clientX,
                clientY: touch.clientY
            });
        }
    }
    
    handleTouchMove(e) {
        e.preventDefault();
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            this.drag({
                clientX: touch.clientX,
                clientY: touch.clientY
            });
        }
    }
    
    zoom(factor, centerX = null, centerY = null) {
        const oldScale = this.scale;
        const oldOffsetX = this.offsetX;
        const oldOffsetY = this.offsetY;

        this.scale *= factor;

        // Limit zoom range
        this.scale = Math.max(0.3, Math.min(5, this.scale));

        // Adjust offset to zoom towards the specified point
        if (centerX !== null && centerY !== null) {
            const imageX = (centerX - oldOffsetX) / oldScale;
            const imageY = (centerY - oldOffsetY) / oldScale;
            this.offsetX = centerX - imageX * this.scale;
            this.offsetY = centerY - imageY * this.scale;
        }

        this.draw();
        this.updateZoomDisplay();

        // Sync with other viewers
        if (this.viewerManager) {
            this.viewerManager.synchronizeFromViewer(this);
        }
    }

    zoomIn() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        this.zoom(1.2, centerX, centerY);
    }

    zoomOut() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        this.zoom(0.8, centerX, centerY);
    }
    
    resetView() {
        const container = this.canvas.parentElement;
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        if (containerWidth === 0 || containerHeight === 0) {
            return;
        }

        this.canvas.width = containerWidth;
        this.canvas.height = containerHeight;

        if (!this.image.complete || this.image.naturalWidth === 0) {
            this.drawPlaceholder();
            return;
        }

        const scaleX = containerWidth / this.image.width;
        const scaleY = containerHeight / this.image.height;
        this.scale = Math.min(scaleX, scaleY) * 0.9;

        this.offsetX = (containerWidth - this.image.width * this.scale) / 2;
        this.offsetY = (containerHeight - this.image.height * this.scale) / 2;

        this.draw();
        this.updateZoomDisplay();
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.image.complete && this.image.naturalWidth > 0) {
            this.ctx.save();
            this.ctx.translate(this.offsetX, this.offsetY);
            this.ctx.scale(this.scale, this.scale);
            this.ctx.drawImage(this.image, 0, 0);
            this.ctx.restore();

            // Draw overlays if enabled
            ['prediction', 'difference', 'shadow', 'shadowdiff', 'shadowdiff_shadow', 'shadowdiff_nonshadow', 'fp', 'fn'].forEach(overlayType => {
                if (this.activeOverlays[overlayType] &&
                    this.overlayImages[overlayType] &&
                    this.overlayImages[overlayType].complete &&
                    this.overlayImages[overlayType].naturalWidth > 0) {
                    this.ctx.save();
                    this.ctx.translate(this.offsetX, this.offsetY);
                    this.ctx.scale(this.scale, this.scale);
                    // Set opacity: prediction 30%, shadow 50%, others 85%
                    if (overlayType === 'prediction') {
                        this.ctx.globalAlpha = 0.3;
                    } else if (overlayType === 'shadow') {
                        this.ctx.globalAlpha = 0.5;
                    } else {
                        this.ctx.globalAlpha = 0.85;
                    }
                    this.ctx.drawImage(this.overlayImages[overlayType], 0, 0);
                    this.ctx.restore();
                }
            });
        }
    }
    
    drawPlaceholder() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        
        this.ctx.fillStyle = '#2a2a2a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#666';
        this.ctx.font = '14px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(
            'Loading...', 
            this.canvas.width / 2, 
            this.canvas.height / 2
        );
    }
    
    updateZoomDisplay() {
        const zoomPercent = Math.round(this.scale * 100);
        const zoomDisplay = document.getElementById('zoom-level');
        if (zoomDisplay) {
            zoomDisplay.textContent = zoomPercent;
        }
    }
    
    loadImage(url) {
        this.imageUrl = url;
        this.image.src = url;
    }

    setOverlayImage(overlayType, url) {
        if (!this.overlayImages[overlayType]) {
            this.overlayImages[overlayType] = new Image();
        }
        this.overlayImages[overlayType].onload = () => {
            if (this.activeOverlays[overlayType]) {
                this.draw();
            }
        };
        this.overlayImages[overlayType].src = url;
    }

    toggleOverlay(overlayType, show) {
        this.activeOverlays[overlayType] = show;
        this.draw();
    }

    getScale() {
        return this.scale;
    }

    setScale(scale, skipSync = false) {
        this.scale = scale;
        this.draw();
        if (!skipSync) {
            this.updateZoomDisplay();
        }
    }

    getOffset() {
        return { x: this.offsetX, y: this.offsetY };
    }

    setOffset(x, y, skipSync = false) {
        this.offsetX = x;
        this.offsetY = y;
        this.draw();
    }
}

/**
 * ViewerManager - 管理多个ImageViewer的同步
 */
class ViewerManager {
    constructor() {
        this.viewers = {};
        this.syncEnabled = true;
    }

    addViewer(name, canvasId, imageUrl) {
        this.viewers[name] = new ImageViewer(canvasId, imageUrl, this);
        return this.viewers[name];
    }

    getViewer(name) {
        return this.viewers[name];
    }

    synchronizeFromViewer(sourceViewer) {
        if (!this.syncEnabled) {
            return;
        }

        const scale = sourceViewer.getScale();
        const offset = sourceViewer.getOffset();

        this.syncEnabled = false;

        Object.values(this.viewers).forEach(viewer => {
            if (viewer !== sourceViewer) {
                viewer.setScale(scale, true);
                viewer.setOffset(offset.x, offset.y, true);
            }
        });

        this.syncEnabled = true;
    }

    resetAll() {
        Object.values(this.viewers).forEach(viewer => {
            viewer.resetView();
        });
    }

    setSyncZoom(enabled) {
        this.syncEnabled = enabled;
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ImageViewer, ViewerManager };
}
