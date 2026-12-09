import React, { useState, useCallback, useMemo } from 'react';
import type { Student, ScoreComponent, StudentResult, GenStyle } from './types';
import { generateSubScores } from './algorithm/generator';
import { sampleAdditiveComponents } from './data/samples';
import Step1Import from './components/Step1Import';
import Step2Rules from './components/Step2Rules';
import Step3Generate from './components/Step3Generate';
import Step4Results from './components/Step4Results';
import './App.css';

type Step = 1 | 2 | 3 | 4;

const App: React.FC = () => {
  // 步骤
  const [step, setStep] = useState<Step>(1);

  // 步骤 1 数据
  const [students, setStudents] = useState<Student[]>([]);

  // 步骤 2 数据
  const [totalFullScore, setTotalFullScore] = useState(100);
  const [components, setComponents] = useState<ScoreComponent[]>(
    sampleAdditiveComponents.map(c => ({ ...c })),
  );

  // 步骤 3 数据
  const [style, setStyle] = useState<GenStyle>('balanced');
  const [tolerance, setTolerance] = useState(0);
  const [roundTotal, setRoundTotal] = useState(true);
  const [seedInput, setSeedInput] = useState('');

  // 步骤 4 数据
  const [results, setResults] = useState<StudentResult[]>([]);
  const [usedSeed, setUsedSeed] = useState<number>(0);
  const [resultRoundTotal, setResultRoundTotal] = useState(true);
  const hasCurrentResults = results.length > 0 && resultRoundTotal === roundTotal;

  // 生成小分
  const handleGenerate = useCallback(() => {
    if (students.length === 0) {
      alert('请先导入学生数据');
      return;
    }
    if (components.length === 0) {
      alert('请先设置至少一个小分项');
      return;
    }

    const seed = seedInput.trim() ? parseInt(seedInput, 10) : undefined;
    const genResult = generateSubScores({
      students,
      components,
      style,
      totalFullScore,
      tolerance,
      roundTotal,
      seed: isNaN(seed as number) ? undefined : seed,
    });

    setResults(genResult.results);
    setUsedSeed(genResult.seed);
    setResultRoundTotal(roundTotal);
    // 如果用户没设置种子，回填生成的种子
    if (!seedInput.trim()) {
      setSeedInput(String(genResult.seed));
    }
  }, [students, components, style, totalFullScore, tolerance, roundTotal, seedInput]);

  // 重新生成（复用当前种子或生成新种子）
  const handleRegenerate = useCallback(() => {
    // 清除种子以生成新的随机结果
    setSeedInput('');
    // 延迟执行以让 state 更新
    setTimeout(() => {
      const genResult = generateSubScores({
        students,
        components,
        style,
        totalFullScore,
        tolerance,
        roundTotal,
        seed: undefined,
      });
      setResults(genResult.results);
      setUsedSeed(genResult.seed);
      setResultRoundTotal(roundTotal);
      setSeedInput(String(genResult.seed));
    }, 0);
  }, [students, components, style, totalFullScore, tolerance, roundTotal]);

  // 生成按钮的处理（考虑是第一次生成还是重新生成）
  const handleGenerateClick = useCallback(() => {
    if (results.length > 0 && !seedInput.trim()) {
      // 已经生成过，且用户清空了种子，重新生成
      handleRegenerate();
    } else {
      handleGenerate();
    }
  }, [results.length, seedInput, handleGenerate, handleRegenerate]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>📊 成绩拆分计算器</h1>
        <p className="subtitle">教师成绩小分拆分辅助工具</p>
      </header>

      <div className="steps-indicator">
        <div className={`step-dot ${step === 1 ? 'active' : ''} ${step > 1 ? 'done' : ''}`}
             onClick={() => setStep(1)}>
          <span className="step-num">1</span>
          <span className="step-label">导入成绩</span>
        </div>
        <div className="step-line" />
        <div className={`step-dot ${step === 2 ? 'active' : ''} ${step > 2 ? 'done' : ''}`}
             onClick={() => students.length > 0 && setStep(2)}>
          <span className="step-num">2</span>
          <span className="step-label">设置规则</span>
        </div>
        <div className="step-line" />
        <div className={`step-dot ${step === 3 ? 'active' : ''} ${step > 3 ? 'done' : ''}`}
             onClick={() => components.length > 0 && setStep(3)}>
          <span className="step-num">3</span>
          <span className="step-label">生成小分</span>
        </div>
        <div className="step-line" />
        <div className={`step-dot ${step === 4 ? 'active' : ''}`}
             onClick={() => hasCurrentResults && setStep(4)}>
          <span className="step-num">4</span>
          <span className="step-label">检查导出</span>
        </div>
      </div>

      <main className="app-main">
        {step === 1 && (
          <Step1Import
            students={students}
            onStudentsChange={setStudents}
            onNext={() => setStep(2)}
          />
        )}
        {step === 2 && (
          <Step2Rules
            components={components}
            onComponentsChange={setComponents}
            totalFullScore={totalFullScore}
            onTotalFullScoreChange={setTotalFullScore}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}
        {step === 3 && (
          <Step3Generate
            style={style}
            onStyleChange={setStyle}
            tolerance={tolerance}
            onToleranceChange={setTolerance}
            roundTotal={roundTotal}
            onRoundTotalChange={setRoundTotal}
            seed={seedInput}
            onSeedChange={setSeedInput}
            onGenerate={handleGenerateClick}
            onBack={() => setStep(2)}
            hasResults={hasCurrentResults}
            onNext={() => setStep(4)}
          />
        )}
        {step === 4 && (
          <Step4Results
            results={results}
            onResultsChange={setResults}
            components={components}
            seed={usedSeed}
            roundTotal={resultRoundTotal}
            onBack={() => setStep(3)}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>成绩拆分计算器 — 仅供教师教学辅助使用，请根据实际情况审核确认结果。</p>
      </footer>
    </div>
  );
};

export default App;
