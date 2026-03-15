# Pi Walking Visualizer - 映射算法详解

## 概述

Pi Walking Visualizer 的核心是将数学常数的每一位数字（0-9）映射为路径的转向角。不同的映射算法会产生截然不同的视觉模式。

## 基础原理

### 坐标系统

- **起始点**: (0, 0)
- **起始角度**: 0°（指向右侧，x 轴正方向）
- **正角度**: 逆时针旋转
- **步长**: 默认 10 像素

### 路径生成公式

```javascript
for each digit in constant:
    angle = mapper.map(digit, previousAngle)
    startX, startY = current position
    endX = startX + stepSize * cos(angle)
    endY = startY + stepSize * sin(angle)
    record point (endX, endY, angle, digit)
```

## 映射算法详情

### 1. FixedAngleMapper（固定角度映射）

**原理**: 每个数字映射到固定的角度值

**映射表**:
| 数字 | 角度 | 说明 |
|------|------|------|
| 0 | 0° | 向右 |
| 1 | 36° | 右上 |
| 2 | 72° | 右上更陡 |
| 3 | 108° | 左上 |
| 4 | 144° | 左上更陡 |
| 5 | 180° | 向左 |
| 6 | 216° | 左下 |
| 7 | 252° | 左下更陡 |
| 8 | 288° | 右下 |
| 9 | 324° | 右下更陡 |

**公式**:
```
angle = digit * (360 / 10) = digit * 36
```

**视觉特点**:
- 产生规则的几何图案
- 周期性明显
- 容易看出数字序列的规律

**示例代码**:
```javascript
const mapper = new FixedAngleMapper();
mapper.map('5'); // 返回 180
```

### 2. SectorMapper（扇形映射）

**原理**: 将 360° 分成 10 个扇区，每个扇区对应一个数字

**扇区划分**:
| 数字 | 扇区范围 | 中心角 |
|------|----------|--------|
| 0 | [-18°, 18°] | 0° |
| 1 | [18°, 54°] | 36° |
| 2 | [54°, 90°] | 72° |
| 3 | [90°, 126°] | 108° |
| 4 | [126°, 162°] | 144° |
| 5 | [162°, 198°] | 180° |
| 6 | [198°, 234°] | 216° |
| 7 | [234°, 270°] | 252° |
| 8 | [270°, 306°] | 288° |
| 9 | [306°, 342°] | 324° |

**公式**:
```
sectorSize = 360 / 10 = 36
centerAngle = digit * sectorSize + sectorSize / 2
```

**视觉特点**:
- 比固定角度映射更"柔和"
- 每个数字对应一个角度范围
- 产生更连续的路径

### 3. RandomMapper（随机映射）

**原理**: 使用种子随机数生成器，相同数字可能产生不同角度

**随机性控制**:
- 每个数字有自己的随机种子
- 使用 LCG (Linear Congruential Generator) 生成随机数
- 相同的种子产生相同的随机序列（可重现）

**公式**:
```
baseAngle = digit * (360 / 10)
randomOffset = (random() - 0.5) * (360 / 10)
angle = baseAngle + randomOffset
```

**随机数生成**:
```javascript
// LCG 参数
a = 9301
c = 49297
m = 233280

state = (state * a + c) % m
random = state / m
```

**视觉特点**:
- 随机游走模式
- 覆盖更广泛的区域
- 适合探索随机性

**示例**:
```javascript
const mapper = new RandomMapper({ seed: 'mySeed' });
// 相同种子总是产生相同的"随机"序列
mapper.map('5'); // 可能返回 195.3
mapper.map('5'); // 可能返回 167.8 (不同)
```

### 4. CircularMapper（圆周映射）

**原理**: 将数字视为圆周上的角度偏移

**工作模式**:

**非累积模式**:
```
angle = digit * (360 / 10)
```
与 FixedAngleMapper 相同

**累积模式**:
```
angle = previousAngle + digit * (360 / 10)
angle = angle % 360  // 保持在 0-360 范围
```

**视觉特点**:
- 累积模式产生更连续的路径
- 跳跃较小，曲线更平滑
- 适合展示路径的连续性

### 5. WilsonMapper（Wilson 算法）

**原理**: 基于质数轮图案的复杂映射

**质数偏移**: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]

**公式**:
```
baseAngle = digit * (360 / 10)
primeOffset = primes[digit % primes.length]
angle = baseAngle + primeOffset * (previousAngle / 360)
```

**特点**:
- 引入质数的复杂性
- 与前一个角度互动
- 产生 intricate（复杂的）图案

### 6. NaturalMapper（自然映射）

