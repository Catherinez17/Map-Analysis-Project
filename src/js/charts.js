/**
 * Charts - D3.js 图表模块
 */
class Charts {
    constructor(tilesData) {
        this.tilesData = tilesData;
        this.colors = {
            shadow: '#6c757d',
            nonShadow: '#28a745',
            overall: '#007bff',
            fp: '#FF0000',
            fn: '#00FF00',
            accent: '#e94560'
        };
    }
    
    /**
     * 渲染Precision对比柱状图
     */
    renderPrecisionChart(containerId) {
        const overall = this.tilesData.overall;

        const data = [
            { label: 'Overall', value: overall.precision * 100, color: '#3B82F6' },
            { label: 'Shadow', value: overall.shadow_precision * 100, color: '#6B7280' },
            { label: 'Non-Shadow', value: overall.non_shadow_precision * 100, color: '#10B981' }
        ];

        this.renderBarChart(containerId, data, { yMin: 80, yMax: 100, yLabel: '%' });
    }
    
    /**
     * 渲染FP/FN分布柱状图
     */
    renderFpFnChart(containerId) {
        const overall = this.tilesData.overall;
        
        // 计算阴影区和非阴影区的平均FP/FN比例
        let shadowFp = 0, shadowFn = 0, nonShadowFp = 0, nonShadowFn = 0;
        let count = 0;
        
        for (const tile of this.tilesData.tiles) {
            shadowFp += tile.metrics.shadow_fp_ratio;
            shadowFn += tile.metrics.shadow_fn_ratio;
            nonShadowFp += tile.metrics.non_shadow_fp_ratio;
            nonShadowFn += tile.metrics.non_shadow_fn_ratio;
            count++;
        }
        
        const data = [
            { label: 'Shadow FP', value: (shadowFp / count) * 100, color: '#FF6B6B' },
            { label: 'Shadow FN', value: (shadowFn / count) * 100, color: '#4ECB71' },
            { label: 'Non-Shadow FP', value: (nonShadowFp / count) * 100, color: '#FF0000' },
            { label: 'Non-Shadow FN', value: (nonShadowFn / count) * 100, color: '#00FF00' }
        ];
        
        this.renderBarChart(containerId, data, { yMin: 0, yMax: 2, yLabel: '%' });
    }
    
    /**
     * 渲染Shadow/Non-Shadow Recall对比图
     */
    renderShadowRecallChart(containerId) {
        const overall = this.tilesData.overall;

        const data = [
            { label: 'Overall', value: overall.recall * 100, color: '#F97316' },
            { label: 'Shadow', value: overall.shadow_recall * 100, color: '#A855F7' },
            { label: 'Non-Shadow', value: overall.non_shadow_recall * 100, color: '#10B981' }
        ];

        this.renderBarChart(containerId, data, { yMin: 80, yMax: 100, yLabel: '%' });
    }
    
    /**
     * 渲染Shadow/Non-Shadow F1对比图
     */
    renderShadowF1Chart(containerId) {
        const overall = this.tilesData.overall;

        const data = [
            { label: 'Overall', value: overall.f1_score * 100, color: '#6B7280' },
            { label: 'Shadow', value: overall.shadow_f1 * 100, color: '#F59E0B' },
            { label: 'Non-Shadow', value: overall.non_shadow_f1 * 100, color: '#3B82F6' }
        ];

        this.renderBarChart(containerId, data, { yMin: 80, yMax: 100, yLabel: '%' });
    }
    
    /**
     * 渲染阴影影响散点图
     */
    renderShadowImpactChart(containerId) {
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
        
        // 准备数据：阴影覆盖率 vs 精确率下降
        const data = this.tilesData.tiles.map(t => ({
            x: t.metrics.shadow_coverage * 100,
            y: (t.metrics.non_shadow_precision - t.metrics.shadow_precision) * 100,
            id: t.id,
            tile: t
        }));
        
        // X轴：阴影覆盖率
        const x = d3.scaleLinear()
            .domain([0, 70])
            .range([0, width]);
        
        // Y轴：准确率差异
        const y = d3.scaleLinear()
            .domain([-5, 15])
            .range([height, 0]);
        
        // 添加X轴
        svg.append('g')
            .attr('class', 'chart-axis')
            .attr('transform', `translate(0,${height})`)
            .call(d3.axisBottom(x).ticks(5).tickFormat(d => d + '%'));
        
        // 添加Y轴
        svg.append('g')
            .attr('class', 'chart-axis')
            .call(d3.axisLeft(y).ticks(5).tickFormat(d => d + '%'));
        
        // X轴标签
        svg.append('text')
            .attr('x', width / 2)
            .attr('y', height + 35)
            .attr('text-anchor', 'middle')
            .attr('fill', '#a0a0a0')
            .attr('font-size', '10px')
            .text('Shadow Coverage');
        
        // Y轴标签
        svg.append('text')
            .attr('transform', 'rotate(-90)')
            .attr('x', -height / 2)
            .attr('y', -40)
            .attr('text-anchor', 'middle')
            .attr('fill', '#a0a0a0')
            .attr('font-size', '10px')
            .text('Precision Drop');
        
        // 绘制散点
        svg.selectAll('circle')
            .data(data)
            .enter()
            .append('circle')
            .attr('cx', d => x(d.x))
            .attr('cy', d => y(d.y))
            .attr('r', 5)
            .attr('fill', this.colors.accent)
            .attr('opacity', 0.7)
            .attr('stroke', 'white')
            .attr('stroke-width', 1)
            .on('mouseover', function(event, d) {
                d3.select(this)
                    .attr('r', 8)
                    .attr('opacity', 1);
            })
            .on('mouseout', function(event, d) {
                d3.select(this)
                    .attr('r', 5)
                    .attr('opacity', 0.7);
            });
        
        // 添加趋势线
        const regression = this.linearRegression(data.map(d => d.x), data.map(d => d.y));
        
        svg.append('line')
            .attr('x1', x(0))
            .attr('y1', y(regression.intercept))
            .attr('x2', x(70))
            .attr('y2', y(regression.slope * 70 + regression.intercept))
            .attr('stroke', 'rgba(233, 69, 96, 0.5)')
            .attr('stroke-width', 2)
            .attr('stroke-dasharray', '5,5');
    }
    
