# Tile2Net Visual Analytics - Shadow Impact Analysis

A visual analytics system for analyzing shadow impact on road segmentation predictions from aerial imagery.

## Features

### Grid Map View
- **6×8 Grid Display**: 48 tiles of aerial road imagery
- **Multi-layer Support**: Original, Prediction, Ground Truth, Shadow Mask, Difference maps
- **Overlay Controls**: Shadow, Difference, FP/FN, Shadow Diff, Non-Shadow Diff
- **Heatmap Visualization**: Accuracy, Shadow Coverage, FP/FN Ratio
- **Interactive Navigation**: Pan, zoom, click to view details

### Detail View
- **Single/Comparison/Slider Modes**: Multiple viewing options
- **Synchronized Pan & Zoom**: Compare images side by side
- **Overlay Toggle**: Layer overlays on individual images

### Analytics Charts
- **Accuracy Comparison**: Overall vs Shadow vs Non-Shadow
- **Shadow Recall**: Recall rate comparison across regions
- **Shadow F1**: F1 score comparison across regions
- **FP/FN Distribution**: Error distribution in shadow/non-shadow areas
- **Shadow Impact**: Scatter plot of shadow coverage vs accuracy drop

## Project Structure

```
src/
├── index.html          # Main dashboard page
├── detail.html         # Tile detail view page
├── css/
│   └── style.css       # Stylesheet
├── js/
│   ├── main.js         # Dashboard main logic
│   ├── gridMap.js      # Grid map rendering
│   ├── charts.js       # D3.js chart modules
│   ├── detailMain.js   # Detail page logic
│   ├── imageViewer.js  # Image viewer component
│   └── sliderComparison.js  # Slider comparison tool
└── data/
    └── tiles.json      # Tile metadata and metrics
scripts/
├── convert_metrices.py
└── generate_tiles_json.py
maps/
README.md
```


## Data

Due to GitHub size limitations, the map image data under `maps/` is **not included** in this repository.

### Download Instructions

1. Download the map data from:
   https://drive.google.com/file/d/13f8r7G4DP-VEbR-elqa4lmfgh0QfaezI/view?usp=share_link

2. Unzip the file:
   ```bash
   unzip maps_data.zip

3. Place the extracted map image data under folder `maps/`

## Quick Start

1. Start a local server in the `src` directory:
   ```bash
   cd src
   python -m http.server 8080
   ```

2. Open browser and navigate to:
   ```
   http://localhost:8080
   ```

## Technologies

- **D3.js** - Data visualization
- **Canvas API** - Image rendering
- **Vanilla JavaScript** - No framework dependencies

## Usage

### Main Dashboard
- Select different layers from the **Layer** dropdown
- Toggle overlays using the **Overlay** checkboxes
- Adjust overlay opacity with the **Opacity** slider
- Enable heatmap coloring via **Heatmap** dropdown
- Click any tile to view details

### Detail View
- Switch between **Single**, **Slider**, and **Comparison** modes
- In Single mode, toggle overlay layers
- In Slider mode, drag to compare two layers
- In Comparision mode, compare all layers
- Use zoom controls or mouse wheel to zoom
