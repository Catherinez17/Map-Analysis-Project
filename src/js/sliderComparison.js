/**
 * SliderComparison - 滑块对比类
 * 支持左右图像对比、缩放、平移
 */
class SliderComparison {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('Slider comparison container not found:', containerId);
            return;
        }
        
        this.comparisonContainer = this.container.querySelector('.comparison-container');
        this.overlay = this.container.querySelector('.comparison-overlay');
        this.slider = this.container.querySelector('.comparison-slider');
        this.leftCanvas = document.getElementById('canvas-slider-left');
        this.rightCanvas = document.getElementById('canvas-slider-right');
        this.leftCtx = this.leftCanvas.getContext('2d');
        this.rightCtx = this.rightCanvas.getContext('2d');

        this.leftImage = new Image();
        this.rightImage = new Image();
        this.sliderPosition = 50; // percentage
        this.isDragging = false;

        // Zoom and pan properties
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.isPanning = false;
        this.panStartX = 0;
        this.panStartY = 0;

        this.init();
    }

    init() {
        this.setupCanvas();
        this.addEventListeners();

        // Load images when they change
        this.leftImage.onload = () => this.draw();
        this.rightImage.onload = () => this.draw();
    }

    setupCanvas() {
        const width = this.comparisonContainer.clientWidth;
        const height = this.comparisonContainer.clientHeight;

        this.leftCanvas.width = width;
        this.leftCanvas.height = height;
        this.rightCanvas.width = width;
        this.rightCanvas.height = height;
    }

    addEventListeners() {
        // Mouse events
        this.slider.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                this.updateSliderPosition(e.clientX);
            }
        });

        document.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        // Touch events for mobile
        this.slider.addEventListener('touchstart', (e) => {
            this.isDragging = true;
            e.preventDefault();
        });

        document.addEventListener('touchmove', (e) => {
            if (this.isDragging && e.touches.length > 0) {
                this.updateSliderPosition(e.touches[0].clientX);
            }
        });

        document.addEventListener('touchend', () => {
            this.isDragging = false;
        });

        // Click anywhere on container to move slider (only if not panning)
        this.comparisonContainer.addEventListener('click', (e) => {
            if (!this.wasPanning && e.target !== this.slider && !this.slider.contains(e.target)) {
                this.updateSliderPosition(e.clientX);
            }
            this.wasPanning = false;
        });

        // Pan functionality (drag on canvas areas)
        this.comparisonContainer.addEventListener('mousedown', (e) => {
            // Only start panning if not clicking on the slider
            if (e.target !== this.slider && !this.slider.contains(e.target)) {
                this.isPanning = true;
                this.wasPanning = false;
                this.panStartX = e.clientX - this.offsetX;
                this.panStartY = e.clientY - this.offsetY;
                this.comparisonContainer.style.cursor = 'grabbing';
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (this.isPanning) {
                this.wasPanning = true;
                this.offsetX = e.clientX - this.panStartX;
                this.offsetY = e.clientY - this.panStartY;
                this.draw();
            }
        });

        document.addEventListener('mouseup', () => {
            if (this.isPanning) {
                this.isPanning = false;
                this.comparisonContainer.style.cursor = 'default';
            }
        });

        // Mouse wheel zoom
        this.comparisonContainer.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.zoom(delta, e.offsetX, e.offsetY);
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.draw();
        });
    }

    updateSliderPosition(clientX) {
        const rect = this.comparisonContainer.getBoundingClientRect();
        let x = clientX - rect.left;

        // Clamp between 0 and container width
        x = Math.max(0, Math.min(x, rect.width));

        this.sliderPosition = (x / rect.width) * 100;
        this.updateSlider();
    }

    updateSlider() {
        this.slider.style.left = `${this.sliderPosition}%`;
        // Use clip-path to show left portion of the image
        // inset(top right bottom left)
        const rightClip = 100 - this.sliderPosition;
        this.overlay.style.clipPath = `inset(0 ${rightClip}% 0 0)`;
    }

    zoom(factor, centerX = null, centerY = null) {
        const oldScale = this.scale;
        this.scale *= factor;

        // Limit zoom range
        this.scale = Math.max(0.3, Math.min(5, this.scale));

        // Adjust offset to zoom towards the specified point
        if (centerX !== null && centerY !== null) {
            const scaleFactor = this.scale / oldScale;
            this.offsetX = centerX - (centerX - this.offsetX) * scaleFactor;
            this.offsetY = centerY - (centerY - this.offsetY) * scaleFactor;
        }

        this.draw();
        this.updateZoomDisplay();
    }

    zoomIn() {
        const centerX = this.rightCanvas.width / 2;
        const centerY = this.rightCanvas.height / 2;
        this.zoom(1.2, centerX, centerY);
    }

    zoomOut() {
        const centerX = this.rightCanvas.width / 2;
        const centerY = this.rightCanvas.height / 2;
        this.zoom(0.8, centerX, centerY);
    }

    resetView() {
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.draw();
        this.updateZoomDisplay();
    }

    updateZoomDisplay() {
        const zoomPercent = Math.round(this.scale * 100);
        const zoomDisplay = document.getElementById('zoom-level');
        if (zoomDisplay) {
            zoomDisplay.textContent = zoomPercent;
        }
    }

    draw() {
        // Clear both canvases
        this.leftCtx.clearRect(0, 0, this.leftCanvas.width, this.leftCanvas.height);
        this.rightCtx.clearRect(0, 0, this.rightCanvas.width, this.rightCanvas.height);

        // Check if images are loaded
        const leftLoaded = this.leftImage.complete && this.leftImage.naturalWidth > 0;
        const rightLoaded = this.rightImage.complete && this.rightImage.naturalWidth > 0;

        if (!leftLoaded && !rightLoaded) {
            this.drawPlaceholder(this.leftCtx, this.leftCanvas);
            this.drawPlaceholder(this.rightCtx, this.rightCanvas);
            return;
        }

        // Use the larger image to determine scaling (or first loaded image)
        const referenceImage = rightLoaded ? this.rightImage : this.leftImage;

        // Calculate base scaling to fit image while maintaining aspect ratio
        const canvasAspect = this.rightCanvas.width / this.rightCanvas.height;
        const imageAspect = referenceImage.width / referenceImage.height;

        let baseDrawWidth, baseDrawHeight, baseOffsetX, baseOffsetY;

        if (canvasAspect > imageAspect) {
            // Canvas is wider than image
            baseDrawHeight = this.rightCanvas.height;
            baseDrawWidth = referenceImage.width * (this.rightCanvas.height / referenceImage.height);
            baseOffsetX = (this.rightCanvas.width - baseDrawWidth) / 2;
            baseOffsetY = 0;
        } else {
            // Canvas is taller than image
            baseDrawWidth = this.rightCanvas.width;
            baseDrawHeight = referenceImage.height * (this.rightCanvas.width / referenceImage.width);
            baseOffsetX = 0;
            baseOffsetY = (this.rightCanvas.height - baseDrawHeight) / 2;
        }

        // Apply zoom and pan transformations
        const drawWidth = baseDrawWidth * this.scale;
        const drawHeight = baseDrawHeight * this.scale;
        const offsetX = baseOffsetX * this.scale + this.offsetX;
        const offsetY = baseOffsetY * this.scale + this.offsetY;

        // Draw right image (full image with zoom and pan)
        if (rightLoaded) {
            this.rightCtx.save();
            this.rightCtx.drawImage(this.rightImage, offsetX, offsetY, drawWidth, drawHeight);
            this.rightCtx.restore();
        } else {
            this.drawPlaceholder(this.rightCtx, this.rightCanvas);
        }

        // Draw left image (same scale and position as right)
        if (leftLoaded) {
            this.leftCtx.save();
            this.leftCtx.drawImage(this.leftImage, offsetX, offsetY, drawWidth, drawHeight);
            this.leftCtx.restore();
        } else {
            this.drawPlaceholder(this.leftCtx, this.leftCanvas);
        }
    }

    drawPlaceholder(ctx, canvas) {
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#999';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('No image loaded', canvas.width / 2, canvas.height / 2);
    }

    loadLeftImage(url) {
        if (url && url !== 'placeholder') {
            this.leftImage.src = url;
        } else {
            this.leftImage.src = '';
            this.draw();
        }
    }

    loadRightImage(url) {
        if (url && url !== 'placeholder') {
            this.rightImage.src = url;
        } else {
            this.rightImage.src = '';
            this.draw();
        }
    }

    show() {
        this.container.style.display = 'block';
        this.setupCanvas();
        this.draw();
    }

    hide() {
        this.container.style.display = 'none';
    }

    updateLabels(leftLabel, rightLabel) {
        const leftLabelEl = document.getElementById('label-left');
        const rightLabelEl = document.getElementById('label-right');
        if (leftLabelEl) leftLabelEl.textContent = leftLabel;
        if (rightLabelEl) rightLabelEl.textContent = rightLabel;
    }
}
