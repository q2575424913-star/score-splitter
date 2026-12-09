/**
 * 成绩生成算法 —— "候选生成 + 评分选择"
 *
 * 总分 = Σ(score_i × ratio_i)，可选择将总分四舍五入。
 * 对每个学生独立生成多个候选小分组合，根据多维惩罚函数评分，
 * 选择惩罚分最低的方案作为最终结果。
 */

import type {
  Student, ScoreComponent, StudentResult,
  GenerateParams, GenerateResult, GenStyle,
} from '../types';
import {
  SeededRNG, roundInt, clamp,
  createTotalEvaluator,
} from './utils';

// ─── 类型 ───────────────────────────────────────────────

interface Candidate {
  subScores: number[];
  calculatedTotal: number;
  error: number;
  penalty: number;
}

// ─── 候选生成 ────────────────────────────────────────────

/** 为单个学生生成一个候选小分组合 */
function generateOneCandidate(
  student: Student,
  components: ScoreComponent[],
  totalFullScore: number,
  rng?: SeededRNG,
): number[] {
  const n = components.length;
  const targetRate = totalFullScore > 0
    ? student.totalScore / totalFullScore
    : 0;

  const subScores: number[] = [];

  for (let i = 0; i < n; i++) {
    const comp = components[i];

    // 基于目标得分率计算理想分数
    const idealScore = targetRate * comp.maxScore;

    // 添加随机波动 (±15%)
    const noiseRange = comp.maxScore * 0.15;
    const noise = rng ? (rng.next() - 0.5) * 2 * noiseRange : 0;
    let score = roundInt(idealScore + noise);

    // 确保在合法范围内
    score = clamp(score, 0, comp.maxScore);

    subScores.push(score);
  }

  return subScores;
}

/** 微调小分使计算结果接近目标总分 */
function adjustToTarget(
  subScores: number[],
  components: ScoreComponent[],
  evaluateTotal: ReturnType<typeof createTotalEvaluator>,
  tolerance: number,
  rng: SeededRNG,
): { subScores: number[]; success: boolean } {
  const n = subScores.length;
  const maxAttempts = 50;
  const adjusted = [...subScores];

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { difference: diff } = evaluateTotal(adjusted);

    if (Math.abs(diff) <= tolerance) {
      return { subScores: adjusted, success: true };
    }

    // 随机选一项调整
    const idx = rng.nextInt(0, n - 1);
    const comp = components[idx];
    const direction = diff > 0 ? 1 : -1;
    // 考虑比例的影响来调整步长
    const effRatio = Math.max(0.5, comp.ratio);
    const delta = direction * Math.max(1, roundInt(Math.abs(diff) / effRatio));

    const newVal = clamp(adjusted[idx] + delta, 0, comp.maxScore);
    if (newVal !== adjusted[idx]) {
      adjusted[idx] = newVal;
    } else {
      // 如果该项已经到边界，尝试其他项
      for (let i = 0; i < n; i++) {
        const ii = (idx + i) % n;
        const ci = components[ii];
        const altVal = clamp(adjusted[ii] + direction, 0, ci.maxScore);
        if (altVal !== adjusted[ii]) {
          adjusted[ii] = altVal;
          break;
        }
      }
    }
  }

  return { subScores: adjusted, success: false };
}

// ─── 候选评分 ────────────────────────────────────────────

interface ScoreContext {
  student: Student;
  components: ScoreComponent[];
  style: GenStyle;
  totalFullScore: number;
  prevResult: StudentResult | null;
  usedCombos: Map<number, Set<string>>;
  prevSubScoresByComponent: Map<number, number>;
}

