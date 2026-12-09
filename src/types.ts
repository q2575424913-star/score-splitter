/** 生成风格 */
export type GenStyle = 'balanced' | 'varied';

/** 小分项定义 */
export interface ScoreComponent {
  id: string;
  name: string;           // 小分名称，如"平时表现"
  maxScore: number;       // 该项满分
  ratio: number;          // 权重比例，该项对总分的最大贡献 = 满分 × 比例
}

/** 学生信息 */
export interface Student {
  id: string;
  studentId?: string;     // 学号，可选
  name: string;           // 姓名
  totalScore: number;     // 原始总分
}

/** 单个学生的生成结果 */
export interface StudentResult {
  studentId?: string;
  name: string;
  originalTotal: number;
  subScores: number[];        // 生成的小分，与 components 顺序对应
  calculatedTotal: number;    // 重新计算后的总分
  error: number;              // 与原始总分的误差
  warning?: string;           // 警告信息
  status: 'ok' | 'warning';   // 状态
}

/** 生成参数 */
export interface GenerateParams {
  students: Student[];
  components: ScoreComponent[];
  style: GenStyle;
  totalFullScore: number;
  tolerance: number;
  roundTotal?: boolean;
  seed?: number;
}

/** 生成结果 */
export interface GenerateResult {
  results: StudentResult[];
  seed: number;
}

/** 列映射（用于 Excel 导入识别） */
export interface ColumnMapping {
  studentIdCol?: number;  // 学号列索引，-1 表示不存在
  nameCol: number;        // 姓名列索引
  scoreCol: number;       // 总分列索引
}
