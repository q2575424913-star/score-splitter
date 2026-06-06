/**
 * 算法工具函数：随机数生成器、数学计算辅助函数
 */

/** Mulberry32 伪随机数生成器，支持种子 */
export class SeededRNG {
  private state: number;

  constructor(seed: number) {
    this.state = seed | 0;
    if (this.state === 0) this.state = 1;
  }

  /** 返回 [0, 1) 的浮点数 */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** 返回 [min, max] 的整数 */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /** 返回当前种子 */
  getSeed(): number {
    return this.state;
  }
}

/** 四舍五入为整数 */
export function roundInt(n: number): number {
  return Math.round(n);
}

/** 将数值限制在 [min, max] 范围内 */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** 统一计算总分：round(Σ(score_i × ratio_i)) */
export function calculateTotal(
  subScores: number[],
  components: { ratio: number }[],
): number {
  let sum = 0;
  for (let i = 0; i < subScores.length; i++) {
    sum += subScores[i] * components[i].ratio;
  }
  return roundInt(sum);
}

/** 计算各项得分率 */
export function getScoreRates(subScores: number[], maxScores: number[]): number[] {
  return subScores.map((s, i) => s / maxScores[i]);
}