/** 对候选小分组合计算惩罚分（越低越好） */
function scoreCandidate(
  subScores: number[],
  error: number,
  ctx: ScoreContext,
): number {
  let penalty = 0;
  const n = subScores.length;

  // 1. 误差惩罚（最高优先级）
  penalty += error * 1000;

  // 2. 内部重复惩罚：同一学生小分完全相同
  const uniqueScores = new Set(subScores);
  if (uniqueScores.size === 1 && n > 1) {
    penalty += 300;
  } else if (uniqueScores.size < n && n >= 3) {
    // 部分重复
    penalty += (n - uniqueScores.size) * 50;
  }

  // 3. 极端分数惩罚
  for (let i = 0; i < n; i++) {
    const comp = ctx.components[i];
    const score = subScores[i];

    // 接近 0
    if (score <= 1 && comp.maxScore > 5) penalty += 200;
    // 接近满分
    if (score >= comp.maxScore - 1 && comp.maxScore > 5) penalty += 150;
  }

  // 4. 连续重复惩罚：和上一位学生同一项分数相同
  if (ctx.prevResult) {
    for (let i = 0; i < n; i++) {
      if (subScores[i] === ctx.prevResult.subScores[i]) {
        penalty += 40;
      }
    }
  }

  // 5. 同一总分小分组合重复惩罚
  const totalKey = ctx.student.totalScore;
  const comboStr = subScores.join(',');
  if (ctx.usedCombos.has(totalKey) && ctx.usedCombos.get(totalKey)!.has(comboStr)) {
    penalty += 500;
  }

  // 6. 风格相关惩罚
  if (ctx.style === 'balanced') {
    // 平均模式：惩罚得分率差异过大
    const rates = subScores.map((s, i) => s / ctx.components[i].maxScore);
    const avgRate = rates.reduce((a, b) => a + b, 0) / rates.length;
    const variance = rates.reduce((sum, r) => sum + (r - avgRate) ** 2, 0) / rates.length;
    penalty += variance * 500;
  } else {
    // 差异模式：惩罚得分率完全一样
    const rates = subScores.map((s, i) => s / ctx.components[i].maxScore);
    const allSame = rates.every(r => Math.abs(r - rates[0]) < 0.01);
    if (allSame && n > 1) {
      penalty += 250;
    }
    // 但也惩罚差异过大
    const avgRate = rates.reduce((a, b) => a + b, 0) / rates.length;
    const maxDev = Math.max(...rates.map(r => Math.abs(r - avgRate)));
    if (maxDev > 0.3) penalty += maxDev * 200;
  }

  // 7. 轻微随机扰动，避免产生重复的"最优"方案
  penalty += (Math.random() - 0.5) * 5;

  return penalty;
}

// ─── 主函数 ──────────────────────────────────────────────

/**
 * 核心生成函数，对每个学生生成候选小分组合并选出最优方案。
 *
 * @returns 包含生成结果和所用种子的对象
 */
