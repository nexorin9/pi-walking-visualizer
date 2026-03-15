# Pi Walking Visualizer

将数学常数（π, e, √2, 黄金分割等）的每一位数字映射为路径转向角，生成几何行走图案的交互式可视化工具。探索不同数学常数生成的"数字宇宙"的长期演化行为。

## 特性

- 🎨 多种数学常数：π, e, √2, φ（黄金分割）
- 🔄 多种映射算法：固定角度、扇形、随机、圆周映射
- 🎬 交互式动画：逐帧渲染，可调节速度
- 📊 实时统计：路径分析、统计信息
- 📤 多格式导出：PNG、SVG、JSON
- 🌓 暗色模式：支持主题切换
- 📱 移动端优化：支持触摸手势
- 🔄 多视图比较：并排比较不同常数
- 📋 配置管理：保存/加载配置
- 🎞️ 路径重放：加载和重放路径数据

## 🌐 在线演示

**尝试在线演示**: [https://yourusername.github.io/pi-walking-visualizer](https://yourusername.github.io/pi-walking-visualizer)

*(请将 `yourusername` 替换为你的 GitHub 用户名)*

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview

# 运行检查
npm run lint

# 运行测试
npm run test

# 生成常数数据（默认 10000 位）
npm run generate

# 生成指定位数的数据
npm run generate:digits=50000
```

## 使用说明

### 基本用法

1. **选择数学常数**
   - 从下拉菜单选择要可视化的数学常数（π, e, √2, φ）

2. **选择映射算法**
   - **FixedAngle (固定角度)**: 每个数字映射到固定角度（0°, 36°, 72°, ...）

   - **Sector (扇形映射)**: 将 360° 分成 10 个扇区，每个数字对应一个扇区中心角

   - **Random (随机映射)**: 相同数字可能产生不同角度，用于探索随机性

   - **Circular (圆周映射)**: 数字作为圆周角度偏移，可选累积模式

3. **调整参数**
   - 使用步数滑块控制路径长度（100-10000 步）
   - 使用速度滑块控制动画速度
   - 选择路径颜色和背景颜色

4. **生成路径**
   - 点击"生成路径"按钮开始可视化
   - 使用"暂停/继续"控制动画播放
   - 点击"重置"清空画布

### 比较模式

1. **启用比较模式**
   - 勾选"`启用比较模式`"复选框

2. **配置第二条路径**
   - 选择第二个数学常数
   - 选择第二个映射算法
   - 调整第二条路径的步数和速度

3. **选择比较视图**
   - **单视图**: 一次显示一条路径
   - **并排视图**: 同时显示两条路径，左右排列
   - **叠加视图**: 将多条路径叠加在同一画布上

4. **同步视图**
   - 勾选"`同步视图`"可使两个视图共享缩放和平移状态

### 配置管理

- **保存配置**: 将当前配置保存到浏览器本地存储
- **加载配置**: 从本地存储恢复配置
- **导出配置**: 将配置保存为 JSON 文件
- **导入配置**: 从 JSON 文件导入配置
- **重置配置**: 恢复默认配置

### 路径重放

1. **导出路径**: 点击"`导出路径`"将当前路径保存为 JSON
2. **加载路径**: 点击"`加载路径`"选择 JSON 文件
3. **重放控制**:
   - 播放/暂停重放
   - 单步前进
   - 跳转到特定步数
   - 调整重放速度

### 主题切换

- 点击主题下拉框选择"`浅色`"或"`暗色`"主题
- 主题偏好保存在浏览器本地存储中

### 导出功能

**PNG 导出**
- 优点: 位图格式，适合照片和渐变色
- 用途: 社交媒体分享、打印

**SVG 导出**
- 优点: 矢量格式，无限缩放不失真
- 用途: 印刷品、网页矢量图形、进一步编辑

**JSON 导出**
- 优点: 包含完整路径数据和统计信息
- 用途: 数据分析、自定义渲染、保存进度

## 技术栈

- HTML5 Canvas
- Vanilla JavaScript (ES6+ modules)
- CSS3 (Custom Properties, Flexbox, Grid)
- No external dependencies

### 项目结构

```
pi-walking-visualizer/
├── src/                    # 源代码
│   ├── app.js             # 主应用入口
│   ├── constants.js       # 数学常数生成 (π, e, √2, φ)
│   ├── mapper.js          # 映射算法 (FixedAngle, Sector, Random, Circular 等)
│   ├── walker.js          # 路径计算核心
│   ├── renderer.js        # Canvas 渲染引擎
│   ├── analyzer.js        # 统计分析
│   ├── exporter.js        # 导出功能 (PNG, SVG, JSON)
│   ├── config.js          # 配置管理
│   ├── replayer.js        # 路径重放
│   └── comparer.js        # 比较功能
├── styles/
│   └── main.css           # 主样式文件
├── data/
│   ├── pi.json            # π 的预生成数据
│   ├── e.json             # e 的预生成数据
│   ├── sqrt2.json         # √2 的预生成数据
│   ├── phi.json           # φ 的预生成数据
│   └── generate.js        # 数据生成脚本
├── index.html             # 主页面
├── demo.html              # 演示页面
├── package.json           # 项目配置
└── README.md              # 项目说明
```

## 映射算法详解

| 算法 | 描述 | 特点 |
|------|------|------|
| FixedAngle | 固定角度映射 | 每个数字映射到固定角度：0°, 36°, 72°, 108°... |
| Sector | 扇形映射 | 360° 分成 10 个扇区，数字对应扇区中心角 |
| Random | 随机映射 | 相同数字可能产生不同角度， seeded random 保证可重现 |
| Circular | 圆周映射 | 数字作为圆周角度偏移，可选累积模式 |
| Wilson | Wilson 映射 (Bonus) | 基于质数轮图案的复杂映射 |
| Natural | 自然映射 (Bonus) | 使用正弦函数的有机曲线映射 |
| Custom | 自定义映射 | 用户自定义角度数组 |

## 算法原理

### 数学常数计算

**π (圆周率)**
- 使用 Machin 公式: π/4 = 4*arctan(1/5) - arctan(1/239)
- 使用大整数运算保证精度

**e (自然常数)**
- 泰勒级数: e = Σ(1/n!) for n=0,1,2,...
- 使用 BigInt 计算

**√2 (根号2)**
- 牛顿法: x_{n+1} = (x_n + 2/x_n) / 2

**φ (黄金分割)**
- 公式: φ = (1 + √5) / 2
- 使用牛顿法计算 √5

### 路径生成

1. 取常数的每一位数字（0-9）
2. 通过映射算法转换为转向角
3. 从当前位置沿新角度移动固定步长
4. 记录位置 (x, y)、角度和数字

## 示例

### 不同常数的模式特征

- **π**: 相对随机，但有微妙的结构
- **e**: 比 π 更"平滑"，转向角分布略有不同
- **√2**: 表现出独特的分形特征
- **φ**: 黄金比例的特殊性质产生独特的模式

### 典型配置

**查看详细模式**:
- 常数: π
- 步数: 5000-10000
- 映射: FixedAngle

**比较不同常数**:
- 常数 1: π,映射: FixedAngle
- 常数 2: e, 映射: Sector
- 视图: 并排视图

**探索随机性**:
- 常数: π
- 映射: Random
- 步数: 2000

## 开发者文档

详见 [developers.md](./docs/developers.md)

## 算法详细解释

详见 [algorithms.md](./docs/algorithms.md)

## 数学常数背景

详见 [constants-background.md](./docs/constants-background.md)

## CHANGELOG

详见 [CHANGELOG.md](./CHANGELOG.md)

## 贡献

欢迎提交 Issue 和 Pull Request！

### 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 开发设置

```bash
# 安装依赖
npm install

# 运行开发服务器
npm run dev

# 运行构建
npm run build

# 运行测试
npm run test

# 运行 lint
npm run lint
```

## 许可证

MIT License

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