    /**
     * 通用柱状图渲染
     */
    renderBarChart(containerId, data, options = {}) {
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
        
        // X轴
        const x = d3.scaleBand()
            .domain(data.map(d => d.label))
            .range([0, width])
            .padding(0.3);
        
        // Y轴
        const yMin = options.yMin !== undefined ? options.yMin : 0;
        const yMax = options.yMax !== undefined ? options.yMax : d3.max(data, d => d.value) * 1.1;
        
        const y = d3.scaleLinear()
            .domain([yMin, yMax])
            .range([height, 0]);
        
        // 添加X轴
        svg.append('g')
            .attr('class', 'chart-axis')
            .attr('transform', `translate(0,${height})`)
            .call(d3.axisBottom(x))
            .selectAll('text')
            .attr('font-size', '9px')
            .attr('transform', 'rotate(-20)')
            .attr('text-anchor', 'end');
        
        // 添加Y轴
        svg.append('g')
            .attr('class', 'chart-axis')
            .call(d3.axisLeft(y).ticks(5).tickFormat(d => d + (options.yLabel || '')));
        
        // 绘制柱子
        svg.selectAll('rect')
            .data(data)
            .enter()
            .append('rect')
            .attr('class', 'chart-bar')
            .attr('x', d => x(d.label))
            .attr('y', d => y(d.value))
            .attr('width', x.bandwidth())
            .attr('height', d => height - y(d.value))
            .attr('fill', d => d.color)
            .attr('rx', 4);
        
        // 添加数值标签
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
    
    /**
     * 简单线性回归
     */
    linearRegression(xValues, yValues) {
        const n = xValues.length;
        let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
        
        for (let i = 0; i < n; i++) {
            sumX += xValues[i];
            sumY += yValues[i];
            sumXY += xValues[i] * yValues[i];
            sumXX += xValues[i] * xValues[i];
        }
        
        const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;
        
        return { slope, intercept };
    }
    
    /**
     * 更新整体统计数据显示
     */
    updateOverallStats() {
        const overall = this.tilesData.overall;

        // 更新DOM元素
        this.updateStatElement('stat-f1', (overall.f1_score * 100).toFixed(1) + '%');
        this.updateStatElement('stat-precision', (overall.precision * 100).toFixed(1) + '%');
        this.updateStatElement('stat-recall', (overall.recall * 100).toFixed(1) + '%');

        this.updateStatElement('stat-shadow-coverage', (overall.shadow_coverage * 100).toFixed(1) + '%');
        this.updateStatElement('stat-shadow-precision', (overall.shadow_precision * 100).toFixed(1) + '%');
        this.updateStatElement('stat-nonshadow-precision', (overall.non_shadow_precision * 100).toFixed(1) + '%');

        const precisionDrop = (overall.non_shadow_precision - overall.shadow_precision) * 100;
        this.updateStatElement('stat-precision-drop', precisionDrop.toFixed(1) + '%');

        this.updateStatElement('stat-fp-ratio', (overall.fp_ratio * 100).toFixed(2) + '%');
        this.updateStatElement('stat-fn-ratio', (overall.fn_ratio * 100).toFixed(2) + '%');
    }
    
    /**
     * 更新选中小图的统计信息
     */
    updateTileStats(tile) {
        const panel = document.getElementById('tile-info-panel');
        
        if (!tile) {
            panel.classList.add('hidden');
            return;
        }
        
        panel.classList.remove('hidden');
        
        const m = tile.metrics;
        
        this.updateStatElement('tile-position', `Row ${tile.row + 1}, Col ${tile.col + 1}`);
        this.updateStatElement('tile-f1', (m.f1_score * 100).toFixed(1) + '%');
        this.updateStatElement('tile-precision', (m.precision * 100).toFixed(1) + '%');
        this.updateStatElement('tile-shadow-coverage', (m.shadow_coverage * 100).toFixed(1) + '%');
        this.updateStatElement('tile-shadow-precision', (m.shadow_precision * 100).toFixed(1) + '%');
        this.updateStatElement('tile-nonshadow-precision', (m.non_shadow_precision * 100).toFixed(1) + '%');
    }
    
    updateStatElement(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }
    
    /**
     * 渲染所有图表
     */
    renderAllCharts() {
        this.renderPrecisionChart('#precision-chart');
        this.renderFpFnChart('#fpfn-chart');
        this.renderShadowImpactChart('#shadow-impact-chart');
        this.renderShadowRecallChart('#shadow-recall-chart');
        this.renderShadowF1Chart('#shadow-f1-chart');
        this.updateOverallStats();
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Charts;
}