export function generateSubScores(params: GenerateParams): GenerateResult {
  const {
    students, components, style,
    totalFullScore, tolerance: requestedTolerance, roundTotal = true, seed,
  } = params;
  const tolerance = roundTotal ? requestedTolerance : 0;

  const actualSeed = seed ?? Math.floor(Math.random() * 2147483647);
  const rng = new SeededRNG(actualSeed);
  const CANDIDATE_COUNT = 200;

  const results: StudentResult[] = [];
  // 记录已使用的小分组合，key = 总分, value = Set<"s1,s2,s3">
  const usedCombos = new Map<number, Set<string>>();
  // 记录每个小分项上一个学生的分数
  const prevSubScoresByComponent = new Map<number, number>();

  for (let si = 0; si < students.length; si++) {
    const student = students[si];
    const evaluateTotal = createTotalEvaluator(components, student.totalScore, roundTotal);
    const prevResult = si > 0 ? results[si - 1] : null;

    const ctx: ScoreContext = {
      student,
      components,
      style,
      totalFullScore,
      prevResult,
      usedCombos,
      prevSubScoresByComponent,
    };

    // 第一步：生成候选
    const candidates: Candidate[] = [];

    for (let c = 0; c < CANDIDATE_COUNT; c++) {
      // 精确模式额外尝试不加随机波动的方案。
      const initialScores = generateOneCandidate(
        student, components, totalFullScore, !roundTotal && c === 0 ? undefined : rng,
      );

      // 微调以接近目标总分
      const adjusted = adjustToTarget(
        initialScores, components, evaluateTotal, tolerance, rng,
      );
      let subScores = adjusted.subScores;

      if (roundTotal && !adjusted.success) {
        // 尝试放宽 tolerance 再调一次
        const relaxed = adjustToTarget(
          subScores, components, evaluateTotal, tolerance + 1, rng,
        );
        subScores = relaxed.subScores;
      }

      const { calculatedTotal, difference } = evaluateTotal(subScores);
      const error = Math.abs(difference);

      // 严格检查误差
      if (roundTotal && error > tolerance + 1) continue;

      const penalty = scoreCandidate(subScores, error, ctx);
      candidates.push({ subScores, calculatedTotal, error, penalty });
    }

    // 第二步：如果没有完全满足 tolerance 的候选，放宽条件
    if (candidates.length === 0) {
      // 直接用能匹配上的最佳方案
      for (let c = 0; c < CANDIDATE_COUNT; c++) {
        const subScores = generateOneCandidate(student, components, totalFullScore, rng);
        const { calculatedTotal, difference } = evaluateTotal(subScores);
        const error = Math.abs(difference);
        const penalty = scoreCandidate(subScores, error, ctx);
        candidates.push({ subScores, calculatedTotal, error, penalty });
      }
    }

    // 第三步：按惩罚分排序，选最优
    if (roundTotal) {
      candidates.sort((a, b) => a.penalty - b.penalty);
    } else {
      candidates.sort((a, b) => a.error - b.error || a.penalty - b.penalty);
    }

    const best = candidates[0];
    if (!best) {
      // 极端情况：生成一个保守的默认方案
      const fallbackScores = components.map(comp => {
        const rate = student.totalScore / (totalFullScore || 100);
        return clamp(roundInt(rate * comp.maxScore), 0, comp.maxScore);
      });
      const { calculatedTotal, difference } = evaluateTotal(fallbackScores);
      results.push({
        studentId: student.studentId,
        name: student.name,
        originalTotal: student.totalScore,
        subScores: fallbackScores,
        calculatedTotal,
        error: Math.abs(difference),
        warning: '无法生成理想方案，请手动调整',
        status: 'warning',
      });
      continue;
    }

    // 记录此组合
    const comboKey = best.subScores.join(',');
    const totalKey = student.totalScore;
    if (!usedCombos.has(totalKey)) usedCombos.set(totalKey, new Set());
    usedCombos.get(totalKey)!.add(comboKey);

    // 更新每个小分项的上一个分数
    for (let i = 0; i < best.subScores.length; i++) {
      prevSubScoresByComponent.set(i, best.subScores[i]);
    }

    const exceedsTolerance = best.error > tolerance;
    let warning: string | undefined;
    if (exceedsTolerance) {
      warning = roundTotal
        ? `误差 ${best.error} 分（超出容忍度）`
        : `未找到精确匹配的整数小分（误差 ${best.error} 分）`;
    }

    results.push({
      studentId: student.studentId,
      name: student.name,
      originalTotal: student.totalScore,
      subScores: best.subScores,
      calculatedTotal: best.calculatedTotal,
      error: best.error,
      warning,
      status: exceedsTolerance ? 'warning' : 'ok',
    });
  }

  return { results, seed: actualSeed };
}

/**
 * 重新计算单个学生的总分（用于手动编辑后重新计算）
 */
export function recalculateForStudent(
  subScores: number[],
  components: ScoreComponent[],
  originalTotal: number,
  roundTotal = true,
): { calculatedTotal: number; error: number; status: 'ok' | 'warning' } {
  const evaluateTotal = createTotalEvaluator(components, originalTotal, roundTotal);
  const { calculatedTotal, difference } = evaluateTotal(subScores);
  const error = Math.abs(difference);
  return {
    calculatedTotal,
    error,
    status: error <= (roundTotal ? 1 : 0) ? 'ok' : 'warning',
  };
}