**原理**: 使用正弦函数产生有机的曲线

**公式**:
```
normalized = digit / 9  // 0 to 1
sineAdjusted = (sin(normalized * π - π/2) + 1) / 2
angle = sineAdjusted * 360
```

**正弦调整**:
```
sin(-π/2) = -1  →  normalized = 0  →  angle = 0°
sin(0) = 0      →  normalized = 0.5 →  angle = 180°
sin(π/2) = 1    →  normalized = 1  →  angle = 360°
```

**视觉特点**:
- 有机的、自然的曲线
- 非线性角度分布
- 适合艺术性展示

### 7. CustomAngleMapper（自定义映射）

**原理**: 用户定义自己的角度映射

**示例**:
```javascript
const mapper = new CustomAngleMapper({
  angles: [0, 45, 90, 135, 180, 225, 270, 315, 0, 45]
});
```

## 数学背景

### 角度归一化

所有角度都归一化到 0-360° 范围:
```
normalizedAngle = ((angle % 360) + 360) % 360
```

### 三角函数

路径计算使用标准三角函数:
```
Δx = stepSize * cos(angle)
Δy = stepSize * sin(angle)
```

角度以度为单位输入，内部转换为弧度:
```
radians = degrees * π / 180
```

## 算法比较

### 视觉模式对比

| 算法 | 规则性 | 复杂性 | 可预测性 | 适用场景 |
|------|--------|--------|----------|----------|
| FixedAngle | 高 | 低 | 高 | 教学、展示数字规律 |
| Sector | 中 | 低 | 中 | 平滑路径 |
| Random | 低 | 高 | 低 | 随机游走、艺术 |
| Circular | 中 | 中 | 中 | 连续性展示 |
| Wilson | 中 | 高 | 低 | 复杂图案探索 |
| Natural | 中 | 中 | 中 | 有机形状 |
| Custom | 自定义 | 自定义 | 自定义 | 特定需求 |

### 数学属性

**熵分析**:
- FixedAngle: 低熵（确定性）
- Random: 高熵（随机性）
- Sector: 中等熵

**自相关性**:
- FixedAngle: 高自相关（周期性）
- Random: 低自相关
- Wilson: 中等自相关（质数模式）

## 实际应用

### 1. 数字分析

```javascript
// 比较不同常数的"随机性"
const piMapper = new RandomMapper({ seed: 'pi' });
const eMapper = new RandomMapper({ seed: 'e' });
```

### 2. 艺术创作

```javascript
// 使用 NaturalMapper 产生艺术图案
const artistMapper = new NaturalMapper();
```

### 3. 教学演示

```javascript
// FixedAngle 最适合教学，因为映射关系清晰
const teachingMapper = new FixedAngleMapper();
```

### 4. 数据加密（概念验证）

```javascript
// RandomMapper 的可重现特性可用于简单加密
const encryptedMapper = new RandomMapper({ seed: 'secretKey' });
```

## 扩展开发

### 添加自定义映射器

```javascript
import { Mapper } from './mapper.js';

export class MyCustomMapper extends Mapper {
  _mapInternal(digit, previousAngle) {
    // 你的映射逻辑
    // 返回 0-360 的角度值
    return (digit * digit) % 360; // 例子：平方映射
  }
}

// 在 createMapper 中注册
export function createMapper(type, options) {
  switch (type) {
    case 'myCustom':
      return new MyCustomMapper(options);
    // ...
  }
}
```

## 调试技巧

### 查看映射结果

```javascript
const mapper = new FixedAngleMapper();
for (let i = 0; i < 10; i++) {
  console.log(`Digit ${i} → angle ${mapper.map(i)}°`);
}
```

### 可视化映射函数

```javascript
// 绘制映射函数的图形
const canvas = document.getElementById('mapCanvas');
const ctx = canvas.getContext('2d');

// 绘制单位圆，显示每个数字的角度
for (let digit = 0; digit < 10; digit++) {
  const angle = mapper.map(digit);
  const rad = angle * Math.PI / 180;
  const x = 100 + 80 * Math.cos(rad);
  const y = 100 + 80 * Math.sin(rad);
  ctx.lineTo(100, 100);
  ctx.lineTo(x, y);
}
```

## 参考文献

- **Random Number Generators**: LCG 参数选择
- **Prime Number Theorem**: Wilson 算法的数学基础
- **Chaos Theory**: 随机映射与混沌系统
- **Fractal Geometry**: 自相似模式分析

## 更新日志

- v1.0.0: 初始版本，实现 7 种映射算法
- Future: 加入更多映射算法（如 Hilbert curve, Peano curve）
