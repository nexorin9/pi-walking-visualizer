# Pi Walking Visualizer - 更新日志

## [1.0.0] - 2026-03-16

### 首次发布

**主要功能**

- Math Constants Visualization - 支持 4 个数学常数 (π, e, √2, φ)
- Multiple Mapping Algorithms - 7 种映射算法
  - FixedAngleMapper - 固定角度映射
  - SectorMapper - 扇形映射
  - RandomMapper - 随机映射
  - CircularMapper - 圆周映射
  - WilsonMapper - Wilson 算法 (Bonus)
  - NaturalMapper - 自然映射 (Bonus)
  - CustomAngleMapper - 自定义映射
- Interactive Canvas Rendering - HTML5 Canvas 渲染
- Animation System - 动画播放控制
- Path Statistics - 实时路径统计分析
  - 路径长度、最大距离
  - 回环次数、转向角统计
  - 数字分布熵
- Export Functions - 多格式导出
  - PNG 导出
  - SVG 导出
  - JSON 路径数据
- Configuration Management - 配置保存/加载
  - localStorage 持久化
  - JSON 导入/导出
- Theme Support - 主题切换
  - 浅色模式
  - 暗色模式
- Comparison Mode - 比较模式
  - 单视图
  - 并排视图
  - 叠加视图
- Path Replay - 路径重放功能
  - 加载保存的路径
  - 重放控制
  - 单步浏览
- History Management - 撤销/重做
  - Ctrl+Z / Ctrl+Y 快捷键
- Responsive Design - 响应式布局
- Mobile Support - 移动端触摸支持

**文件结构**

```
pi-walking-visualizer/
├── src/
│   ├── app.js             - 主应用入口
│   ├── constants.js       - 数学常数生成
│   ├── mapper.js          - 映射算法
│   ├── walker.js          - 路径计算
│   ├── renderer.js        - Canvas 渲染
│   ├── analyzer.js        - 统计分析
│   ├── exporter.js        - 导出功能
│   ├── config.js          - 配置管理
│   ├── replayer.js        - 路径重放
│   └── comparer.js        - 比较功能
├── styles/
│   └── main.css           - 主样式
├── data/
│   ├── pi.json            - π 数据
│   ├── e.json             - e 数据
│   ├── sqrt2.json         - √2 数据
│   ├── phi.json           - φ 数据
│   └── generate.js        - 数据生成脚本
├── docs/
│   ├── developers.md      - 开发者文档
│   ├── algorithms.md      - 映射算法详解
│   └── constants-background.md - 常数背景知识
├── index.html             - 主页面
├── package.json           - 项目配置
├── README.md              - 项目说明
└── CHANGELOG.md           - 更新日志
```

**技术特性**

- ES6+ modules
- BigInt 高精度计算
- Canvas API 渲染
- Web Workers (准备中)
- No external dependencies
- Vite 构建支持

**已知限制**

- 大量数据渲染性能待优化
- Web Worker 支持待实现
- 移动端手势优化待增强

---

## [Unreleased] - Planned Features

### v1.1.0 - 性能优化

- [ ] Web Worker 支持
- [ ] - 大路径计算移至 Worker
- [ ] - 多线程渲染
- [ ] 路径简化算法
- [ ] - Douglas-Peucker 压缩
- [ ] WebGL 渲染选项

### v1.2.0 - 交互增强

- [ ] 鼠标拖拽平移
- [ ] 滚轮缩放
- [ ] 触摸板手势
- [ ] - 双指缩放
- [ ] - 单指拖拽

### v1.3.0 - 导出增强

- [ ] SVG 2.0 支持
- [ ] 分块 SVG 导出
- [ ] 高分辨率导出
- [ ] 批量导出

### v1.4.0 - 分析增强

- [ ] FFT 分析
- [ ] 自相关函数
- [ ] 分形维度计算
- [ ] 路径聚类

### v1.5.0 - 音效 (可选)

- [ ] 音符映射
- [ ] 音效生成
- [ ] 音频导出
- [ ] 音色选择

---

## 版本号规则

- **MAJOR**: 不兼容的 API 更改
- **MINOR**: 向后兼容的功能添加
- **PATCH**: 向后兼容的 bug 修复

---

*本项目遵循语义化版本控制 (Semantic Versioning)*
