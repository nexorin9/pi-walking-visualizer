# Pi Walking Visualizer - 开发者文档

## 项目概览

Pi Walking Visualizer 是一个将数学常数的每一位数字映射为路径转向角的交互式可视化工具。本项目使用原生 JavaScript (ES6+) 实现，无任何外部依赖。

## 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                        index.html                           │
│                    (UI & Control Panel)                     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        src/app.js                           │
│                  (Main Application Logic)                   │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│   constants.js │  │   mapper.js    │  │   walker.js    │
│ (Math Constants)│ │ (Path Mapping) │  │ (Path Calcula- │
└────────────────┘  └────────────────┘  └────────────────┘
                                             │
                                             ▼
                                ┌────────────────┐
                                │ renderer.js    │
                                │ (Canvas Render)  │
                                └────────────────┘
```

## 核心模块详解

### 1. constants.js - 数学常数生成

**功能**: 生成 π, e, √2, φ 的数字序列

**主要函数**:

```javascript
// 获取预计算的常数
getConstantDigits(constant, count)

// 高精度计算函数
computePi(n)      // 使用 Machin 公式
computeE(n)       // 使用泰勒级数
computeSqrt2(n)   // 使用牛顿法
computePhi(n)     // 计算黄金分割
```

**常数数据源**:
- `PRECOMPUTED_CONSTANTS`: 预计算的常数字符串（用于快速加载）
- 动态计算函数（用于生成任意位数）

**数据格式**:
```javascript
// 返回格式
['3', '1', '4', '1', '5', '9', ...] // 每个元素为单个数字字符
```

### 2. mapper.js - 映射算法

**基类**: `Mapper`

```javascript
class Mapper {
  constructor(options = {})
  map(digit, previousAngle) → number
}
```

**子类实现**:

| 类名 | 算法 | 映射公式 |
|------|------|----------|
| FixedAngleMapper | 固定角度 | `digit * (360 / base)` |
| SectorMapper | 扇形映射 | `sector * sectorSize + halfSectorSize` |
| RandomMapper | 随机映射 | `baseAngle + randomOffset` (seeded) |
| CircularMapper | 圆周映射 | `cumulative: prev + digit * (360/base)` |
| WilsonMapper | Wilson 算法 | `base + primeOffset * (prev/360)` |
| NaturalMapper | 自然映射 | `sineAdjusted * 360` |
| CustomAngleMapper | 自定义 | 从 users angles 数组 |

**工厂函数**:
```javascript
createMapper(type, options) → Mapper
// type: 'fixed', 'sector', 'random', 'circular', 'wilson', 'natural', 'custom'
```

### 3. walker.js - 路径计算

**类**: `Walker`

```javascript
class Walker {
  constructor(options)
  walk(steps) → Array
  reset()
}
```

**选项**:
```javascript
{
  mapper: Mapper instance,
  digits: string[],        // 常数数字序列
  startPosition: {x, y},  // 起始位置
  startAngle: number,     // 起始角度
  stepSize: number        // 步长
}
```

**路径数据格式**:
```javascript
[
  { x: 0, y: 0, angle: 0, digit: null },        // 起始点
  { x: 10, y: 0, angle: 36, digit: '1' },      // 路径点
  { x: 18, y: 10, angle: 72, digit: '4' },
  // ...
]
```

### 4. renderer.js - Canvas 渲染

**类**: `Renderer`

```javascript
class Renderer {
  constructor(canvas, options)
  drawPath(path, options) → void
  animatePath(path, options) → void
  stopAnimation() → void
  reset() → void
  resize() → void
}
```

**渲染选项**:
```javascript
{
  stepSize: number,       // 步长像素
  lineColor: string,      // 路径颜色
  backgroundColor: string,// 背景色
  showStartPoint: boolean,// 显示起点
  lineWidth: number,      // 线宽
}
```

**动画控制**:
```javascript
renderer.animatePath(path, {
  stepsPerFrame: 20,      // 每帧绘制的步数
  speed: 50,              // 速度因子
  onFrame: (info) => {},  // 每帧回调
  onComplete: () => {}    // 完成回调
})
```

### 5. analyzer.js - 统计分析

**类**: `Analyzer`

```javascript
class Analyzer {
  constructor(options)
  calculatePathStats(path) → PathStats
  calculateDigitDistribution(path) → DigitDistribution
  calculateAngleDistribution(path) → AngleDistribution
  comparePaths(path1, path2) → ComparisonResult
}
```

**统计指标**:

| 指标 | 类型 | 描述 |
|------|------|------|
| pathLength | number | 路径总长度 |
| maxDistance | number | 最大离原点距离 |
| endPointDistance | number | 终点离原点距离 |
| loopCount | number | 自交次数 |
| averageTurnAngle | number | 平均转向角 |
| digitEntropy | number | 数字熵（归一化） |
| angleMean | number | 平均角度 |
| angleVariance | number | 角度方差 |

### 6. exporter.js - 导出功能

**函数**: `createExporter(options)`

```javascript
exporter.exportToPNG(path, filename, options)
exporter.exportToSVG(path, filename, options)
exporter.exportMultipleToPNG(paths, colors, filename)
```

**导出格式**:

**PNG**:
- 使用 Canvas.toDataURL
- 可自定义画布尺寸
- 高质量渲染

**SVG**:
- 矢量格式
- 无限缩放
- 使用 `<path>` 元素

### 7. config.js - 配置管理

**功能**: 保存/加载用户配置到 localStorage

```javascript
const configManager = createConfigManager({ storageKey: 'piWalkingConfig' });

configManager.saveConfig(config);
configManager.loadConfig();
configManager.exportConfig(config);
configManager.importConfig(jsonString);
```

**配置结构**:
```javascript
{
  constant: 'pi',
  mapperType: 'fixed',
  steps: 1000,
  speed: 50,
  colors: {
    path: '#3498db',
    path2: '#e74c3c',
    background: '#ffffff'
  },
  compareMode: true,
  syncView: false,
  theme: 'light'
}
```

### 8. replayer.js - 路径重放

**功能**: 加载和重放保存的路径数据

```javascript
const replayer = createReplayer({
  renderer: renderer,
  onStep: (info) => {},
  onComplete: (info) => {}
});

replayer.loadPathData(data);
replayer.startReplay(options);
replayer.pauseReplay();
replayer.resumeReplay(options);
replayer.jumpToStep(step);
replayer.stopReplay();
replayer.exportReplayData(filename);
```

### 9. comparer.js - 比较功能

**类**: `Comparer`

```javascript
class Comparer {
  setMode(mode)          // 'single', 'side-by-side', 'overlay'
  renderComparison(options)
  configure(options)
}
```

**比较模式**:

| 模式 | 描述 |
|------|------|
| single | 仅显示第一条路径 |
| side-by-side | 并排显示两条路径 |
| overlay | 叠加显示多条路径 |

## 数据流

### 1. 初始化流程

```
DOMContentLoaded
  → init()
    → Load saved config
    → Create instances (renderer, walker, analyzer, etc.)
    → Initial path generation
```

### 2. 路径生成流程

```
User clicks "Generate Path"
  → Get selected constant and digits
  → Create mapper with selected algorithm
  → Create walker with mapper and digits
  → walker.walk(steps) → path
  → renderer.drawPath(path, options)
  → Update statistics
```

### 3. 动画流程

```
animatePath(path, options)
  → requestAnimationFrame(loop)
    → Draw next N steps
    → Call onFrame callback
    → Check for completion
      → Call onComplete if done
```

## 扩展开发

### 添加新的映射算法

1. 在 `mapper.js` 中创建新类

```javascript
export class NewMapper extends Mapper {
  _mapInternal(digit, previousAngle) {
    // Your mapping logic
    return angle;
  }
}
```

2. 在工厂函数中注册

```javascript
export function createMapper(type, options) {
  switch (type) {
    case 'new': return new NewMapper(options);
    // ...
  }
}
```

### 添加新的数学常数

1. 在 `constants.js` 中添加计算函数

```javascript
export function computeConstant(n) {
  // Calculation logic
  return digits;
}
```

2. 添加到 `PRECOMPUTED_CONSTANTS`

```javascript
export const PRECOMPUTED_CONSTANTS = {
  // ...
  constant: '1234567890...', // Precomputed digits
};
```

3. 添加到 `getConstantDigits`

```javascript
export function getConstantDigits(constant, count) {
  switch (constant) {
    case 'constant': return computeConstant(count);
  }
}
```

## 性能优化

### 1. 大数据量渲染

- 使用 `throttle` 和 `debounce` 限制更新频率
- Canvas 默认 2000 步，更多步数建议使用 Web Worker

### 2. 内存管理

- 路径历史限制为 50 个状态
- 清除不再需要的大型数组

### 3. 图形渲染

- 复用 Canvas 上下文
- 避免频繁的样式重计算

## 测试策略

### 单元测试

使用 Vitest 进行单元测试

```javascript
// Example: mapper.test.js
import { describe, it, expect } from 'vitest';
import { FixedAngleMapper, createMapper } from './mapper.js';

describe('FixedAngleMapper', () => {
  it('maps digit 0 to 0 degrees', () => {
    const mapper = new FixedAngleMapper();
    expect(mapper.map(0)).toBe(0);
  });

  it('maps digit 1 to 36 degrees', () => {
    const mapper = new FixedAngleMapper();
    expect(mapper.map(1)).toBe(36);
  });
});
```

### 运行测试

```bash
npm run test
npm run test:coverage
```

## 部署

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

### GitHub Pages 部署

```bash
# Build to dist/ directory
npm run build

# Push dist/ to gh-pages branch
git subtree push --prefix dist origin gh-pages
```

## 常见问题

### Q: 为什么使用原生 JavaScript 而不是框架？
A: 无依赖、轻量级、更好的性能、更简单的部署

### Q: 如何提高大步数时的性能？
A: 使用 Web Worker 进行计算，或减少渲染步数

### Q: 如何添加自定义常数？
A: 使用"自定义映射"功能，或修改 constants.js 添加新常数

### Q: SVG 导出文件太大怎么办？
A: SVG 是矢量格式，文件大小与路径点数线性相关；考虑导出 PNG 或减少步数

## 版本历史

参见 [CHANGELOG.md](./CHANGELOG.md)
