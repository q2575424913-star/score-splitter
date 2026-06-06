/**
 * 内置示例数据
 */

import type { Student, ScoreComponent } from '../types';

/** 示例学生数据 */
export const sampleStudents: Student[] = [
  { id: 's1', studentId: '001', name: '张三', totalScore: 86 },
  { id: 's2', studentId: '002', name: '李四', totalScore: 92 },
  { id: 's3', studentId: '003', name: '王五', totalScore: 78 },
  { id: 's4', studentId: '004', name: '赵六', totalScore: 86 },
  { id: 's5', studentId: '005', name: '孙七', totalScore: 69 },
  { id: 's6', studentId: '006', name: '周八', totalScore: 95 },
];

/** 示例粘贴文本 */
export const samplePasteText = `学号\t姓名\t总分
001\t张三\t86
002\t李四\t92
003\t王五\t78
004\t赵六\t86
005\t孙七\t69
006\t周八\t95`;

/** 示例小分规则 - 普通相加（所有比例=1） */
export const sampleAdditiveComponents: ScoreComponent[] = [
  { id: 'c1', name: '平时表现', maxScore: 20, ratio: 1 },
  { id: 'c2', name: '作业', maxScore: 30, ratio: 1 },
  { id: 'c3', name: '期末测试', maxScore: 50, ratio: 1 },
];

/** 示例小分规则 - 折算比例 */
export const sampleWeightedComponents: ScoreComponent[] = [
  { id: 'c1', name: '平时表现', maxScore: 10, ratio: 2 },
  { id: 'c2', name: '作业', maxScore: 20, ratio: 1.5 },
  { id: 'c3', name: '期末测试', maxScore: 100, ratio: 0.5 },
];
