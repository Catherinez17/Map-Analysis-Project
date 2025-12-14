"""
将 segmentation_metrics.json 中的真实指标同步到 tiles.json

运行方式: python scripts/convert_metrics.py

网格布局: 6列 x 8行
文件名格式: {col}_{row}_{seq}.png
seq = col * 8 + row
groundtruth索引 = seq + 1
"""

import json
from pathlib import Path

# 项目根目录
PROJECT_ROOT = Path(__file__).parent.parent

# 文件路径
METRICS_FILE = PROJECT_ROOT / "segmentation_metrics.json"
TILES_FILE = PROJECT_ROOT / "src" / "data" / "tiles.json"

# 网格配置
GRID_COLS = 6
GRID_ROWS = 8


def convert_metrics():
    """将真实指标同步到 tiles.json"""
    print("开始同步真实指标...", flush=True)
    
    # 加载数据
    with open(METRICS_FILE, 'r', encoding='utf-8') as f:
        metrics_data = json.load(f)
    
    with open(TILES_FILE, 'r', encoding='utf-8') as f:
        tiles_data = json.load(f)
    
    image_metrics = metrics_data['images']
    
    # 更新每个 tile 的指标
    for tile in tiles_data['tiles']:
        row = tile['row']
        col = tile['col']
        # seq = col * 8 + row (列优先)
        seq = col * GRID_ROWS + row
        img_idx = seq + 1
        img_name = str(img_idx) + ".png"
        
        if img_name not in image_metrics:
            print(f"警告: {img_name} 未找到", flush=True)
            continue
        
        m = image_metrics[img_name]
        
        # 更新指标
        tile['metrics']['f1_score'] = round(m['F1_Score'], 4)
        tile['metrics']['precision'] = round(m['Precision'], 4)
        tile['metrics']['recall'] = round(m['Recall'], 4)
        tile['metrics']['fp_count'] = m['FP']
        tile['metrics']['fn_count'] = m['FN']
        tile['metrics']['total_pixels'] = m['Total_pixels']
        tile['metrics']['fp_ratio'] = round(m['FP_percentage'] / 100, 6)
        tile['metrics']['fn_ratio'] = round(m['FN_percentage'] / 100, 6)
        
        # 计算 accuracy
        tp = m['TP']
        tn = m['TN']
        total = m['Total_pixels']
        accuracy = (tp + tn) / total if total > 0 else 0
        tile['metrics']['accuracy'] = round(accuracy, 4)
    
    # 更新整体指标
    s = metrics_data['summary']
    total = s['total_TP'] + s['total_FP'] + s['total_FN'] + s['total_TN']
    
    tiles_data['overall']['f1_score'] = round(s['overall_F1_Score'], 4)
    tiles_data['overall']['precision'] = round(s['overall_Precision'], 4)
    tiles_data['overall']['recall'] = round(s['overall_Recall'], 4)
    tiles_data['overall']['accuracy'] = round((s['total_TP'] + s['total_TN']) / total, 4)
    tiles_data['overall']['total_fp_count'] = s['total_FP']
    tiles_data['overall']['total_fn_count'] = s['total_FN']
    tiles_data['overall']['total_pixels'] = total
    
    # 保存
    with open(TILES_FILE, 'w', encoding='utf-8') as f:
        json.dump(tiles_data, f, indent=2, ensure_ascii=False)
    
    print("tiles.json 已更新!", flush=True)
    print(f"网格: {GRID_COLS}列 x {GRID_ROWS}行", flush=True)
    print(f"整体F1: {tiles_data['overall']['f1_score']}", flush=True)
    print(f"整体精确率: {tiles_data['overall']['precision']}", flush=True)
    print(f"整体召回率: {tiles_data['overall']['recall']}", flush=True)


if __name__ == "__main__":
    convert_metrics()
